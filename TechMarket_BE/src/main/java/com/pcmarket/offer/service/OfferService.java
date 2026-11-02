package com.pcmarket.offer.service;

import com.pcmarket.offer.dto.CounterOfferRequest;
import com.pcmarket.offer.dto.CreateOfferRequest;
import com.pcmarket.offer.dto.OfferResponse;

import java.math.BigDecimal;
import java.util.UUID;

public interface OfferService {

    OfferResponse create(UUID buyerId, CreateOfferRequest request);

    OfferResponse accept(UUID userId, UUID offerId);

    OfferResponse reject(UUID userId, UUID offerId);

    OfferResponse counter(UUID userId, UUID offerId, CounterOfferRequest request);

    /** Đề nghị đang mở của người mua với tin; không có thì trả về null. */
    OfferResponse getCurrent(UUID buyerId, UUID listingId);

    /** Dùng đề nghị đã chốt trong giao dịch tạo đơn; trả về giá thỏa thuận. */
    BigDecimal useForOrder(UUID offerId, UUID buyerId, UUID listingId);

    int expireOverdue();
}
