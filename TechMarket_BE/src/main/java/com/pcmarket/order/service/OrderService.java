package com.pcmarket.order.service;

import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.UUID;

public interface OrderService {
    OrderResponse createOrder(UUID buyerId, CreateOrderRequest request);
    Page<OrderResponse> getBoughtOrders(UUID buyerId, OrderFilterRequest filter, Pageable pageable);
    Page<OrderResponse> getSoldOrders(UUID sellerId, ListingScope listingScope, OrderFilterRequest filter, Pageable pageable);
    OrderResponse getOrder(UUID userId, Long orderId, ListingScope listingScope);
    OrderResponse updateOrderStatus(UUID userId, Long orderId, ListingScope listingScope, UpdateOrderStatusRequest request);
}
