package com.pcmarket.chat.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.chat.dto.response.ChatAttachmentUploadResponse;
import com.pcmarket.chat.service.ChatAttachmentService;
import com.pcmarket.common.dto.ApiResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/chat/attachments")
@RequiredArgsConstructor
public class ChatAttachmentController {

    private final ChatAttachmentService attachmentService;

    @PostMapping
    public ResponseEntity<ApiResponse<ChatAttachmentUploadResponse>> upload(
            @AuthenticationPrincipal CustomUserDetails currentUser,
            @RequestParam("file") MultipartFile file) {
        return ResponseEntity.ok(ApiResponse.success("Upload tệp thành công",
                attachmentService.upload(currentUser.getId(), file)));
    }
}
