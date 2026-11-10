package com.pcmarket.order.service;

import com.pcmarket.chat.document.ChatMessageDocument;
import com.pcmarket.chat.service.ChatService;
import com.pcmarket.order.event.OrderChatEvent;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;

/** Đưa mốc đơn hàng vào chat; lỗi ở đây không ảnh hưởng đơn. */
@Service
@RequiredArgsConstructor
@Slf4j
public class OrderChatNotifier {

    private final ChatService chatService;

    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void onOrderChat(OrderChatEvent event) {
        try {
            var order = new ChatMessageDocument.OrderSnapshot(
                    event.orderId(), event.buyerId().toString(), event.listingScope());
            chatService.sendOrderMessage(event.listingId(), event.buyerId(), event.senderId(), event.content(), order);
        } catch (RuntimeException ex) {
            log.warn("Cannot send order update to chat for listing {}", event.listingId(), ex);
        }
    }
}
