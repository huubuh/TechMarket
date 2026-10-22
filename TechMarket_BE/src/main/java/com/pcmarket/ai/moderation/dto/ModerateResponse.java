package com.pcmarket.ai.moderation.dto;

import java.util.List;

public record ModerateResponse(boolean passed, List<String> reasons) {}
