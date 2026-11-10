package com.pcmarket.payment.service;

import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.order.entity.Order;
import com.pcmarket.order.entity.OrderActor;
import com.pcmarket.order.entity.OrderStatus;
import com.pcmarket.order.entity.PaymentMethod;
import com.pcmarket.order.entity.PaymentStatus;
import com.pcmarket.order.repository.OrderRepository;
import com.pcmarket.order.service.OrderWorkflow;
import com.pcmarket.payment.config.VnPayProperties;
import com.pcmarket.payment.dto.PaymentResultResponse;
import com.pcmarket.payment.dto.PaymentUrlResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
@RequiredArgsConstructor
public class PaymentServiceImpl implements PaymentService {
    private static final String TXN_SEPARATOR = "T";

    private final VnPayProperties properties;
    private final VnPayClient vnPayClient;
    private final OrderRepository orderRepository;
    private final OrderWorkflow orderWorkflow;

    @Override
    public boolean isVnPayAvailable() {
        return properties.isConfigured();
    }

    @Override
    @Transactional(readOnly = true)
    public PaymentUrlResponse createVnPayUrl(UUID buyerId, Long orderId, String clientIp) {
        if (!properties.isConfigured()) throw new AppException(ErrorCode.PAYMENT_NOT_CONFIGURED);
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Đơn hàng không tồn tại"));
        if (!order.getBuyer().getId().equals(buyerId)) throw new AppException(ErrorCode.ORDER_FORBIDDEN);
        if (order.getStatus() != OrderStatus.AWAITING_PAYMENT) throw new AppException(ErrorCode.ORDER_TRANSITION_INVALID);
        if (order.getPaymentDeadline().isBefore(LocalDateTime.now())) throw new AppException(ErrorCode.PAYMENT_EXPIRED);

        // Mỗi lần thanh toán dùng mã giao dịch mới.
        String txnRef = order.getId() + TXN_SEPARATOR + Instant.now().getEpochSecond();
        String url = vnPayClient.buildPaymentUrl(txnRef, order.getTotalAmount().longValueExact(),
                "Thanh toan don hang " + order.getOrderCode(), clientIp, order.getPaymentDeadline());
        return new PaymentUrlResponse(url);
    }

    @Override
    @Transactional
    public Map<String, String> handleVnPayIpn(Map<String, String> params) {
        CallbackResult result = handleCallback(params);
        return Map.of("RspCode", result.code(), "Message", result.message());
    }

    @Override
    @Transactional
    public PaymentResultResponse confirmVnPayReturn(Map<String, String> params) {
        CallbackResult result = handleCallback(params);
        if (result.order() == null) throw new AppException(ErrorCode.PAYMENT_SIGNATURE_INVALID);
        Order order = result.order();
        return new PaymentResultResponse(order.getId(), order.getOrderCode(),
                order.getPaymentStatus() == PaymentStatus.PAID);
    }

    // Xác minh kết quả VNPAY, không ghi nhận trùng.
    private CallbackResult handleCallback(Map<String, String> params) {
        if (!vnPayClient.verify(params)) return CallbackResult.reject("97", "Invalid signature");
        Long orderId = parseOrderId(params.get("vnp_TxnRef"));
        Order order = orderId == null ? null : orderRepository.findByIdForUpdate(orderId).orElse(null);
        // Đơn trả khi nhận không có giao dịch VNPay.
        if (order == null || order.getPaymentMethod() != PaymentMethod.VNPAY) {
            return CallbackResult.reject("01", "Order not found");
        }
        if (!String.valueOf(order.getTotalAmount().longValueExact() * 100).equals(params.get("vnp_Amount"))) {
            return CallbackResult.reject("04", "Invalid amount");
        }
        if (order.getPaymentStatus() != PaymentStatus.UNPAID) return new CallbackResult("02", "Order already confirmed", order);

        boolean success = "00".equals(params.get("vnp_ResponseCode")) && "00".equals(params.get("vnp_TransactionStatus"));
        // Thanh toán lỗi thì giữ đơn để người mua thử lại.
        if (!success) return new CallbackResult("00", "Confirm Success", order);

        String transactionNo = params.get("vnp_TransactionNo");
        if (OrderWorkflow.canMove(order, OrderStatus.PENDING, OrderActor.PAYMENT_GATEWAY)) {
            order.markPaid(transactionNo);
            orderWorkflow.moveTo(order, OrderStatus.PENDING, OrderActor.PAYMENT_GATEWAY, "Thanh toán VNPay thành công");
        } else {
            // Tiền về sau khi hủy thì ghi nhận để hoàn lại.
            order.setPaymentStatus(PaymentStatus.REFUND_PENDING);
            order.setPaymentTransactionNo(transactionNo);
            orderRepository.save(order);
            orderWorkflow.note(order, OrderActor.PAYMENT_GATEWAY, "Nhận tiền VNPay sau khi đơn đã hủy, chờ hoàn tiền");
            log.warn("VNPay payment arrived for closed order {}", order.getOrderCode());
        }
        return new CallbackResult("00", "Confirm Success", order);
    }

    private Long parseOrderId(String txnRef) {
        if (txnRef == null || !txnRef.contains(TXN_SEPARATOR)) return null;
        try {
            return Long.parseLong(txnRef.substring(0, txnRef.indexOf(TXN_SEPARATOR)));
        } catch (NumberFormatException exception) {
            return null;
        }
    }

    private record CallbackResult(String code, String message, Order order) {
        static CallbackResult reject(String code, String message) {
            return new CallbackResult(code, message, null);
        }
    }
}
