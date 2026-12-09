package com.pcmarket.geolocation.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.geolocation.dto.NearbyShopResponse;
import com.pcmarket.geolocation.service.NominatimClient.Coordinates;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shipping.service.AdministrativeAreaClient;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.UserAddress;
import com.pcmarket.user.repository.UserAddressRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class GeolocationService {
    private static final double MAX_RADIUS_KM = 50;

    private final ShopRepository shopRepository;
    private final ListingRepository listingRepository;
    private final ListingMapper listingMapper;
    private final UserAddressRepository userAddressRepository;
    private final AdministrativeAreaClient areas;
    private final NominatimClient nominatim;

    // Cửa hàng trong bán kính có tin đang bán, gần nhất trước.
    @Transactional(readOnly = true)
    public List<NearbyShopResponse> findNearbyShops(double latitude, double longitude, double radiusKm) {
        double radius = Math.min(Math.max(radiusKm, 1), MAX_RADIUS_KM);
        Map<Shop, Double> inRange = shopRepository.findByStatusAndLatitudeIsNotNull(ShopStatus.ACTIVE).stream()
                .collect(Collectors.toMap(shop -> shop,
                        shop -> distanceKm(latitude, longitude, shop.getLatitude(), shop.getLongitude())));
        inRange.values().removeIf(distance -> distance > radius);
        if (inRange.isEmpty()) return List.of();

        Map<UUID, List<Listing>> listingsByShop = listingRepository
                .findBySellerIdInAndListingScopeAndStatusAndAdminRestrictedFalseOrderByCreatedAtDesc(
                        inRange.keySet().stream().map(Shop::getId).toList(), ListingScope.SHOP, ListingStatus.ACTIVE)
                .stream()
                .collect(Collectors.groupingBy(listing -> listing.getSeller().getId()));

        return inRange.entrySet().stream()
                .filter(entry -> listingsByShop.containsKey(entry.getKey().getId()))
                .sorted(Map.Entry.comparingByValue())
                .map(entry -> toResponse(entry.getKey(), listingsByShop.get(entry.getKey().getId())))
                .toList();
    }

    // Tọa độ của địa chỉ đã lưu, dùng khi người dùng không bật định vị.
    public Coordinates locateAddress(UUID userId, UUID addressId) {
        UserAddress address = userAddressRepository.findByIdAndUser_Id(addressId, userId)
                .orElseThrow(() -> new AppException(ErrorCode.ADDRESS_NOT_FOUND));
        return nominatim.locate(address.getAddressDetail(), address.getWard(), address.getCity())
                .orElse(null);
    }

    private NearbyShopResponse toResponse(Shop shop, List<Listing> listings) {
        List<ListingResponse> summaries = listings.stream()
                .map(listing -> listingMapper.toSummary(listing, shop, false))
                .toList();
        return new NearbyShopResponse(shop.getId(), shop.getShopName(), shop.getAvatarUrl(), address(shop),
                shop.getLatitude(), shop.getLongitude(), summaries);
    }

    private String address(Shop shop) {
        return areas.names(shop.getProvinceCode(), shop.getWardCode())
                .map(names -> Stream.of(shop.getAddressDetail(), names.ward(), names.province())
                        .filter(StringUtils::hasText)
                        .collect(Collectors.joining(", ")))
                .orElse(shop.getAddressDetail());
    }

    // Khoảng cách theo đường chim bay.
    private static double distanceKm(double lat1, double lon1, double lat2, double lon2) {
        final double earthRadiusKm = 6371;
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);
        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);
        return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
