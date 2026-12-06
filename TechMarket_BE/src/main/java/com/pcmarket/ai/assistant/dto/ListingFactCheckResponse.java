package com.pcmarket.ai.assistant.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ListingFactCheckResponse {

    private String listingId;
    private String listingTitle;
    private String productRecognized;
    /** VERIFIED | WARNING | HIGH_RISK | UNVERIFIABLE */
    private String verdict;
    /** 0..100 */
    private int trustScore;
    private boolean groundedWithGoogle;
    private String summary;
    private PriceAssessment priceAssessment;
    private List<SpecCheckItem> specChecks;
    private List<String> redFlags;
    private List<String> buyerTips;
    private List<ReferenceSource> sources;
    private String googleSearchSpecsUrl;
    private String googleSearchPriceUrl;
    private LocalDateTime checkedAt;
    private boolean cached;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class PriceAssessment {
        /** FAIR | SUSPICIOUSLY_LOW | HIGH | UNKNOWN */
        private String verdict;
        private Long marketMinVnd;
        private Long marketMaxVnd;
        private String comment;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class SpecCheckItem {
        private String fieldLabel;
        private String sellerValue;
        private String officialValue;
        /** MATCH | MISMATCH | SUSPICIOUS | UNVERIFIED */
        private String status;
        private String note;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ReferenceSource {
        private String title;
        private String url;
    }
}
