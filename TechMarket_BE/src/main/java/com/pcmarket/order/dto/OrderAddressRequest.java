package com.pcmarket.order.dto;

import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record OrderAddressRequest(@NotNull UUID addressId) {}
