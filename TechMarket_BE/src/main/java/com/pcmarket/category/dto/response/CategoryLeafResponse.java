package com.pcmarket.category.dto.response;

import java.util.Map;

public record CategoryLeafResponse(Long id, String name, String slug, String path, Map<String, Object> specTemplate) {}
