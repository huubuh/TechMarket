package com.pcmarket.ai.assistant.model;

import java.util.List;
import java.util.UUID;

public record CompatibilityCheck(String rule, CheckStatus status, String message, List<UUID> listingIds) {
}
