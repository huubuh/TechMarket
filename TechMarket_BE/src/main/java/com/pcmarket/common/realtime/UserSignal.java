package com.pcmarket.common.realtime;

import java.util.UUID;

public record UserSignal(UUID userId, Type type) {

    public enum Type { ORDER, NOTIFICATION }

    public record Payload(Type type) {}
}
