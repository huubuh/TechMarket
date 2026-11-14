package com.pcmarket.order.service;

import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.order.dto.OrderResponse;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.repository.OrderRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Quản trị viên theo dõi và xác nhận hoàn tiền.
@Service
@RequiredArgsConstructor
public class RefundService {
    private final OrderRepository orderRepository;
    private final OrderWorkflow orderWorkflow;

    @Transactional(readOnly = true)
    public Page<OrderResponse> list(PaymentStatus status, Pageable pageable) {
        return orderRepository.findByPaymentStatus(status, pageable).map(OrderResponse::fromEntity);
    }

    @Transactional
    public OrderResponse confirm(Long orderId, String reference) {
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        return OrderResponse.fromEntity(orderWorkflow.refund(order, reference.trim()));
    }
}
