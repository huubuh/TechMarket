package com.pcmarket.ai.moderation.service;

import com.pcmarket.ai.moderation.config.ListingModerationProperties;
import com.pcmarket.ai.moderation.dto.ModerateRequest;
import com.pcmarket.ai.moderation.dto.ModerateResponse;
import com.pcmarket.listing.dto.response.ListingModerationInput;
import com.pcmarket.listing.event.ListingReviewRequestedEvent;
import com.pcmarket.listing.service.ListingService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.task.TaskExecutor;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

@Slf4j
@Service
public class ListingModerationServiceImpl implements ListingModerationService {
    private static final Pattern PHONE = Pattern.compile("(?<!\\d)(?:\\+?84|0)\\d(?:[\\s.-]?\\d){8}(?!\\d)");
    private static final Pattern LINK = Pattern.compile(
            "(?i)https?://|www\\.|\\b[a-z0-9-]+\\.(?:com|vn|net|org|me|link)\\b");

    private final ListingService listings;
    private final ListingModerationProperties properties;
    private final RestClient client;
    private final TaskExecutor executor;
    // Ảnh, video phải nằm trên kho của hệ thống.
    private final String systemMedia;

    public ListingModerationServiceImpl(ListingService listings, ListingModerationProperties properties,
            @Qualifier("listingModerationRestClient") RestClient client,
            @Qualifier("listingModerationExecutor") TaskExecutor executor,
            @Value("${app.cloudinary.cloud-name}") String cloudName) {
        this.listings = listings;
        this.properties = properties;
        this.client = client;
        this.executor = executor;
        this.systemMedia = "https://res.cloudinary.com/" + cloudName + "/";
    }

    // Chạy sau khi tin đã lưu xong.
    @TransactionalEventListener
    public void onReviewRequested(ListingReviewRequestedEvent event) {
        if (!properties.isConfigured()) return;
        try {
            executor.execute(() -> moderate(event.listingId(), event.reviewId()));
        } catch (TaskRejectedException exception) {
            log.warn("Moderation queue full, listing {} waits for admin", event.listingId());
        }
    }

    @Override
    public void moderate(UUID listingId, UUID reviewId) {
        List<String> reasons;
        try {
            ListingModerationInput input = listings.getModerationInput(listingId, reviewId);
            if (input == null) return;
            // Chữ có vấn đề thì không cần gửi ảnh cho AI.
            reasons = textReasons(input);
            if (reasons.isEmpty()) reasons = imageReasons(input);
        } catch (Exception exception) {
            log.warn("Auto moderation failed for listing {}: {}", listingId, exception.getMessage());
            reasons = List.of("Không kiểm tra tự động được");
        }
        try {
            listings.applyAutoModeration(listingId, reviewId, reasons);
        } catch (Exception exception) {
            log.warn("Could not apply auto moderation for listing {}: {}", listingId, exception.getMessage());
        }
    }

    private List<String> textReasons(ListingModerationInput input) {
        var reasons = new ArrayList<String>();
        String text = input.title() + "\n" + input.description();
        if (PHONE.matcher(text).find()) reasons.add("Nội dung có số điện thoại");
        if (LINK.matcher(text).find()) reasons.add("Nội dung có đường link");
        if (input.imageUrls().isEmpty()) reasons.add("Tin không có ảnh");
        if (input.imageUrls().stream().anyMatch(url -> !url.startsWith(systemMedia))) {
            reasons.add("Ảnh ngoài hệ thống, cần admin xem");
        }
        if (input.videoUrl() != null && !input.videoUrl().startsWith(systemMedia)) {
            reasons.add("Video ngoài hệ thống, cần admin xem");
        }
        return reasons;
    }

    private List<String> imageReasons(ListingModerationInput input) {
        List<String> images = input.imageUrls().stream().limit(6).map(url -> resize(url, "image")).toList();
        List<String> frames = input.videoUrl() == null ? List.of()
                : List.of("so_10p", "so_50p", "so_90p").stream().map(offset -> frame(input.videoUrl(), offset)).toList();
        ModerateResponse response = client.post().uri("/moderate")
                .header("X-Internal-Token", properties.getToken())
                .contentType(MediaType.APPLICATION_JSON)
                .body(new ModerateRequest(input.categorySlug(), images, frames))
                .retrieve().body(ModerateResponse.class);
        if (response == null) return List.of("Không kiểm tra tự động được");
        return response.passed() ? List.of() : response.reasons();
    }

    // Thu nhỏ ảnh
    private String resize(String url, String type) {
        return url.replace("/" + type + "/upload/", "/" + type + "/upload/c_limit,w_512,h_512,f_jpg/");
    }

    // Lấy một khung hình của video để kiểm tra như ảnh.
    private String frame(String videoUrl, String offset) {
        String url = videoUrl.replace("/video/upload/", "/video/upload/" + offset + ",c_limit,w_512,h_512/");
        return url.replaceFirst("\\.[a-zA-Z0-9]+$", ".jpg");
    }
}
