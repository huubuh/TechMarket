package com.pcmarket.listing.service;

import com.pcmarket.category.entity.Category;
import com.pcmarket.category.repository.CategoryRepository;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.common.exception.ResourceNotFoundException;

import com.pcmarket.listing.dto.*;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingImage;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.listing.repository.ListingSpecification;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ListingService {

    private final ListingRepository listingRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    @Transactional
    public ListingDetailDto createListing(UUID sellerId, CreateListingRequest request) {
        User seller = userRepository.findById(sellerId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", sellerId));

        Category category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));

        Listing listing = Listing.builder()
                .seller(seller)
                .category(category)
                .title(request.getTitle())
                .description(request.getDescription())
                .price(request.getPrice())
                .itemCondition(request.getItemCondition())
                .listingType(request.getListingType() != null ? request.getListingType() : com.pcmarket.listing.entity.ListingType.SELL)
                .quantity(request.getQuantity() != null ? request.getQuantity() : 1)
                .status(ListingStatus.ACTIVE) // Default ACTIVE for now
                .specifications(request.getSpecifications())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .city(request.getCity())
                .build();

        if (request.getImages() != null && !request.getImages().isEmpty()) {
            for (CreateListingRequest.ImageDto imgDto : request.getImages()) {
                ListingImage image = ListingImage.builder()
                        .url(imgDto.getUrl())
                        .publicId(imgDto.getPublicId())
                        .sortOrder(imgDto.getSortOrder() != null ? imgDto.getSortOrder() : 0)
                        .isPrimary(imgDto.getIsPrimary() != null ? imgDto.getIsPrimary() : false)
                        .build();
                listing.addImage(image);
            }
        }

        listing = listingRepository.save(listing);
        return toDetailDto(listing);
    }

    @Transactional(readOnly = true)
    public PagedResponse<ListingDto> filterListings(ListingFilterDto filter) {
        Sort sort = Sort.by(
                "ASC".equalsIgnoreCase(filter.getSortDirection()) ? Sort.Direction.ASC : Sort.Direction.DESC,
                filter.getSortBy() != null ? filter.getSortBy() : "createdAt"
        );

        Pageable pageable = PageRequest.of(filter.getPage(), filter.getSize(), sort);

        Page<Listing> page = listingRepository.findAll(ListingSpecification.filter(filter), pageable);

        List<ListingDto> content = page.getContent().stream()
                .map(this::toSummaryDto)
                .collect(Collectors.toList());

        return PagedResponse.<ListingDto>builder()
                .content(content)
                .page(page.getNumber())
                .size(page.getSize())
                .totalElements(page.getTotalElements())
                .totalPages(page.getTotalPages())
                .last(page.isLast())
                .build();
    }

    @Transactional
    public ListingDetailDto getListingDetail(UUID id) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Listing", "id", id));

        listingRepository.incrementViewCount(id);
        return toDetailDto(listing);
    }

    @Transactional
    public ListingDetailDto updateListing(UUID id, UUID currentUserId, UpdateListingRequest request) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Listing", "id", id));

        if (!listing.getSeller().getId().equals(currentUserId)) {
            throw new AccessDeniedException("Bạn không có quyền chỉnh sửa bài đăng này");
        }

        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category", "id", request.getCategoryId()));
            listing.setCategory(category);
        }

        if (request.getTitle() != null) listing.setTitle(request.getTitle());
        if (request.getDescription() != null) listing.setDescription(request.getDescription());
        if (request.getPrice() != null) listing.setPrice(request.getPrice());
        if (request.getItemCondition() != null) listing.setItemCondition(request.getItemCondition());
        if (request.getListingType() != null) listing.setListingType(request.getListingType());
        if (request.getQuantity() != null) listing.setQuantity(request.getQuantity());
        if (request.getStatus() != null) listing.setStatus(request.getStatus());
        if (request.getSpecifications() != null) listing.setSpecifications(request.getSpecifications());
        if (request.getCity() != null) listing.setCity(request.getCity());
        if (request.getLatitude() != null) listing.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) listing.setLongitude(request.getLongitude());

        if (request.getImages() != null && !request.getImages().isEmpty()) {
            listing.getImages().clear();
            for (CreateListingRequest.ImageDto imgDto : request.getImages()) {
                ListingImage image = ListingImage.builder()
                        .url(imgDto.getUrl())
                        .publicId(imgDto.getPublicId())
                        .sortOrder(imgDto.getSortOrder() != null ? imgDto.getSortOrder() : 0)
                        .isPrimary(imgDto.getIsPrimary() != null ? imgDto.getIsPrimary() : false)
                        .build();
                listing.addImage(image);
            }
        }

        listing = listingRepository.save(listing);
        return toDetailDto(listing);
    }

    @Transactional
    public void deleteListing(UUID id, UUID currentUserId) {
        Listing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Listing", "id", id));

        if (!listing.getSeller().getId().equals(currentUserId)) {
            throw new AccessDeniedException("Bạn không có quyền xóa bài đăng này");
        }

        listingRepository.delete(listing);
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
                .quantity(listing.getQuantity())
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

    private ListingDetailDto toDetailDto(Listing listing) {
        List<ListingDetailDto.ImageSummary> images = listing.getImages().stream()
                .map(img -> ListingDetailDto.ImageSummary.builder()
                        .id(img.getId().toString())
                        .url(img.getUrl())
                        .publicId(img.getPublicId())
                        .isPrimary(img.getIsPrimary())
                        .sortOrder(img.getSortOrder())
                        .build())
                .collect(Collectors.toList());

        String fullShopAddress = java.util.stream.Stream.of(
                listing.getSeller().getAddress(),
                listing.getSeller().getWard(),
                listing.getSeller().getDistrict(),
                listing.getSeller().getCity()
        ).filter(s -> s != null && !s.isBlank())
         .collect(java.util.stream.Collectors.joining(", "));

        return ListingDetailDto.builder()
                .id(listing.getId().toString())
                .title(listing.getTitle())
                .description(listing.getDescription())
                .price(listing.getPrice())
                .itemCondition(listing.getItemCondition())
                .listingType(listing.getListingType())
                .quantity(listing.getQuantity())
                .status(listing.getStatus())
                .specifications(listing.getSpecifications())
                .latitude(listing.getLatitude())
                .longitude(listing.getLongitude())
                .city(listing.getCity() != null && !listing.getCity().isBlank() && !"Toàn quốc".equalsIgnoreCase(listing.getCity()) ? listing.getCity() : (!fullShopAddress.isBlank() ? fullShopAddress : listing.getSeller().getCity()))
                .viewCount(listing.getViewCount())
                .createdAt(listing.getCreatedAt())
                .updatedAt(listing.getUpdatedAt())
                .category(ListingDetailDto.CategorySummary.builder()
                        .id(listing.getCategory().getId())
                        .name(listing.getCategory().getName())
                        .slug(listing.getCategory().getSlug())
                        .specTemplate(listing.getCategory().getSpecTemplate())
                        .build())
                .seller(ListingDetailDto.SellerSummary.builder()
                        .id(listing.getSeller().getId().toString())
                        .fullName(listing.getSeller().getFullName())
                        .avatarUrl(listing.getSeller().getAvatarUrl())
                        .phone(listing.getSeller().getPhone())
                        .city(listing.getSeller().getCity())
                        .district(listing.getSeller().getDistrict())
                        .ward(listing.getSeller().getWard())
                        .address(listing.getSeller().getAddress())
                        .fullAddress(fullShopAddress)
                        .isVerified(listing.getSeller().getIsVerified())
                        .joinedAt(listing.getSeller().getCreatedAt())
                        .build())
                .images(images)
                .build();
    }
}
