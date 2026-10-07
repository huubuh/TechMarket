package com.pcmarket.favorite;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.favorite.entity.Favorite;
import com.pcmarket.favorite.repository.FavoriteRepository;
import com.pcmarket.favorite.service.FavoriteServiceImpl;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.favorite.dto.FavoriteListingResponse;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class FavoriteServiceImplTest {

    @Mock FavoriteRepository favoriteRepository;
    @Mock ListingRepository listingRepository;
    @Mock ShopRepository shopRepository;
    @Mock ListingMapper listingMapper;
    @InjectMocks FavoriteServiceImpl service;

    private final UUID userId = UUID.randomUUID();
    private final UUID listingId = UUID.randomUUID();
    private Listing listing;

    @BeforeEach
    void setUp() {
        User seller = new User();
        seller.setId(UUID.randomUUID());
        listing = Listing.builder().id(listingId).seller(seller).listingScope(ListingScope.PERSONAL)
                .status(ListingStatus.ACTIVE).build();
    }

    @Test
    void add_shouldSaveFavoriteForActiveListing() {
        when(listingRepository.findById(listingId)).thenReturn(Optional.of(listing));
        when(favoriteRepository.existsByUser_IdAndListing_Id(userId, listingId)).thenReturn(false);

        service.add(userId, listingId);

        verify(favoriteRepository).insertIfAbsent(userId, listingId);
    }

    @Test
    void add_shouldBeIdempotentWhenAlreadyFavorited() {
        when(listingRepository.findById(listingId)).thenReturn(Optional.of(listing));
        when(favoriteRepository.existsByUser_IdAndListing_Id(userId, listingId)).thenReturn(true);

        service.add(userId, listingId);

        verify(favoriteRepository, never()).insertIfAbsent(any(), any());
    }

    @Test
    void add_shouldRejectOwnListing() {
        listing.getSeller().setId(userId);
        when(listingRepository.findById(listingId)).thenReturn(Optional.of(listing));

        AppException e = assertThrows(AppException.class, () -> service.add(userId, listingId));

        assertEquals(ErrorCode.FAVORITE_OWN_LISTING, e.getErrorCode());
    }

    @Test
    void add_shouldRejectAdminRestrictedListing() {
        listing.setStatus(ListingStatus.ADMIN_HIDDEN);
        listing.setAdminRestricted(true);
        when(listingRepository.findById(listingId)).thenReturn(Optional.of(listing));
        when(favoriteRepository.existsByUser_IdAndListing_Id(userId, listingId)).thenReturn(false);

        AppException e = assertThrows(AppException.class, () -> service.add(userId, listingId));

        assertEquals(ErrorCode.FAVORITE_LISTING_UNAVAILABLE, e.getErrorCode());
    }

    @Test
    void add_shouldFailWhenListingMissing() {
        when(listingRepository.findById(listingId)).thenReturn(Optional.empty());

        AppException e = assertThrows(AppException.class, () -> service.add(userId, listingId));

        assertEquals(ErrorCode.LISTING_NOT_FOUND, e.getErrorCode());
    }

    @Test
    void remove_shouldDeleteByUserAndListing() {
        service.remove(userId, listingId);

        verify(favoriteRepository).deleteByUserAndListing(userId, listingId);
    }

    @Test
    void listingIds_shouldReturnIdsExcludingArchived() {
        when(favoriteRepository.findListingIdsByUser(userId, ListingStatus.ARCHIVED)).thenReturn(List.of(listingId));

        assertEquals(List.of(listingId), service.listingIds(userId));
    }

    @Test
    void list_shouldMarkAdminHiddenListingAsUnavailable() {
        listing.setStatus(ListingStatus.ADMIN_HIDDEN);
        listing.setAdminRestricted(true);
        Favorite favorite = Favorite.builder().listing(listing).build();
        var pageable = PageRequest.of(0, 12);
        when(favoriteRepository.findByUser_IdAndListing_StatusNot(userId, ListingStatus.ARCHIVED, pageable))
                .thenReturn(new PageImpl<>(List.of(favorite), pageable, 1));

        PagedResponse<FavoriteListingResponse> result = service.list(userId, pageable);

        assertEquals(1, result.getContent().size());
        assertEquals(false, result.getContent().get(0).available());
    }

    @Test
    void list_shouldMarkActiveListingAsAvailable() {
        Favorite favorite = Favorite.builder().listing(listing).build();
        var pageable = PageRequest.of(0, 12);
        when(favoriteRepository.findByUser_IdAndListing_StatusNot(userId, ListingStatus.ARCHIVED, pageable))
                .thenReturn(new PageImpl<>(List.of(favorite), pageable, 1));

        assertEquals(true, service.list(userId, pageable).getContent().get(0).available());
    }
}
