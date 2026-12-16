package com.pcmarket.shipping.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.shipping.dto.ShipmentRequest;
import com.pcmarket.shipping.dto.ShipmentResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeParseException;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CancellationException;

@Slf4j
@Component
public class GhnShippingProvider implements ShippingProvider {
    private static final String PREVIEW_PATH = "/shiip/public-api/v2/shipping-order/preview";
    private static final String CREATE_PATH = "/shiip/public-api/v2/shipping-order/create";

    private final RestClient client;

    public GhnShippingProvider(@Qualifier("ghnRestClient") RestClient client) {
        this.client = client;
    }

    @Override
    public String name() {
        return "GHN";
    }

    @Override
    public BigDecimal quote(ShipmentRequest request) {
        JsonNode data = post(PREVIEW_PATH, body(request, false));
        return BigDecimal.valueOf(data.path("total_fee").asLong());
    }

    @Override
    public ShipmentResult create(ShipmentRequest request) {
        JsonNode data = post(CREATE_PATH, body(request, true));
        String trackingCode = data.path("order_code").asText("");
        if (trackingCode.isBlank()) throw new AppException(ErrorCode.SHIPPING_PROVIDER_ERROR);
        return new ShipmentResult(trackingCode, parseTime(data.path("expected_delivery_time").asText(null)));
    }

    private Map<String, Object> body(ShipmentRequest request, boolean withClientCode) {
        Map<String, Object> body = new LinkedHashMap<>();
        if (withClientCode) body.put("client_order_code", request.clientOrderCode());
        // Người bán trả phí ship; tiền thu hộ đã gồm phí.
        body.put("payment_type_id", 1);
        body.put("required_note", "CHOXEMHANGKHONGTHU");
        body.put("to_name", request.receiverName());
        body.put("to_phone", request.receiverPhone());
        body.put("to_address", String.join(", ",
                request.receiverAddress(), request.receiverWard(), request.receiverProvince()));
        body.put("to_ward_name", request.receiverWard());
        body.put("to_province_name", request.receiverProvince());
        body.put("is_new_to_address", true);
        ShipmentRequest.Sender sender = request.sender();
        if (sender != null) {
            body.put("from_name", sender.name());
            body.put("from_phone", sender.phone());
            body.put("from_address", String.join(", ", sender.address(), sender.ward(), sender.province()));
            body.put("from_ward_name", sender.ward());
            body.put("from_province_name", sender.province());
            body.put("is_new_from_address", true);
        }
        body.put("cod_amount", request.codAmount());
        body.put("content", request.content());
        ShipmentRequest.Parcel parcel = request.parcel();
        body.put("weight", parcel.weightGrams());
        if (parcel.hasSize()) {
            body.put("length", parcel.lengthCm());
            body.put("width", parcel.widthCm());
            body.put("height", parcel.heightCm());
        }
        body.put("service_type_id", 2);
        return body;
    }

    private JsonNode post(String path, Map<String, Object> body) {
        try {
            JsonNode response = client.post()
                    .uri(path)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null || response.path("code").asInt() != 200) {
                log.warn("GHN rejected request {}: {}", path, response == null ? "empty" : response.path("message").asText());
                throw new AppException(ErrorCode.SHIPPING_PROVIDER_ERROR);
            }
            return response.path("data");
        } catch (RestClientResponseException exception) {
            log.warn("GHN request {} failed with {}: {}", path, exception.getStatusCode(), exception.getResponseBodyAsString());
            if (exception.getResponseBodyAsString().contains("deadline exceeded")) {
                throw new AppException(ErrorCode.SHIPPING_PROVIDER_UNAVAILABLE, exception);
            }
            throw new AppException(ErrorCode.SHIPPING_PROVIDER_ERROR, exception);
        } catch (RestClientException | CancellationException exception) {
            log.warn("GHN request {} failed: {}", path, exception.getMessage());
            throw new AppException(ErrorCode.SHIPPING_PROVIDER_UNAVAILABLE, exception);
        }
    }

    private LocalDateTime parseTime(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return OffsetDateTime.parse(value).atZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        } catch (DateTimeParseException exception) {
            return null;
        }
    }
}
