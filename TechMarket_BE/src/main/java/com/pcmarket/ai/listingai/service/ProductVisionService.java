package com.pcmarket.ai.listingai.service;

import com.pcmarket.ai.listingai.dto.ProductVisionResponse;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Image;
import com.pcmarket.category.dto.response.CategoryLeafResponse;
import java.util.List;

public interface ProductVisionService {
    ProductVisionResponse analyze(List<Image> images, List<CategoryLeafResponse> categories);
}
