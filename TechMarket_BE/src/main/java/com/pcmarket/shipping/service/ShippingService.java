package com.pcmarket.shipping.service;

import com.pcmarket.order.entity.Order;
import com.pcmarket.shipping.dto.GhnWebhookRequest;

import java.math.BigDecimal;
import java.util.UUID;

public interface ShippingService {
    BigDecimal quoteFee(Order order);

    void createShipment(Order order);

    boolean isSimulatorEnabled();

    void handleGhnWebhook(String token, GhnWebhookRequest request);

    void simulate(UUID userId, boolean admin, Long orderId, String status);
}
