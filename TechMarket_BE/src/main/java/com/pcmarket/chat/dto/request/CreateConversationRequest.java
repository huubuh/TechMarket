package com.pcmarket.chat.dto.request;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.validation.constraints.AssertTrue;

import java.util.UUID;
import com.pcmarket.chat.enums.ActorScope;

public record CreateConversationRequest(
        UUID partnerId,
        UUID listingId,
        ActorScope partnerScope
) {

    @AssertTrue(message = "Cần cung cấp partnerId hoặc listingId, không được cung cấp đồng thời cả hai")
    @JsonIgnore
    public boolean isTargetValid() {
        return (partnerId == null) ^ (listingId == null);
    }
}
