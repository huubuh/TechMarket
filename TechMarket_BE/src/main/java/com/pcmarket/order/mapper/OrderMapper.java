package com.pcmarket.order.mapper;

import com.pcmarket.order.dto.OrderHistoryResponse;
import com.pcmarket.order.entity.OrderStatusHistory;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;
import com.pcmarket.order.entity.Order;

import java.util.List;

@Mapper(componentModel = "spring")
public interface OrderMapper {
    @Mapping(target = "id", ignore = true)
    Order copyForShippingQuote(Order order);

    List<OrderHistoryResponse> toHistoryResponses(List<OrderStatusHistory> history);

    OrderHistoryResponse toHistoryResponse(OrderStatusHistory history);
}
