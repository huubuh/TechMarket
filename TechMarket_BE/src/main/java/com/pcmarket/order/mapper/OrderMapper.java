package com.pcmarket.order.mapper;

import com.pcmarket.order.dto.OrderHistoryResponse;
import com.pcmarket.order.entity.OrderStatusHistory;
import org.mapstruct.Mapper;

import java.util.List;

@Mapper(componentModel = "spring")
public interface OrderMapper {
    List<OrderHistoryResponse> toHistoryResponses(List<OrderStatusHistory> history);

    OrderHistoryResponse toHistoryResponse(OrderStatusHistory history);
}
