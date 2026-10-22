package com.pcmarket.ai.listingai.service;

import com.pcmarket.ai.listingai.config.ListingAiProperties;
import com.pcmarket.ai.listingai.dto.ProductVisionResponse;
import com.pcmarket.ai.listingai.dto.ProductVisionResponse.Specification;
import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse.*;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis;
import com.pcmarket.ai.listingai.repository.ListingAiAnalysisRepository;
import com.pcmarket.category.dto.response.CategoryLeafResponse;
import com.pcmarket.category.service.CategoryService;
import com.pcmarket.category.service.SpecificationValidationService;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;
import java.util.regex.Pattern;

import static com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Status.*;
import static com.pcmarket.common.exception.ErrorCode.*;

@Service
@RequiredArgsConstructor
@Slf4j
public class ListingAiProcessingServiceImpl implements ListingAiProcessingService {
    // Các câu cam kết AI không được tự viết thay người bán.
    private static final Pattern UNSAFE_CLAIMS = Pattern.compile(
            "chinh hang|hoat dong tot|hoat dong on dinh|chay tot|chua (?:qua )?sua|bao hanh|bao test|"
                    + "nguyen seal|nguyen zin|nhu moi|moi \\d{2,3} ?%|cam ket|gia ban|\\b(?:vnd|usd)\\b");
    private final ListingAiAnalysisRepository repository;
    private final CategoryService categories;
    private final ProductVisionService vision;
    private final SpecificationValidationService specifications;
    private final TransactionTemplate transactions;

    @Override
    public void process(UUID id) {
        try {
            var analysis = repository.findById(id).orElse(null);
            if (analysis == null || analysis.getStatus() != RUNNING) return;
            if (expired(analysis)) {
                fail(id, AI_INTERRUPTED);
                return;
            }
            var allowed = categories.getLeafCategories().stream()
                    .filter(category -> analysis.getCategoryId() == null
                            || category.id().equals(analysis.getCategoryId())).toList();
            if (allowed.isEmpty()) {
                fail(id, AI_CATEGORY_UNAVAILABLE);
                return;
            }
            ProductVisionResponse response = vision.analyze(analysis.getImages(), allowed);
            if (response.error() != null) {
                finish(id, null, response.error());
                return;
            }
            finish(id, validate(response, analysis, allowed), null);
        } catch (Exception exception) {
            ErrorCode code = exception instanceof AppException app ? app.getErrorCode() : AI_PROVIDER_ERROR;
            log.warn("Listing AI analysis {} failed: {}", id, code);
            finish(id, null, code);
        }
    }

    private Result validate(ProductVisionResponse response, ListingAiAnalysis analysis, List<CategoryLeafResponse> allowed) {
        var prediction = response.prediction();
        if (prediction.multipleProducts()) throw new AppException(AI_MULTIPLE_PRODUCTS);
        var category = allowed.stream().filter(c -> c.id().equals(prediction.categoryId())).findFirst().orElse(null);

        var templateKeys = templateKeys(category);
        var proposed = new LinkedHashMap<String, String>();
        var extras = new LinkedHashMap<String, String>();
        var seen = new HashSet<String>();
        // Giá trị bị loại, dùng để kiểm tra nội dung có nhắc tới không.
        var removedValues = new ArrayList<String>();
        for (Specification spec : prediction.specifications()) {
            if (!seen.add(spec.key())) {
                // Thông số bị trả trùng thì bỏ.
                removedValues.add(spec.value());
                String previous = proposed.remove(spec.key());
                if (previous == null) previous = extras.remove(spec.key());
                if (previous != null) removedValues.add(previous);
            } else if (!hasObservedText(spec, analysis)) {
                // Không đọc được từ ảnh thì bỏ.
                removedValues.add(spec.value());
            } else if (category != null && !templateKeys.contains(spec.key())) {
                // Không có trong mẫu danh mục thì đưa vào thông số bổ sung.
                extras.put(spec.key().trim(), spec.value().trim());
            } else {
                proposed.put(spec.key(), spec.value());
            }
        }
        // Chưa có danh mục thì bỏ thông số.
        Map<String, Object> values = Map.of();
        if (category != null) {
            var validated = specifications.validate(category.specTemplate(), proposed);
            values = validated.values();
            validated.rejectedKeys().forEach(key -> removedValues.add(proposed.get(key)));
        }
        String title = prediction.title().trim();
        String description = prediction.description().trim();
        String text = title + " " + description;
        // Nội dung không đáng tin thì thay bằng nội dung tối giản.
        if (mentionsAny(text, removedValues) || UNSAFE_CLAIMS.matcher(normalize(text)).find()) {
            title = category == null ? "" : "Bán " + category.name();
            description = minimalDescription(category, values);
        }
        // Tiêu đề quá ngắn thì dùng tên danh mục.
        if (!title.isEmpty() && title.length() < 5) {
            title = category == null ? "" : "Bán " + category.name();
        }
        return new Result(description, title, category == null ? null : category.id(), values, extras);
    }

    private Set<String> templateKeys(CategoryLeafResponse category) {
        var keys = new HashSet<String>();
        if (category != null && category.specTemplate() != null && category.specTemplate().get("fields") instanceof List<?> fields) {
            for (Object item : fields) {
                if (item instanceof Map<?, ?> field && field.get("key") instanceof String key) keys.add(key);
            }
        }
        return keys;
    }

    private boolean mentionsAny(String text, List<String> values) {
        String normalizedText = normalize(text);
        // Bỏ giá trị quá ngắn để tránh khớp nhầm.
        return values.stream().filter(Objects::nonNull).map(this::normalize)
                .anyMatch(value -> value.length() >= 2 && normalizedText.contains(value));
    }

    private boolean hasObservedText(Specification spec, ListingAiAnalysis analysis) {
        // Thông số phải kèm chữ đọc được từ một ảnh hợp lệ.
        if (spec.value().isBlank() || spec.observedText() == null || spec.observedText().isBlank()) return false;
        return spec.imageIndex() != null && spec.imageIndex() >= 0
                && spec.imageIndex() < analysis.getImages().size();
    }

    private String minimalDescription(CategoryLeafResponse category, Map<String, Object> values) {
        if (category == null) return "";
        StringBuilder text = new StringBuilder("Thông tin sản phẩm: ").append(category.name()).append(".");
        if (category.specTemplate() != null && category.specTemplate().get("fields") instanceof List<?> fields) {
            for (Object item : fields) {
                if (item instanceof Map<?, ?> field && values.containsKey(field.get("key"))) {
                    text.append("\n").append(field.get("label")).append(": ").append(values.get(field.get("key"))).append(".");
                }
            }
        }
        return text.toString();
    }

    private String normalize(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFD).replaceAll("\\p{M}", "")
                .replace('đ', 'd').replace('Đ', 'D').toLowerCase(Locale.ROOT).trim();
    }

    @Override
    public void fail(UUID id, ErrorCode code) { finish(id, null, code); }

    private void finish(UUID id, Result result, ErrorCode code) {
        transactions.executeWithoutResult(transaction -> {
            var analysis = repository.findByIdForUpdate(id).orElse(null);
            // Lượt đã kết thúc thì không ghi đè.
            if (analysis == null || analysis.getStatus() != RUNNING) return;
            // Xong khi đã quá hạn thì vẫn tính là gián đoạn.
            ErrorCode finalCode = expired(analysis) ? AI_INTERRUPTED : code;
            analysis.setStatus(finalCode == null ? SUCCEEDED : FAILED);
            analysis.setResult(finalCode == null ? result : null);
            analysis.setError(finalCode == null ? null : new AnalysisError(finalCode.name(), finalCode.getMessage()));
            repository.save(analysis);
        });
    }

    private boolean expired(ListingAiAnalysis analysis) {
        return analysis.getCreatedAt().isBefore(LocalDateTime.now().minus(ListingAiProperties.STALE_AFTER));
    }
}
