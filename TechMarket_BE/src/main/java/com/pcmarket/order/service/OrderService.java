package com.pcmarket.order.service;

import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.order.entity.ShippingMethod;
import com.pcmarket.order.dto.CreateOrderRequest;
import com.pcmarket.order.dto.HandoverRequest;
import com.pcmarket.order.dto.OrderFilterRequest;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.dto.OrderStatusCount;
import com.pcmarket.order.dto.PublicSoldItemResponse;
import com.pcmarket.order.dto.SellerDashboardResponse;
import com.pcmarket.order.dto.ShippingQuoteResponse;
import com.pcmarket.order.dto.UpdateMeetupRequest;
import com.pcmarket.order.dto.UpdateOrderStatusRequest;
import com.pcmarket.order.dto.OrderAddressRequest;
import com.pcmarket.order.dto.UpdateOrderInfoRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;
import java.util.UUID;

public interface OrderService {
    ShippingQuoteResponse quoteOrderAddress(UUID buyerId, Long orderId, OrderAddressRequest request);
    OrderResponse updateOrderInfo(UUID buyerId, Long orderId, UpdateOrderInfoRequest request);
    OrderResponse createOrder(UUID buyerId, CreateOrderRequest request, String idempotencyKey);
    ShippingQuoteResponse quoteShipping(UUID buyerId, CreateOrderRequest request);
    Page<OrderResponse> getBoughtOrders(UUID buyerId, OrderFilterRequest filter, Pageable pageable);
    Page<OrderResponse> getSoldOrders(UUID sellerId, ListingScope listingScope, OrderFilterRequest filter, Pageable pageable);
    SellerDashboardResponse getSellerDashboard(UUID sellerId, ListingScope listingScope, int days, ShippingMethod shippingMethod);
    List<OrderStatusCount> countBoughtByStatus(UUID buyerId);
    List<OrderStatusCount> countSoldByStatus(UUID sellerId, ListingScope listingScope);
    List<PublicSoldItemResponse> getPublicSoldItems(UUID sellerId, ListingScope listingScope);
    OrderResponse getOrder(UUID userId, Long orderId, ListingScope listingScope);
    OrderResponse updateOrderStatus(UUID userId, Long orderId, ListingScope listingScope, UpdateOrderStatusRequest request);
    OrderResponse confirmHandover(UUID userId, Long orderId, ListingScope listingScope, HandoverRequest request);
    OrderResponse updateMeetup(UUID userId, Long orderId, ListingScope listingScope, UpdateMeetupRequest request);
}
