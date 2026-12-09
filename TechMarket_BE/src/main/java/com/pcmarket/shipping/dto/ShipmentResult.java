package com.pcmarket.shipping.dto;

import java.time.LocalDateTime;

public record ShipmentResult(String trackingCode, LocalDateTime expectedDeliveryAt) {}
