package com.pcmarket.ai.assistant.controller;

import com.pcmarket.ai.assistant.dto.AiChatRequest;
import com.pcmarket.ai.assistant.dto.AiChatResponse;
import com.pcmarket.ai.assistant.dto.ListingFactCheckResponse;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckRequest;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckResponse;
import com.pcmarket.ai.assistant.dto.SavePcBuildRequest;
import com.pcmarket.ai.assistant.dto.SavedPcBuildResponse;
import com.pcmarket.ai.assistant.service.AiAssistantService;
import com.pcmarket.ai.assistant.service.ListingFactCheckService;
import com.pcmarket.ai.assistant.service.PcBuilderService;
import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestParam;
import com.pcmarket.ai.assistant.dto.AiConversationDetail;
import com.pcmarket.ai.assistant.dto.AiConversationSummary;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/ai")
@RequiredArgsConstructor
public class AiAssistantController {

    private final AiAssistantService aiAssistantService;
    private final PcBuilderService pcBuilderService;
    private final ListingFactCheckService listingFactCheckService;

    @DeleteMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteConversation(
            @PathVariable String id, @AuthenticationPrincipal CustomUserDetails user) {
        return aiAssistantService.deleteConversation(user.getId(), id)
                ? ResponseEntity.ok(ApiResponse.<Void>success(null))
                : ResponseEntity.notFound().build();
    }

    @GetMapping("/conversations")
    public ApiResponse<List<AiConversationSummary>> history(@AuthenticationPrincipal CustomUserDetails user) {
        return ApiResponse.success(aiAssistantService.history(user.getId()));
    }

    @GetMapping("/conversations/{id}")
    public ResponseEntity<ApiResponse<AiConversationDetail>> conversation(
            @PathVariable String id, @AuthenticationPrincipal CustomUserDetails user) {
        return aiAssistantService.conversation(user.getId(), id)
                .map(detail -> ResponseEntity.ok(ApiResponse.success(detail)))
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    // Khách chưa đăng nhập vẫn chat được.
    @PostMapping("/chat")
    public ResponseEntity<ApiResponse<AiChatResponse>> chatWithAi(
            @Valid @RequestBody AiChatRequest request, @AuthenticationPrincipal CustomUserDetails currentUser) {
        AiChatResponse response = aiAssistantService.processChat(request,
                currentUser == null ? null : currentUser.getId());
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // Kiểm chứng thông số kỹ thuật và mức giá sản phẩm bằng AI + đối chiếu Google Search.
    @PostMapping("/listings/{listingId}/fact-check")
    public ResponseEntity<ApiResponse<ListingFactCheckResponse>> factCheckListing(
            @PathVariable UUID listingId,
            @RequestParam(defaultValue = "false") boolean refresh) {
        return ResponseEntity.ok(ApiResponse.success(
                listingFactCheckService.factCheckListing(listingId, refresh)));
    }

    // Kiểm tra 10 quy tắc tương thích phần cứng trực tiếp cho trang Tự Build PC.
    @PostMapping("/pc-builder/check")
    public ResponseEntity<ApiResponse<PcBuilderCheckResponse>> checkPcBuild(
            @Valid @RequestBody PcBuilderCheckRequest request) {
        return ResponseEntity.ok(ApiResponse.success(pcBuilderService.checkBuild(request)));
    }

    @GetMapping("/pc-builder/builds")
    public ResponseEntity<ApiResponse<List<SavedPcBuildResponse>>> listSavedPcBuilds(
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success(pcBuilderService.listSavedBuilds(currentUser.getId())));
    }

    @PostMapping("/pc-builder/builds")
    public ResponseEntity<ApiResponse<SavedPcBuildResponse>> createSavedPcBuild(
            @Valid @RequestBody SavePcBuildRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã lưu cấu hình PC",
                pcBuilderService.createSavedBuild(currentUser.getId(), request)));
    }

    @PutMapping("/pc-builder/builds/{buildId}")
    public ResponseEntity<ApiResponse<SavedPcBuildResponse>> updateSavedPcBuild(
            @PathVariable UUID buildId,
            @Valid @RequestBody SavePcBuildRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        return ResponseEntity.ok(ApiResponse.success("Đã cập nhật cấu hình PC",
                pcBuilderService.updateSavedBuild(currentUser.getId(), buildId, request)));
    }

    @DeleteMapping("/pc-builder/builds/{buildId}")
    public ResponseEntity<ApiResponse<Void>> deleteSavedPcBuild(
            @PathVariable UUID buildId,
            @AuthenticationPrincipal CustomUserDetails currentUser) {
        pcBuilderService.deleteSavedBuild(currentUser.getId(), buildId);
        return ResponseEntity.ok(ApiResponse.success("Đã xóa cấu hình PC", null));
    }
}
