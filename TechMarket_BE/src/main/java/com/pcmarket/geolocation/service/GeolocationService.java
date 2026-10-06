package com.pcmarket.geolocation.service;

import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingShopLocationResponse;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.entity.ListingType;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GeolocationService {

    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;

    @Transactional(readOnly = true)
    public List<ListingResponse> findNearbyListings(double latitude, double longitude, double radiusKm) {
        List<Listing> allActiveListings = listingRepository.findAll((root, query, cb) ->
                cb.and(
                        cb.equal(root.get("status"), ListingStatus.ACTIVE),
                        cb.equal(root.get("listingType"), ListingType.SELL),
                        cb.isNotNull(root.get("latitude")),
                        cb.isNotNull(root.get("longitude"))
                )
        );

        return allActiveListings.stream()
                .filter(listing -> listing.getListingScope() != ListingScope.SHOP
                        || shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE))
                .filter(listing -> {
                    double dist = haversineDistanceKm(
                            latitude, longitude,
                            listing.getLatitude(), listing.getLongitude()
                    );
                    return dist <= radiusKm;
                })
                .map(this::toSummaryDto)
                .collect(Collectors.toList());
    }

    // Haversine formula calculation for geographical distance in kilometers
    private double haversineDistanceKm(double lat1, double lon1, double lat2, double lon2) {
        final int R = 6371; // Earth radius in km
        double latDistance = Math.toRadians(lat2 - lat1);
        double lonDistance = Math.toRadians(lon2 - lon1);

        double a = Math.sin(latDistance / 2) * Math.sin(latDistance / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(lonDistance / 2) * Math.sin(lonDistance / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    private ListingResponse toSummaryDto(Listing listing) {
        Shop shop = listing.getListingScope() == ListingScope.SHOP
                ? shopRepository.findByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE).orElse(null)
                : null;
        String primaryImage = listing.getImages().stream()
                .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                .map(ListingImage::getUrl)
                .findFirst()
                .orElse(listing.getImages().isEmpty() ? null : listing.getImages().get(0).getUrl());

        return ListingResponse.builder()
                .id(listing.getId())
                .title(listing.getTitle())
                .price(listing.getPrice())
                .itemCondition(listing.getItemCondition())
                .status(listing.getStatus())
                .primaryImageUrl(primaryImage)
                .categoryName(listing.getCategory().getName())
                .categorySlug(listing.getCategory().getSlug())
                .listingScope(listing.getListingScope())
                .sellerName(shop == null ? listing.getSeller().getFullName() : shop.getShopName())
                .sellerAvatarUrl(shop == null ? listing.getSeller().getAvatarUrl() : shop.getAvatarUrl())
                .city(listing.getCity())
                .shop(shop == null ? null : new ListingShopLocationResponse(
                        shop.getProvinceCode(), shop.getDistrictCode()))
                .viewCount(listing.getViewCount())
                .createdAt(listing.getCreatedAt())
                .build();
    }
}
