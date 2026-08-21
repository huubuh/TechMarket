package com.pcmarket.geolocation.service;

import com.pcmarket.listing.dto.ListingDto;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class GeolocationService {

    private final ListingRepository listingRepository;

    @Transactional(readOnly = true)
    public List<ListingDto> findNearbyListings(double latitude, double longitude, double radiusKm) {
        List<Listing> allActiveListings = listingRepository.findAll((root, query, cb) ->
                cb.and(
                        cb.equal(root.get("status"), ListingStatus.ACTIVE),
                        cb.isNotNull(root.get("latitude")),
                        cb.isNotNull(root.get("longitude"))
                )
        );

        return allActiveListings.stream()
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

    private ListingDto toSummaryDto(Listing listing) {
        String primaryImage = listing.getImages().stream()
                .filter(img -> Boolean.TRUE.equals(img.getIsPrimary()))
                .map(ListingImage::getUrl)
                .findFirst()
                .orElse(listing.getImages().isEmpty() ? null : listing.getImages().get(0).getUrl());

        return ListingDto.builder()
                .id(listing.getId().toString())
                .title(listing.getTitle())
                .price(listing.getPrice())
                .itemCondition(listing.getItemCondition())
                .listingType(listing.getListingType())
                .status(listing.getStatus())
                .primaryImageUrl(primaryImage)
                .categoryName(listing.getCategory().getName())
                .categorySlug(listing.getCategory().getSlug())
                .sellerName(listing.getSeller().getFullName())
                .sellerAvatarUrl(listing.getSeller().getAvatarUrl())
                .city(listing.getCity())
                .viewCount(listing.getViewCount())
                .createdAt(listing.getCreatedAt())
                .build();
    }
}
