package com.pcmarket.listing.service;

import com.pcmarket.listing.dto.response.ListingFacetsResponse.PriceBucket;

import java.math.BigDecimal;
import java.math.MathContext;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.TreeSet;

// Chia giá thành các khoảng theo thang log, mốc làm tròn cho dễ đọc.
final class PriceBuckets {

    private static final int BUCKET_COUNT = 20;
    private static final MathContext TWO_DIGITS = new MathContext(2, RoundingMode.HALF_UP);

    private PriceBuckets() {
    }

    static List<PriceBucket> of(List<BigDecimal> prices) {
        if (prices.isEmpty()) {
            return List.of();
        }
        BigDecimal min = prices.stream().min(BigDecimal::compareTo).orElseThrow();
        BigDecimal max = prices.stream().max(BigDecimal::compareTo).orElseThrow();
        List<BigDecimal> edges = edges(min, max);

        List<PriceBucket> buckets = new ArrayList<>();
        for (int i = 0; i < edges.size() - 1; i++) {
            BigDecimal from = edges.get(i);
            BigDecimal to = edges.get(i + 1);
            boolean last = i == edges.size() - 2;
            long count = prices.stream()
                    .filter(price -> price.compareTo(from) >= 0
                            && (last ? price.compareTo(to) <= 0 : price.compareTo(to) < 0))
                    .count();
            buckets.add(new PriceBucket(from, to, count));
        }
        return buckets;
    }

    private static List<BigDecimal> edges(BigDecimal min, BigDecimal max) {
        BigDecimal low = roundDown(min);
        BigDecimal high = roundUp(max);
        if (high.compareTo(low) <= 0) {
            return List.of(low, low.add(BigDecimal.ONE));
        }
        double logLow = Math.log(Math.max(low.doubleValue(), 1));
        double logHigh = Math.log(high.doubleValue());
        TreeSet<BigDecimal> edges = new TreeSet<>();
        edges.add(low);
        for (int i = 1; i < BUCKET_COUNT; i++) {
            double value = Math.exp(logLow + (logHigh - logLow) * i / BUCKET_COUNT);
            BigDecimal edge = new BigDecimal(value).round(TWO_DIGITS).setScale(0, RoundingMode.HALF_UP);
            if (edge.compareTo(low) > 0 && edge.compareTo(high) < 0) {
                edges.add(edge);
            }
        }
        edges.add(high);
        return new ArrayList<>(edges);
    }

    private static BigDecimal roundDown(BigDecimal value) {
        return value.round(new MathContext(2, RoundingMode.FLOOR)).setScale(0, RoundingMode.FLOOR);
    }

    private static BigDecimal roundUp(BigDecimal value) {
        return value.round(new MathContext(2, RoundingMode.CEILING)).setScale(0, RoundingMode.CEILING);
    }
}
