package com.pcmarket.chat.dto.response;

import java.util.List;
import java.util.UUID;

public record ReactionResponse(
        String emoji,
        List<UUID> userIds
) {
}
