package com.pcmarket.ai.moderation.dto;

import java.util.List;

public record ModerateRequest(String categorySlug, List<String> imageUrls, List<String> videoFrameUrls) {}
