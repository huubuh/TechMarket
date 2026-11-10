package com.pcmarket.shipping.service;

import com.pcmarket.shipping.dto.ShipmentRequest;
import com.pcmarket.shipping.dto.ShipmentResult;

import java.math.BigDecimal;

public interface ShippingProvider {
    String name();

    BigDecimal quote(ShipmentRequest request);

    ShipmentResult create(ShipmentRequest request);
}
