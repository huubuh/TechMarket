package com.pcmarket.ai.listingai.service;

import com.pcmarket.common.exception.ErrorCode;
import java.util.UUID;

public interface ListingAiProcessingService {
    void process(UUID id);
    void fail(UUID id, ErrorCode code);
}
