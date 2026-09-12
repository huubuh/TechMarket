package com.pcmarket.listing.dto;

import com.pcmarket.listing.entity.ItemCondition;
import com.pcmarket.listing.entity.ListingType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
public class CreateListingRequest {

    @NotNull(message = "Danh mục không được để trống")
    private Long categoryId;

    @NotBlank(message = "Tiêu đề không được để trống")
    @Size(min = 5, max = 255, message = "Tiêu đề phải từ 5-255 ký tự")
    private String title;

    @NotBlank(message = "Mô tả không được để trống")
    private String description;

    @NotNull(message = "Giá không được để trống")
    @DecimalMin(value = "0.0", message = "Giá phải lớn hơn hoặc bằng 0")
    private BigDecimal price;

    @NotNull(message = "Tình trạng linh kiện không được để trống")
    private ItemCondition itemCondition;

    private ListingType listingType = ListingType.SELL;

    @DecimalMin(value = "1", message = "Số lượng phải ít nhất là 1")
    private Integer quantity = 1;

    private Map<String, Object> specifications;

    private Double latitude;
    private Double longitude;
    private String city;

    private List<ImageDto> images;

    @Data
    public static class ImageDto {
        private String url;
        private String publicId;
        private Integer sortOrder;
        private Boolean isPrimary;
    }
}
