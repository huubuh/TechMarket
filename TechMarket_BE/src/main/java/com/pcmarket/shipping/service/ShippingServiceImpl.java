package com.pcmarket.shipping.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.dto.request.ListingLimits;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderActor;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.order.service.OrderWorkflow;
import com.pcmarket.shipping.config.GhnProperties;
import com.pcmarket.shipping.dto.GhnWebhookRequest;
import com.pcmarket.shipping.dto.ShipmentRequest;
import com.pcmarket.shipping.dto.ShipmentResult;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Arrays;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShippingServiceImpl implements ShippingService {
    // Hàng quay về người bán thì hoàn lại kho; mất hoặc hỏng thì không.
    private static final Set<String> RETURNED_STATUSES = Set.of("returned", "cancel");
    private static final Set<String> LOST_STATUSES = Set.of("lost", "damage");
    private static final Map<String, String> STATUS_LABELS = Map.ofEntries(
            Map.entry("ready_to_pick", "Chờ shipper lấy hàng"),
            Map.entry("picking", "Shipper đang lấy hàng"),
            Map.entry("picked", "Đã lấy hàng"),
            Map.entry("storing", "Hàng đang ở kho"),
            Map.entry("transporting", "Đang trung chuyển"),
            Map.entry("sorting", "Đang phân loại"),
            Map.entry("delivering", "Đang giao hàng"),
            Map.entry("money_collect_delivering", "Đang giao hàng"),
            Map.entry("delivered", "Đã giao hàng thành công"),
            Map.entry("delivery_fail", "Giao hàng không thành công"),
            Map.entry("waiting_to_return", "Chờ hoàn hàng"),
            Map.entry("return", "Đang hoàn hàng"),
            Map.entry("returning", "Đang hoàn hàng"),
            Map.entry("returned", "Đã hoàn hàng về người bán"),
            Map.entry("cancel", "Vận đơn đã bị hủy"),
            Map.entry("lost", "Hàng bị thất lạc"),
            Map.entry("damage", "Hàng bị hư hỏng"));

    // Tin đăng cũ chưa khai khối lượng.
    private static final int DEFAULT_WEIGHT_GRAMS = 1000;

    private final GhnProperties ghnProperties;
    private final GhnShippingProvider ghnProvider;
    private final MockShippingProvider mockProvider;
    private final AdministrativeAreaClient areaClient;
    private final ShopRepository shopRepository;
    private final OrderRepository orderRepository;
    private final OrderWorkflow orderWorkflow;

    @Override
    public BigDecimal quoteFee(Order order) {
        ShippingProvider provider = provider();
        try {
            return provider.quote(toRequest(order, provider));
        } catch (AppException exception) {
            if (exception.getErrorCode() != ErrorCode.SHIPPING_PROVIDER_UNAVAILABLE) throw exception;
            log.warn("Đơn vị vận chuyển không phản hồi, dùng phí giả lập cho đơn {}", order.getOrderCode());
            return mockProvider.quote(toRequest(order, mockProvider));
        }
    }

    @Override
    public void createShipment(Order order) {
        ShippingProvider provider = provider();
        ShipmentResult result = provider.create(toRequest(order, provider));
        order.setShippingProvider(provider.name());
        order.setTrackingCode(result.trackingCode());
        order.setExpectedDeliveryAt(result.expectedDeliveryAt());
    }

    @Override
    public boolean isSimulatorEnabled() {
        return !ghnProperties.isConfigured() || ghnProperties.isSandbox();
    }

    @Override
    @Transactional
    public void handleGhnWebhook(String token, GhnWebhookRequest request) {
        String expected = ghnProperties.getWebhookToken();
        if (!StringUtils.hasText(expected) || token == null || !MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8))) {
            throw new AppException(ErrorCode.WEBHOOK_UNAUTHORIZED);
        }
        if (!StringUtils.hasText(request.orderCode()) || !StringUtils.hasText(request.status())) return;
        Order order = orderRepository.findByTrackingCodeForUpdate(request.orderCode()).orElse(null);
        if (order == null) {
            log.warn("Carrier status for unknown tracking code {}", request.orderCode());
            return;
        }
        applyCarrierStatus(order, request.status(), false);
    }

    @Override
    @Transactional
    public void simulate(UUID userId, boolean admin, Long orderId, String status) {
        if (!isSimulatorEnabled()) throw new AppException(ErrorCode.SHIPPING_SIMULATOR_DISABLED);
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        if (!admin && !order.getSeller().getId().equals(userId)) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        if (order.getTrackingCode() == null || order.getStatus() != OrderStatus.SHIPPING) {
            throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
        }
        applyCarrierStatus(order, status, true);
    }

    // Cập nhật đơn theo báo cáo của hãng, bỏ qua báo trùng.
    private void applyCarrierStatus(Order order, String status, boolean simulated) {
        if (order.getStatus() != OrderStatus.SHIPPING) return;
        String note = (simulated ? "[Giả lập] " : "") + STATUS_LABELS.getOrDefault(status, "Hãng vận chuyển: " + status);
        if ("delivered".equals(status)) {
            orderWorkflow.moveTo(order, OrderStatus.DELIVERED, OrderActor.CARRIER, note);
        } else if (RETURNED_STATUSES.contains(status)) {
            orderWorkflow.cancel(order, OrderActor.CARRIER, note, null);
        } else if (LOST_STATUSES.contains(status)) {
            orderWorkflow.cancelWithoutRestock(order, OrderActor.CARRIER, note);
        } else {
            orderWorkflow.carrierNote(order, status, note);
        }
    }

    private ShippingProvider provider() {
        return ghnProperties.isConfigured() ? ghnProvider : mockProvider;
    }

    private ShipmentRequest toRequest(Order order, ShippingProvider provider) {
        long codAmount = order.getPaymentMethod() == PaymentMethod.COD
                ? order.getTotalAmount().longValue()
                : 0;
        return new ShipmentRequest(
                order.getOrderCode(),
                order.getReceiverName(),
                order.getReceiverPhone(),
                order.getShippingAddress(),
                order.getShippingWard(),
                order.getShippingCity(),
                // Giả lập không cần địa chỉ lấy hàng.
                provider == mockProvider ? null : sender(order),
                codAmount,
                order.displayTitle() + " x" + order.getQuantity(),
                parcel(order));
    }

    // Gộp các sản phẩm thành một kiện.
    private ShipmentRequest.Parcel parcel(Order order) {
        Listing listing = order.getListing();
        int quantity = order.getQuantity();
        if (!listing.hasPackageSize()) {
            return checkedParcel(new ShipmentRequest.Parcel(DEFAULT_WEIGHT_GRAMS * quantity, null, null, null));
        }
        int[] sides = {listing.getPackageLengthCm(), listing.getPackageWidthCm(), listing.getPackageHeightCm()};
        Arrays.sort(sides);
        return checkedParcel(new ShipmentRequest.Parcel(
                listing.getPackageWeightGrams() * quantity, sides[2], sides[1], sides[0] * quantity));
    }

    private ShipmentRequest.Parcel checkedParcel(ShipmentRequest.Parcel parcel) {
        boolean tooHeavy = parcel.weightGrams() > ListingLimits.PACKAGE_WEIGHT_MAX_GRAMS;
        boolean tooLarge = parcel.hasSize() && Math.max(parcel.lengthCm(), parcel.heightCm()) > ListingLimits.PACKAGE_SIDE_MAX_CM;
        if (tooHeavy || tooLarge) throw new AppException(ErrorCode.SHIPPING_PARCEL_TOO_LARGE);
        return parcel;
    }

    // Tin cửa hàng lấy hàng tại địa chỉ cửa hàng.
    private ShipmentRequest.Sender sender(Order order) {
        User seller = order.getSeller();
        if (order.getListing().getListingScope() != ListingScope.SHOP) return personalSender(seller);
        return shopRepository.findById(seller.getId())
                .flatMap(this::shopSender)
                .orElseGet(() -> {
                    log.warn("Shop address unavailable for order {}, using owner address", order.getOrderCode());
                    return personalSender(seller);
                });
    }

    private Optional<ShipmentRequest.Sender> shopSender(Shop shop) {
        if (!StringUtils.hasText(shop.getContactPhone()) || !StringUtils.hasText(shop.getAddressDetail())) {
            return Optional.empty();
        }
        return areaClient.names(shop.getProvinceCode(), shop.getWardCode())
                .map(area -> new ShipmentRequest.Sender(shop.getShopName(), shop.getContactPhone(),
                        shop.getAddressDetail(), area.ward(), area.province()));
    }

    // Thiếu địa chỉ thì hãng dùng địa chỉ mặc định của tài khoản.
    private ShipmentRequest.Sender personalSender(User seller) {
        if (!StringUtils.hasText(seller.getPhone()) || !StringUtils.hasText(seller.getAddress())
                || !StringUtils.hasText(seller.getWard()) || !StringUtils.hasText(seller.getCity())) {
            return null;
        }
        return new ShipmentRequest.Sender(seller.getFullName(), seller.getPhone(),
                seller.getAddress(), seller.getWard(), seller.getCity());
    }
}
