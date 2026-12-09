package com.pcmarket.upload.controller;

import com.pcmarket.auth.security.CustomUserDetails;
import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.upload.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.Map;

@RestController
@RequestMapping("/upload")
@RequiredArgsConstructor
public class UploadController {

    private final CloudinaryService cloudinaryService;

    @PostMapping("/image")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadImage(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "folder", required = false, defaultValue = "listings") String folder,
            @AuthenticationPrincipal CustomUserDetails user) throws IOException {
        Map<String, String> result = cloudinaryService.uploadImage(file, folder, user.getId());
        return ResponseEntity.ok(ApiResponse.success("Upload ảnh thành công", result));
    }

    @PostMapping("/video")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadVideo(
            @RequestParam("file") MultipartFile file,
            @AuthenticationPrincipal CustomUserDetails user) throws IOException {
        return ResponseEntity.ok(ApiResponse.success("Upload video thành công", cloudinaryService.uploadVideo(file, user.getId())));
    }

    // publicId có "/" nên dùng query param.
    @DeleteMapping("/image")
    public ResponseEntity<ApiResponse<Void>> deleteImage(
            @RequestParam("publicId") String publicId, @AuthenticationPrincipal CustomUserDetails user) {
        cloudinaryService.deleteOwnedImage(publicId, user.getId());
        return ResponseEntity.ok(ApiResponse.success("Xóa ảnh thành công", null));
    }

    @DeleteMapping("/video")
    public ResponseEntity<ApiResponse<Void>> deleteVideo(
            @RequestParam("publicId") String publicId, @AuthenticationPrincipal CustomUserDetails user) {
        cloudinaryService.deleteOwnedVideo(publicId, user.getId());
        return ResponseEntity.ok(ApiResponse.success("Xóa video thành công", null));
    }
}
