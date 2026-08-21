package com.pcmarket.common.exception;

public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }

    public ResourceNotFoundException(String resource, String field, Object value) {
        super(String.format("Không tìm thấy %s với %s: '%s'", resource, field, value));
    }
}
