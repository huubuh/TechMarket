package com.pcmarket.category.service;

import java.util.List;
import java.util.Map;

public interface SpecificationValidationService {
    ValidationResult validate(Map<String, Object> template, Map<String, String> proposed);

    record ValidationResult(Map<String, Object> values, List<String> rejectedKeys) {}
}
