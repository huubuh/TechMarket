package com.pcmarket.ai.assistant.model;

// Đổi món này, giữ nguyên các món còn lại.
public record PartSwap(String category, Direction direction) {

    public enum Direction {
        CHEAPER,
        UPGRADE,
        OTHER
    }
}
