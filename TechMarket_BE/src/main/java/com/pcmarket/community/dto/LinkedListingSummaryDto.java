package com.pcmarket.community.dto;

import lombok.Builder;
import lombok.Data;

import java.math.BigDecimal;

@Data
@Builder
public class LinkedListingSummaryDto {
    private String id;
    private String title;
    private BigDecimal price;
    private String imageUrl;
    private String condition;
    private String status;
    private String city;
    private String categoryName;
}
