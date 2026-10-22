package com.pcmarket.listing.service;

import com.pcmarket.common.dto.PagedResponse;
import com.pcmarket.listing.dto.request.CreateListingRequest;
import com.pcmarket.listing.dto.request.HideListingRequest;
import com.pcmarket.listing.dto.request.ListingFilterRequest;
import com.pcmarket.listing.dto.request.RejectListingRequest;
import com.pcmarket.listing.dto.request.ReviewListingRequest;
import com.pcmarket.listing.dto.request.SaveListingDraftRequest;
import com.pcmarket.listing.dto.request.UpdateListingRequest;
import com.pcmarket.listing.dto.response.ListingDetailResponse;
import com.pcmarket.listing.dto.response.ListingResponse;
import com.pcmarket.listing.dto.response.ListingHistoryResponse;
import com.pcmarket.listing.dto.response.ListingModerationInput;
import java.util.List;
import java.util.UUID;

public interface ListingService {
    ListingDetailResponse createListing(UUID sellerId, CreateListingRequest request);
    ListingDetailResponse createDraft(UUID sellerId, SaveListingDraftRequest request);
    ListingDetailResponse saveDraft(UUID id, UUID userId, SaveListingDraftRequest request);
    ListingDetailResponse submitListing(UUID id, UUID userId);
    ListingDetailResponse withdrawListing(UUID id, UUID userId);
    ListingDetailResponse updateListing(UUID id, UUID userId, UpdateListingRequest request);
    ListingDetailResponse hideListing(UUID id, UUID userId);
    ListingDetailResponse restoreListing(UUID id, UUID userId);
    ListingDetailResponse markSold(UUID id, UUID userId);
    void deleteListing(UUID id, UUID userId);
    ListingDetailResponse approveListing(UUID id, UUID adminId, ReviewListingRequest request);
    ListingDetailResponse rejectListing(UUID id, UUID adminId, RejectListingRequest request);
    ListingDetailResponse hideListingByAdmin(UUID id, UUID adminId, HideListingRequest request);
    /** null khi tin không còn chờ đúng phiên duyệt này. */
    ListingModerationInput getModerationInput(UUID id, UUID reviewId);
    /** reasons rỗng thì tự duyệt; ngược lại giữ chờ admin và ghi lý do vào lịch sử. */
    void applyAutoModeration(UUID id, UUID reviewId, List<String> reasons);
    PagedResponse<ListingResponse> filterListings(ListingFilterRequest filter);
    PagedResponse<ListingResponse> getMyListings(UUID sellerId, ListingFilterRequest filter);
    PagedResponse<ListingResponse> getAdminListings(ListingFilterRequest filter);
    ListingDetailResponse getListingDetail(UUID id, UUID viewerId);
    ListingDetailResponse getAdminListingDetail(UUID id);
    PagedResponse<ListingHistoryResponse> getHistory(UUID id, UUID userId, int page, int size);
}
