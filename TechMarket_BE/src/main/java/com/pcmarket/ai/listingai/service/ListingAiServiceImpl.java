package com.pcmarket.ai.listingai.service;

import com.pcmarket.ai.listingai.config.ListingAiProperties;
import com.pcmarket.ai.listingai.dto.request.CreateListingAiAnalysisRequest;
import com.pcmarket.ai.listingai.dto.response.ListingAiAnalysisResponse;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Image;
import com.pcmarket.ai.listingai.entity.ListingAiAnalysis;
import com.pcmarket.ai.listingai.mapper.ListingAiAnalysisMapper;
import com.pcmarket.ai.listingai.repository.ListingAiAnalysisRepository;
import com.pcmarket.category.service.CategoryService;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.user.repository.UserRepository;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import java.time.*;
import java.util.*;
import java.util.stream.IntStream;

import static com.pcmarket.ai.listingai.config.ListingAiProperties.STALE_AFTER;
import static com.pcmarket.ai.listingai.entity.ListingAiAnalysis.Status.RUNNING;
import static com.pcmarket.common.exception.ErrorCode.*;

@Service
public class ListingAiServiceImpl implements ListingAiService {
    // Giới hạn số lượt chạy cùng lúc của một người.
    private static final int MAX_RUNNING_PER_USER = 2;
    private static final ZoneId QUOTA_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private final ListingAiAnalysisRepository repository;
    private final UserRepository users;
    private final CategoryService categories;
    private final ListingAiProcessingService processing;
    private final ListingAiAnalysisMapper mapper;
    private final ListingAiProperties properties;
    private final TransactionTemplate transactions;
    private final TaskExecutor executor;
    private final LocalDateTime startupAt;

    public ListingAiServiceImpl(ListingAiAnalysisRepository repository, UserRepository users,
            CategoryService categories, ListingAiProcessingService processing, ListingAiAnalysisMapper mapper,
            ListingAiProperties properties, TransactionTemplate transactions,
            @Qualifier("listingAiExecutor") TaskExecutor executor) {
        this.repository = repository;
        this.users = users;
        this.categories = categories;
        this.processing = processing;
        this.mapper = mapper;
        this.properties = properties;
        this.transactions = transactions;
        this.executor = executor;
        this.startupAt = LocalDateTime.now();
    }

    @Override
    public ListingAiAnalysisResponse create(UUID ownerId, CreateListingAiAnalysisRequest request) {
        validateImages(request.publicIds());
        if (request.categoryId() != null) categories.getLeafCategory(request.categoryId());
        if (!properties.isConfigured()) throw new AppException(AI_NOT_CONFIGURED);
        var analysis = transactions.execute(status -> reserve(ownerId, request));
        Objects.requireNonNull(analysis);
        // Trả trạng thái đang chạy ngay; giao diện tự hỏi lại kết quả sau.
        var response = mapper.toResponse(analysis);
        try {
            executor.execute(() -> processing.process(analysis.getId()));
        } catch (TaskRejectedException exception) {
            processing.fail(analysis.getId(), AI_BUSY);
            throw new AppException(AI_BUSY);
        }
        return response;
    }

    private void validateImages(List<String> ids) {
        if (ids == null || ids.isEmpty() || ids.size() > 6
                || ids.stream().anyMatch(Objects::isNull) || new HashSet<>(ids).size() != ids.size()) {
            throw new AppException(AI_IMAGES_INVALID);
        }
        if (ids.stream().anyMatch(id -> id.length() > 255
                || !id.matches("pcmarket/listings/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*"))) {
            throw new AppException(AI_IMAGES_INVALID);
        }
    }

    private ListingAiAnalysis reserve(UUID ownerId, CreateListingAiAnalysisRequest request) {
        users.findByIdForUpdate(ownerId).orElseThrow(() -> new AppException(USER_NOT_FOUND));
        var now = LocalDateTime.now();
        // Đếm lượt dùng trong ngày theo giờ Việt Nam.
        var dayStart = LocalDate.now(QUOTA_ZONE).atStartOfDay(QUOTA_ZONE);
        var start = dayStart.withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        var end = dayStart.plusDays(1).withZoneSameInstant(ZoneId.systemDefault()).toLocalDateTime();
        if (repository.countByOwnerIdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(ownerId, start, end)
                >= properties.getDailyQuota()
                || repository.countByOwnerIdAndStatusAndCreatedAtGreaterThanEqual(
                        ownerId, RUNNING, now.minus(STALE_AFTER)) >= MAX_RUNNING_PER_USER) {
            throw new AppException(AI_QUOTA_EXCEEDED);
        }
        var analysis = new ListingAiAnalysis();
        analysis.setId(UUID.randomUUID());
        analysis.setOwnerId(ownerId);
        analysis.setStatus(RUNNING);
        analysis.setImages(IntStream.range(0, request.publicIds().size())
                .mapToObj(i -> new Image(i, request.publicIds().get(i))).toList());
        analysis.setCategoryId(request.categoryId());
        analysis.setCreatedAt(now);
        return repository.save(analysis);
    }

    @Override
    public ListingAiAnalysisResponse get(UUID ownerId, UUID id) {
        var analysis = owned(ownerId, id);
        // Chạy quá lâu thì báo thất bại để giao diện không chờ mãi.
        if (analysis.getStatus() == RUNNING
                && analysis.getCreatedAt().isBefore(LocalDateTime.now().minus(STALE_AFTER))) {
            processing.fail(id, AI_INTERRUPTED);
            analysis = owned(ownerId, id);
        }
        return mapper.toResponse(analysis);
    }

    private ListingAiAnalysis owned(UUID ownerId, UUID id) {
        return repository.findByIdAndOwnerId(id, ownerId).orElseThrow(() -> new AppException(AI_ANALYSIS_NOT_FOUND));
    }

    // Khởi động lại máy chủ thì báo thất bại các lượt đang chạy dở.
    @EventListener(ApplicationReadyEvent.class)
    public void recoverInterrupted() {
        repository.findIdsBefore(RUNNING, startupAt).forEach(id -> processing.fail(id, ErrorCode.AI_INTERRUPTED));
    }
}
