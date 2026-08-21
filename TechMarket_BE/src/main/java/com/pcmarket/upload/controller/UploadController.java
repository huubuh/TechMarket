package com.pcmarket.upload.controller;

import com.pcmarket.common.dto.ApiResponse;
import com.pcmarket.upload.service.CloudinaryService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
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
            @RequestParam(value = "folder", required = false, defaultValue = "listings") String folder) throws IOException {
        Map<String, String> result = cloudinaryService.uploadImage(file, folder);
        return ResponseEntity.ok(ApiResponse.success("Upload ảnh thành công", result));
    }

    @DeleteMapping("/image/{publicId}")
    public ResponseEntity<ApiResponse<Void>> deleteImage(@PathVariable String publicId) throws IOException {
        cloudinaryService.deleteImage(publicId);
        return ResponseEntity.ok(ApiResponse.success("Xóa ảnh thành công", null));
    }
}
