package com.pcmarket.shipping.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;

@JsonIgnoreProperties(ignoreUnknown = true)
public record GhnWebhookRequest(
        @JsonProperty("OrderCode") String orderCode,
        @JsonProperty("Status") String status
) {}
