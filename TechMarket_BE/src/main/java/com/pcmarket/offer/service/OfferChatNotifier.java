package com.pcmarket.offer.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.enums.MessageType;
import com.pcmarket.chat.service.ChatService;
import com.pcmarket.offer.event.OfferChangedEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.Locale;

/** Đưa thay đổi của đề nghị vào hội thoại của tin. Chat chỉ để hiển thị nên lỗi ở đây không ảnh hưởng đề nghị. */
@Service
@RequiredArgsConstructor
@Slf4j
public class OfferChatNotifier {

    private final ChatService chatService;

    // Chạy sau khi đề nghị đã lưu xong.
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onOfferChanged(OfferChangedEvent event) {
        var card = ChatMessageDocument.OfferSnapshot.builder()
                .offerId(event.offerId().toString())
                .price(event.price())
                .status(event.status())
                .createdBy(event.createdBy())
                .expiresAt(event.expiresAt())
                .build();
        String price = formatPrice(event.price());
        try {
            switch (event.status()) {
                case PENDING -> chatService.sendOfferMessage(event.listingId(), event.buyerId(), event.actorId(),
                        MessageType.OFFER, "Đề nghị giá " + price, card);
                case ACCEPTED -> {
                    chatService.updateOfferCard(event.listingId(), event.buyerId(), event.actorId(), card);
                    sendNote(event, "Đã đồng ý giá " + price);
                }
                case REJECTED -> {
                    chatService.updateOfferCard(event.listingId(), event.buyerId(), event.actorId(), card);
                    sendNote(event, "Đã từ chối đề nghị " + price);
                }
                default -> chatService.updateOfferCard(event.listingId(), event.buyerId(), event.actorId(), card);
            }
        } catch (RuntimeException ex) {
            log.warn("Cannot sync offer {} to chat", event.offerId(), ex);
        }
    }

    private void sendNote(OfferChangedEvent event, String content) {
        chatService.sendOfferMessage(event.listingId(), event.buyerId(), event.actorId(), MessageType.SYSTEM, content, null);
    }

    private String formatPrice(BigDecimal price) {
        return NumberFormat.getIntegerInstance(Locale.forLanguageTag("vi-VN")).format(price) + " ₫";
    }
}
