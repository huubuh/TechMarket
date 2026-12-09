package com.pcmarket.order.repository;

import com.pcmarket.order.entity.OrderStatusHistory;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface OrderStatusHistoryRepository extends JpaRepository<OrderStatusHistory, Long> {

    List<OrderStatusHistory> findByOrder_IdOrderByCreatedAtAscIdAsc(Long orderId);

    boolean existsByOrder_IdAndNote(Long orderId, String note);
}
