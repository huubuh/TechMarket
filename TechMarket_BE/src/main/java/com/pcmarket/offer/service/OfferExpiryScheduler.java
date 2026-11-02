package com.pcmarket.offer.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class OfferExpiryScheduler {

    private final OfferService offerService;

    // Đóng đề nghị quá hạn phản hồi hoặc đã chốt mà chưa đặt hàng.
    @Scheduled(fixedDelay = 60_000)
    public void expireOverdueOffers() {
        int expired = offerService.expireOverdue();
        if (expired > 0) log.info("Expired {} overdue offers", expired);
    }
}
