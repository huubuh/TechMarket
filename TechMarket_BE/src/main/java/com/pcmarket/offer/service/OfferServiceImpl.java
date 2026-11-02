package com.pcmarket.offer.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.offer.dto.CounterOfferRequest;
import com.pcmarket.offer.dto.CreateOfferRequest;
import com.pcmarket.offer.dto.OfferResponse;
import com.pcmarket.offer.entity.Offer;
import com.pcmarket.offer.entity.OfferActor;
import com.pcmarket.offer.entity.OfferStatus;
import com.pcmarket.offer.event.OfferChangedEvent;
import com.pcmarket.offer.mapper.OfferMapper;
import com.pcmarket.offer.repository.OfferRepository;
import com.pcmarket.shop.entity.ShopStatus;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OfferServiceImpl implements OfferService {

    private static final List<OfferStatus> OPEN_STATUSES = List.of(OfferStatus.PENDING, OfferStatus.ACCEPTED);
    private static final long RESPONSE_WINDOW_HOURS = 24;
    private static final long ORDER_WINDOW_HOURS = 24;

    private final OfferRepository offerRepository;
    private final ListingRepository listingRepository;
    private final UserRepository userRepository;
    private final ShopRepository shopRepository;
    private final OfferMapper offerMapper;
    private final ApplicationEventPublisher events;

    @Override
    @Transactional
    public OfferResponse create(UUID buyerId, CreateOfferRequest request) {
        User buyer = userRepository.findById(buyerId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        Listing listing = listingRepository.findById(request.listingId())
                .orElseThrow(() -> new AppException(ErrorCode.LISTING_NOT_FOUND));
        if (listing.getSeller().getId().equals(buyerId)) {
            throw new AppException(ErrorCode.OFFER_OWN_LISTING);
        }
        requireOfferable(listing);
        requireValidPrice(request.price(), listing);
        if (findOpenOffer(listing.getId(), buyerId).isPresent()) {
            throw new AppException(ErrorCode.OFFER_ALREADY_OPEN);
        }

        Offer offer = saveNewOffer(listing, buyer, request.price(), OfferActor.BUYER);
        return publishAndMap(offer, buyerId);
    }

    @Override
    @Transactional
    public OfferResponse accept(UUID userId, UUID offerId) {
        Offer offer = findForResponse(userId, offerId);
        requireOfferable(offer.getListing());
        offer.setStatus(OfferStatus.ACCEPTED);
        // Từ lúc chốt, người mua có thêm một khoảng thời gian để đặt hàng.
        offer.setExpiresAt(LocalDateTime.now().plusHours(ORDER_WINDOW_HOURS));
        return publishAndMap(offer, userId);
    }

    @Override
    @Transactional
    public OfferResponse reject(UUID userId, UUID offerId) {
        Offer offer = findForResponse(userId, offerId);
        offer.setStatus(OfferStatus.REJECTED);
        return publishAndMap(offer, userId);
    }

    @Override
    @Transactional
    public OfferResponse counter(UUID userId, UUID offerId, CounterOfferRequest request) {
        Offer current = findForResponse(userId, offerId);
        Listing listing = current.getListing();
        requireOfferable(listing);
        requireValidPrice(request.price(), listing);

        // Đóng đề nghị cũ trước, vì mỗi người mua chỉ có một đề nghị đang mở với một tin.
        current.setStatus(OfferStatus.COUNTERED);
        offerRepository.saveAndFlush(current);
        events.publishEvent(OfferChangedEvent.of(current, userId));

        OfferActor actor = current.isBuyer(userId) ? OfferActor.BUYER : OfferActor.SELLER;
        Offer next = saveNewOffer(listing, current.getBuyer(), request.price(), actor);
        return publishAndMap(next, userId);
    }

    @Override
    @Transactional(readOnly = true)
    public OfferResponse getCurrent(UUID buyerId, UUID listingId) {
        return offerRepository.findFirstByListing_IdAndBuyer_IdAndStatusIn(listingId, buyerId, OPEN_STATUSES)
                .filter(offer -> !offer.isExpired(LocalDateTime.now()))
                .map(offerMapper::toResponse)
                .orElse(null);
    }

    @Override
    @Transactional
    public BigDecimal useForOrder(UUID offerId, UUID buyerId, UUID listingId) {
        Offer offer = offerRepository.findByIdForUpdate(offerId)
                .filter(item -> item.isBuyer(buyerId) && item.getListing().getId().equals(listingId))
                .orElseThrow(() -> new AppException(ErrorCode.OFFER_NOT_FOUND));
        if (offer.getStatus() != OfferStatus.ACCEPTED) throw new AppException(ErrorCode.OFFER_STATE_CHANGED);
        if (offer.isExpired(LocalDateTime.now())) throw new AppException(ErrorCode.OFFER_EXPIRED);

        offer.setStatus(OfferStatus.COMPLETED);
        events.publishEvent(OfferChangedEvent.of(offer, buyerId));
        return offer.getPrice();
    }

    @Override
    @Transactional
    public int expireOverdue() {
        return offerRepository.expireOpenOffers(OfferStatus.EXPIRED, OPEN_STATUSES, LocalDateTime.now());
    }

    // Khóa đề nghị và kiểm tra người thao tác đúng là bên nhận của một đề nghị còn chờ.
    private Offer findForResponse(UUID userId, UUID offerId) {
        Offer offer = offerRepository.findByIdForUpdate(offerId)
                .filter(item -> item.isParticipant(userId))
                .orElseThrow(() -> new AppException(ErrorCode.OFFER_NOT_FOUND));
        if (offer.getStatus() != OfferStatus.PENDING) throw new AppException(ErrorCode.OFFER_STATE_CHANGED);
        if (offer.isExpired(LocalDateTime.now())) throw new AppException(ErrorCode.OFFER_EXPIRED);
        if (!offer.isReceiver(userId)) throw new AppException(ErrorCode.OFFER_FORBIDDEN);
        return offer;
    }

    // Đề nghị quá hạn mà job chưa kịp đóng thì đóng luôn để người mua trả giá lại được.
    private Optional<Offer> findOpenOffer(UUID listingId, UUID buyerId) {
        Optional<Offer> open = offerRepository.findFirstByListing_IdAndBuyer_IdAndStatusIn(
                listingId, buyerId, OPEN_STATUSES);
        if (open.isPresent() && open.get().isExpired(LocalDateTime.now())) {
            open.get().setStatus(OfferStatus.EXPIRED);
            offerRepository.saveAndFlush(open.get());
            return Optional.empty();
        }
        return open;
    }

    private Offer saveNewOffer(Listing listing, User buyer, BigDecimal price, OfferActor createdBy) {
        Offer offer = Offer.builder()
                .listing(listing)
                .buyer(buyer)
                .seller(listing.getSeller())
                .price(price)
                .status(OfferStatus.PENDING)
                .createdBy(createdBy)
                .expiresAt(LocalDateTime.now().plusHours(RESPONSE_WINDOW_HOURS))
                .build();
        try {
            return offerRepository.saveAndFlush(offer);
        } catch (DataIntegrityViolationException ex) {
            // Gửi trùng cùng lúc thì chỉ giữ một đề nghị đang mở.
            throw new AppException(ErrorCode.OFFER_ALREADY_OPEN);
        }
    }

    private OfferResponse publishAndMap(Offer offer, UUID actorId) {
        events.publishEvent(OfferChangedEvent.of(offer, actorId));
        return offerMapper.toResponse(offer);
    }

    // Chỉ trả giá được tin đang bán công khai và còn hàng.
    private void requireOfferable(Listing listing) {
        boolean shopInactive = listing.getListingScope() == ListingScope.SHOP
                && !shopRepository.existsByIdAndStatus(listing.getSeller().getId(), ShopStatus.ACTIVE);
        boolean inStock = listing.getQuantity() == null || listing.getQuantity() > 0;
        if (listing.getStatus() != ListingStatus.ACTIVE || listing.isAdminRestricted() || shopInactive || !inStock) {
            throw new AppException(ErrorCode.LISTING_NOT_AVAILABLE);
        }
    }

    private void requireValidPrice(BigDecimal price, Listing listing) {
        if (listing.getPrice() == null || price.compareTo(listing.getPrice()) >= 0) {
            throw new AppException(ErrorCode.OFFER_PRICE_INVALID);
        }
    }
}
