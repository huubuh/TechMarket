package com.pcmarket.chat.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;

import java.util.UUID;

public record CreateConversationRequest(
        UUID partnerId,
        UUID listingId
) {

    @AssertTrue(message = "Cần cung cấp partnerId hoặc listingId, không được cung cấp đồng thời cả hai")
    @JsonIgnore
    public boolean isTargetValid() {
        return (partnerId == null) ^ (listingId == null);
    }
}
