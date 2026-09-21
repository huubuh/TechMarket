package com.pcmarket.order.controller;

import com.pcmarket.common.dto.ApiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.Pageable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Collections;
import java.util.Map;

@RestController
@RequestMapping("/orders")
public class OrderController {

    @GetMapping("/bought")
    public ResponseEntity<ApiResponse<Page<Map<String, Object>>>> getBoughtOrders(Pageable pageable) {
        Page<Map<String, Object>> emptyPage = new PageImpl<>(Collections.emptyList(), pageable, 0);
        return ResponseEntity.ok(ApiResponse.success(emptyPage));
    }
}
