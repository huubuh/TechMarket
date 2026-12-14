package com.pcmarket.cart.service;

import com.pcmarket.cart.dto.*;
import com.pcmarket.cart.entity.CartItem;
import com.pcmarket.cart.repository.CartItemRepository;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.entity.ShippingMethod;
import com.pcmarket.order.service.OrderService;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class CartService {

    private static final int MAX_CART_DISTINCT_ITEMS = 50;

    private final CartItemRepository cartItemRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final ShopRepository shopRepository;
    private final OrderService orderService;
    private final TransactionTemplate transactions;

    @Transactional(readOnly = true)
    public CartResponse getCart(UUID userId) {
        return buildCartResponse(userId);
    }

    @Transactional(readOnly = true)
    public long getCartCount(UUID userId) {
        return cartItemRepository.sumQuantityByUserId(userId);
    }

    @Transactional
    public CartResponse addItem(UUID userId, AddCartItemRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));
        Listing listing = listingRepository.findById(request.listingId())
                .orElseThrow(() -> new ResourceNotFoundException("Sản phẩm không tồn tại"));

        validateAddableListing(userId, listing);

        int stock = Math.max(0, listing.getQuantity() == null ? 0 : listing.getQuantity());
        int requestedQty = request.resolvedQuantity();

        Optional<CartItem> existingOpt = cartItemRepository.findByUserIdAndListingId(userId, listing.getId());
        if (existingOpt.isPresent()) {
            CartItem existing = existingOpt.get();
            int nextQty = Math.min(stock, existing.getQuantity() + requestedQty);
            if (nextQty < 1) {
                throw new IllegalArgumentException("Sản phẩm hiện đã hết hàng.");
            }
            existing.setQuantity(nextQty);
            cartItemRepository.save(existing);
        } else {
            if (cartItemRepository.findAllByUserIdDetailed(userId).size() >= MAX_CART_DISTINCT_ITEMS) {
                throw new IllegalArgumentException("Giỏ hàng chỉ hỗ trợ tối đa " + MAX_CART_DISTINCT_ITEMS + " sản phẩm khác nhau.");
            }
            int nextQty = Math.min(stock, requestedQty);
            CartItem created = CartItem.builder()
                    .user(user)
                    .listing(listing)
                    .quantity(nextQty)
                    .build();
            cartItemRepository.save(created);
        }

        return buildCartResponse(userId);
    }

    @Transactional
    public BatchAddCartResponse addItemsBatch(UUID userId, BatchAddCartItemsRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Người dùng không tồn tại"));

        // Gộp trùng listingId trong cùng request.
        Map<UUID, Integer> requestedByListing = new LinkedHashMap<>();
        for (AddCartItemRequest item : request.items()) {
            requestedByListing.merge(item.listingId(), item.resolvedQuantity(), Integer::sum);
        }

        Map<UUID, Listing> listingMap = listingRepository.findAllById(requestedByListing.keySet()).stream()
                .collect(Collectors.toMap(Listing::getId, Function.identity()));

        Set<UUID> shopSellerIds = listingMap.values().stream()
                .filter(l -> l.getListingScope() == ListingScope.SHOP)
                .map(l -> l.getSeller().getId())
                .collect(Collectors.toSet());
        Map<UUID, Shop> shopMap = shopSellerIds.isEmpty()
                ? Map.of()
                : shopRepository.findAllById(shopSellerIds).stream()
                .collect(Collectors.toMap(Shop::getId, Function.identity()));

        int currentDistinct = cartItemRepository.findAllByUserIdDetailed(userId).size();
        int addedCount = 0;
        int updatedCount = 0;
        int skippedCount = 0;
        List<String> skippedReasons = new ArrayList<>();

        for (Map.Entry<UUID, Integer> entry : requestedByListing.entrySet()) {
            UUID listingId = entry.getKey();
            int qty = entry.getValue();
            Listing listing = listingMap.get(listingId);
            if (listing == null) {
                skippedCount++;
                skippedReasons.add("Một sản phẩm không còn tồn tại trên sàn.");
                continue;
            }
            if (listing.getSeller().getId().equals(userId)) {
                skippedCount++;
                skippedReasons.add(listing.getTitle() + ": đây là tin đăng của chính bạn.");
                continue;
            }
            String unavailable = checkUnavailableReason(listing, shopMap);
            if (unavailable != null) {
                skippedCount++;
                skippedReasons.add(listing.getTitle() + ": " + unavailable);
                continue;
            }
            int stock = listing.getQuantity() == null ? 0 : listing.getQuantity();
            Optional<CartItem> existingOpt = cartItemRepository.findByUserIdAndListingId(userId, listingId);
            if (existingOpt.isPresent()) {
                CartItem existing = existingOpt.get();
                existing.setQuantity(Math.min(stock, existing.getQuantity() + qty));
                cartItemRepository.save(existing);
                updatedCount++;
            } else {
                if (currentDistinct >= MAX_CART_DISTINCT_ITEMS) {
                    skippedCount++;
                    skippedReasons.add(listing.getTitle() + ": giỏ hàng đã đạt giới hạn " + MAX_CART_DISTINCT_ITEMS + " sản phẩm.");
                    continue;
                }
                CartItem created = CartItem.builder()
                        .user(user)
                        .listing(listing)
                        .quantity(Math.min(stock, qty))
                        .build();
                cartItemRepository.save(created);
                currentDistinct++;
                addedCount++;
            }
        }

        return new BatchAddCartResponse(
                addedCount,
                updatedCount,
                skippedCount,
                skippedReasons,
                buildCartResponse(userId)
        );
    }

    @Transactional
    public CartResponse updateItemQuantity(UUID userId, UUID itemId, UpdateCartItemRequest request) {
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sản phẩm không có trong giỏ hàng"));
        Listing listing = item.getListing();
        int stock = Math.max(0, listing.getQuantity() == null ? 0 : listing.getQuantity());
        if (listing.getStatus() != ListingStatus.ACTIVE || listing.isAdminRestricted() || stock <= 0) {
            throw new IllegalArgumentException("Sản phẩm hiện không còn khả dụng để cập nhật số lượng.");
        }
        int nextQty = Math.min(stock, Math.max(1, request.quantity()));
        item.setQuantity(nextQty);
        cartItemRepository.save(item);
        return buildCartResponse(userId);
    }

    @Transactional
    public CartResponse removeItem(UUID userId, UUID itemId) {
        CartItem item = cartItemRepository.findByIdAndUserId(itemId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Sản phẩm không có trong giỏ hàng"));
        cartItemRepository.delete(item);
        return buildCartResponse(userId);
    }

    @Transactional
    public CartResponse removeUnavailableItems(UUID userId) {
        List<CartItem> items = cartItemRepository.findAllByUserIdDetailed(userId);
        Map<UUID, Shop> shopMap = loadShopsForItems(items);
        List<UUID> toDelete = items.stream()
                .filter(ci -> checkUnavailableReason(ci.getListing(), shopMap) != null
                        || ci.getListing().getSeller().getId().equals(userId))
                .map(CartItem::getId)
                .toList();
        if (!toDelete.isEmpty()) {
            cartItemRepository.deleteByUserIdAndIdIn(userId, toDelete);
        }
        return buildCartResponse(userId);
    }

    @Transactional
    public CartResponse clearCart(UUID userId) {
        cartItemRepository.deleteByUserId(userId);
        return buildCartResponse(userId);
    }

    @Transactional(readOnly = true)
    public CartQuoteResponse quoteCartShipping(UUID userId, CartQuoteRequest request) {
        List<CartItem> selected = cartItemRepository.findByUserIdAndIdIn(userId, request.cartItemIds());
        if (selected.isEmpty()) {
            throw new IllegalArgumentException("Không tìm thấy sản phẩm đã chọn trong giỏ hàng.");
        }
        Map<UUID, BigDecimal> feeByItem = new LinkedHashMap<>();
        BigDecimal totalFee = BigDecimal.ZERO;

        for (CartItem item : selected) {
            if (request.shippingMethod() != ShippingMethod.DELIVERY) {
                feeByItem.put(item.getId(), BigDecimal.ZERO);
                continue;
            }
            CreateOrderRequest orderReq = new CreateOrderRequest();
            orderReq.setListingId(item.getListing().getId());
            orderReq.setQuantity(item.getQuantity());
            orderReq.setAddressId(request.addressId());
            orderReq.setShippingMethod(request.shippingMethod());
            BigDecimal fee = orderService.quoteShipping(userId, orderReq).shippingFee();
            feeByItem.put(item.getId(), fee);
            totalFee = totalFee.add(fee);
        }

        return new CartQuoteResponse(totalFee, feeByItem);
    }

    public CartCheckoutResponse checkout(UUID userId, CartCheckoutRequest request, String idempotencyKey) {
        List<CartItem> selected = cartItemRepository.findAllByUserIdDetailed(userId).stream()
                .filter(item -> request.cartItemIds().contains(item.getId()))
                .toList();
        if (selected.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn ít nhất một sản phẩm hợp lệ trong giỏ hàng.");
        }

        Map<UUID, Shop> shopMap = loadShopsForItems(selected);
        for (CartItem item : selected) {
            Listing listing = item.getListing();
            if (listing.getSeller().getId().equals(userId)) {
                throw new IllegalArgumentException("Không thể đặt mua sản phẩm của chính bạn: " + listing.getTitle());
            }
            String unavailable = checkUnavailableReason(listing, shopMap);
            if (unavailable != null) {
                throw new IllegalArgumentException(listing.getTitle() + " không khả dụng (" + unavailable + ").");
            }
            if (listing.getQuantity() == null || listing.getQuantity() < item.getQuantity()) {
                throw new IllegalArgumentException(
                        listing.getTitle() + " chỉ còn " + (listing.getQuantity() == null ? 0 : listing.getQuantity()) + " sản phẩm.");
            }
        }

        String baseKey = StringUtils.hasText(idempotencyKey) ? idempotencyKey.trim() : UUID.randomUUID().toString();
        List<OrderResponse> createdOrders = new ArrayList<>();
        List<UUID> purchasedCartItemIds = new ArrayList<>();
        BigDecimal itemsSubtotal = BigDecimal.ZERO;
        BigDecimal totalShipping = BigDecimal.ZERO;
        BigDecimal grandTotal = BigDecimal.ZERO;

        for (CartItem item : selected) {
            CreateOrderRequest orderReq = new CreateOrderRequest();
            orderReq.setListingId(item.getListing().getId());
            orderReq.setQuantity(item.getQuantity());
            orderReq.setAddressId(request.addressId());
            orderReq.setShippingMethod(request.shippingMethod());
            orderReq.setPaymentMethod(request.paymentMethod());
            orderReq.setBuyerNote(request.buyerNote());

            // Băm tất định về UUID 36 ký tự để không vượt quá cột orders.idempotency_key VARCHAR(64)
            String itemKey = UUID.nameUUIDFromBytes(
                    (baseKey + ":" + item.getId()).getBytes(StandardCharsets.UTF_8)
            ).toString();
            OrderResponse created = orderService.createOrder(userId, orderReq, itemKey);
            createdOrders.add(created);
            purchasedCartItemIds.add(item.getId());

            BigDecimal lineSubtotal = (created.getPrice() == null ? BigDecimal.ZERO : created.getPrice())
                    .multiply(BigDecimal.valueOf(created.getQuantity() == null ? 1 : created.getQuantity()));
            BigDecimal lineShip = created.getShippingFee() == null ? BigDecimal.ZERO : created.getShippingFee();
            BigDecimal lineTotal = created.getTotalAmount() == null ? lineSubtotal.add(lineShip) : created.getTotalAmount();

            itemsSubtotal = itemsSubtotal.add(lineSubtotal);
            totalShipping = totalShipping.add(lineShip);
            grandTotal = grandTotal.add(lineTotal);
        }

        if (!purchasedCartItemIds.isEmpty()) {
            transactions.executeWithoutResult(status ->
                    cartItemRepository.deleteByUserIdAndIdIn(userId, purchasedCartItemIds));
        }

        return new CartCheckoutResponse(
                createdOrders.size(),
                itemsSubtotal,
                totalShipping,
                grandTotal,
                request.paymentMethod().name(),
                createdOrders
        );
    }

    private void validateAddableListing(UUID userId, Listing listing) {
        if (listing.getSeller().getId().equals(userId)) {
            throw new IllegalArgumentException("Bạn không thể thêm sản phẩm của chính mình vào giỏ hàng.");
        }
        if (listing.getStatus() != ListingStatus.ACTIVE || listing.isAdminRestricted()) {
            throw new AppException(ErrorCode.LISTING_NOT_AVAILABLE);
        }
        if (listing.getQuantity() == null || listing.getQuantity() < 1) {
            throw new IllegalArgumentException("Sản phẩm này đã hết hàng.");
        }
        if (listing.getListingScope() == ListingScope.SHOP) {
            Shop shop = shopRepository.findById(listing.getSeller().getId())
                    .orElseThrow(() -> new AppException(ErrorCode.SHOP_SUSPENDED));
            if (shop.getStatus() != ShopStatus.ACTIVE) {
                throw new AppException(ErrorCode.SHOP_SUSPENDED);
            }
        }
    }

    private CartResponse buildCartResponse(UUID userId) {
        List<CartItem> items = cartItemRepository.findAllByUserIdDetailed(userId);
        Map<UUID, Shop> shopMap = loadShopsForItems(items);

        Map<String, GroupAccumulator> groupMap = new LinkedHashMap<>();
        int totalQuantity = 0;
        int availableItems = 0;
        int unavailableItems = 0;
        BigDecimal availableSubtotal = BigDecimal.ZERO;

        for (CartItem ci : items) {
            Listing listing = ci.getListing();
            User seller = listing.getSeller();
            boolean isShop = listing.getListingScope() == ListingScope.SHOP;
            Shop shop = isShop ? shopMap.get(seller.getId()) : null;

            String unavailableReason = listing.getSeller().getId().equals(userId)
                    ? "Tin đăng của chính bạn"
                    : checkUnavailableReason(listing, shopMap);
            boolean available = unavailableReason == null;

            int stock = Math.max(0, listing.getQuantity() == null ? 0 : listing.getQuantity());
            int effectiveQty = available ? Math.min(ci.getQuantity(), stock) : ci.getQuantity();
            BigDecimal unitPrice = listing.getPrice() == null ? BigDecimal.ZERO : listing.getPrice();
            BigDecimal subtotal = unitPrice.multiply(BigDecimal.valueOf(effectiveQty));

            totalQuantity += ci.getQuantity();
            if (available) {
                availableItems++;
                availableSubtotal = availableSubtotal.add(subtotal);
            } else {
                unavailableItems++;
            }

            String displayName = isShop && shop != null && StringUtils.hasText(shop.getShopName())
                    ? shop.getShopName()
                    : seller.getFullName();
            String avatarUrl = isShop && shop != null && StringUtils.hasText(shop.getAvatarUrl())
                    ? shop.getAvatarUrl()
                    : seller.getAvatarUrl();
            String profileUrl = isShop ? "/shops/" + seller.getId() : "/users/" + seller.getId();
            String groupKey = seller.getId() + ":" + listing.getListingScope().name();

            CartResponse.Item itemDto = new CartResponse.Item(
                    ci.getId(),
                    listing.getId(),
                    listing.getTitle(),
                    unitPrice,
                    effectiveQty,
                    stock,
                    subtotal,
                    listing.primaryImageUrl(),
                    listing.getCategory() != null ? listing.getCategory().getName() : null,
                    listing.getCategory() != null ? listing.getCategory().getSlug() : null,
                    listing.getItemCondition() != null ? listing.getItemCondition().name() : null,
                    listing.getCity(),
                    listing.getStatus().name(),
                    available,
                    unavailableReason,
                    listing.getListingScope().name(),
                    seller.getId(),
                    displayName,
                    ci.getUpdatedAt()
            );

            GroupAccumulator acc = groupMap.computeIfAbsent(groupKey, key -> new GroupAccumulator(
                    key,
                    seller.getId(),
                    listing.getListingScope().name(),
                    displayName,
                    avatarUrl,
                    profileUrl
            ));
            acc.items.add(itemDto);
            if (available) {
                acc.subtotal = acc.subtotal.add(subtotal);
            }
        }

        List<CartResponse.SellerGroup> groups = groupMap.values().stream()
                .map(acc -> new CartResponse.SellerGroup(
                        acc.groupKey,
                        acc.sellerId,
                        acc.listingScope,
                        acc.displayName,
                        acc.avatarUrl,
                        acc.profileUrl,
                        acc.subtotal,
                        acc.items
                ))
                .toList();

        return new CartResponse(
                totalQuantity,
                items.size(),
                availableItems,
                unavailableItems,
                availableSubtotal,
                groups
        );
    }

    private Map<UUID, Shop> loadShopsForItems(List<CartItem> items) {
        Set<UUID> shopSellerIds = items.stream()
                .map(CartItem::getListing)
                .filter(l -> l.getListingScope() == ListingScope.SHOP)
                .map(l -> l.getSeller().getId())
                .collect(Collectors.toSet());
        if (shopSellerIds.isEmpty()) return Map.of();
        return shopRepository.findAllById(shopSellerIds).stream()
                .collect(Collectors.toMap(Shop::getId, Function.identity()));
    }

    private String checkUnavailableReason(Listing listing, Map<UUID, Shop> shopMap) {
        if (listing.isAdminRestricted()) {
            return "Tin đăng đang bị hạn chế";
        }
        if (listing.getStatus() == ListingStatus.SOLD) {
            return "Đã bán hết";
        }
        if (listing.getStatus() != ListingStatus.ACTIVE) {
            return "Sản phẩm tạm ngừng bán";
        }
        if (listing.getQuantity() == null || listing.getQuantity() <= 0) {
            return "Đã hết hàng";
        }
        if (listing.getListingScope() == ListingScope.SHOP) {
            Shop shop = shopMap.get(listing.getSeller().getId());
            if (shop == null || shop.getStatus() != ShopStatus.ACTIVE) {
                return "Cửa hàng tạm ngừng hoạt động";
            }
        }
        return null;
    }

    private static final class GroupAccumulator {
        final String groupKey;
        final UUID sellerId;
        final String listingScope;
        final String displayName;
        final String avatarUrl;
        final String profileUrl;
        BigDecimal subtotal = BigDecimal.ZERO;
        final List<CartResponse.Item> items = new ArrayList<>();

        GroupAccumulator(String groupKey, UUID sellerId, String listingScope,
                         String displayName, String avatarUrl, String profileUrl) {
            this.groupKey = groupKey;
            this.sellerId = sellerId;
            this.listingScope = listingScope;
            this.displayName = displayName;
            this.avatarUrl = avatarUrl;
            this.profileUrl = profileUrl;
        }
    }
}
