package com.pcmarket.shipping.service;

import com.pcmarket.shipping.dto.ShipmentRequest;
import com.pcmarket.shipping.dto.ShipmentResult;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/** Vận chuyển giả lập khi chưa cấu hình GHN. */
@Component
public class MockShippingProvider implements ShippingProvider {
    private static final BigDecimal FLAT_FEE = BigDecimal.valueOf(30_000);

    @Override
    public String name() {
        return "MOCK";
    }

    @Override
    public BigDecimal quote(ShipmentRequest request) {
        return FLAT_FEE;
    }

    @Override
    public ShipmentResult create(ShipmentRequest request) {
        String trackingCode = "MOCK" + request.clientOrderCode().replace("-", "");
        return new ShipmentResult(trackingCode, LocalDateTime.now().plusDays(3));
    }
}
