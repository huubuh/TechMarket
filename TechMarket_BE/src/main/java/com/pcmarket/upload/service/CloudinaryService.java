package com.pcmarket.upload.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class CloudinaryService {

    private final Cloudinary cloudinary;

    public Map<String, String> uploadImage(MultipartFile file, String folder) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File tải lên không được để trống");
        }

        try {
            return doUploadImage(file, folder);
        } catch (Exception ex) {
            log.warn("Cloudinary upload failed (dummy key or network issue), providing fallback image. Error: {}", ex.getMessage());

            // Resilient fallback for demo environment / unconfigured Cloudinary keys
            Map<String, String> fallback = new HashMap<>();
            fallback.put("url", "https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80");
            fallback.put("publicId", "fallback_" + UUID.randomUUID().toString().substring(0, 8));
            return fallback;
        }
    }

    /** Upload an identity image without silently replacing a failed upload with a fallback URL. */
    public Map<String, String> uploadImageStrict(MultipartFile file, String folder) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File tải lên không được để trống");
        }
        return doUploadImage(file, folder);
    }

    private Map<String, String> doUploadImage(MultipartFile file, String folder) throws IOException {
        Map<String, Object> uploadParams = ObjectUtils.asMap(
                "folder", "pcmarket/" + (folder != null ? folder : "misc"),
                "resource_type", "image",
                "quality", "auto",
                "fetch_format", "auto"
        );

        Map<?, ?> uploadResult = cloudinary.uploader().upload(file.getBytes(), uploadParams);
        Map<String, String> result = new HashMap<>();
        result.put("url", (String) uploadResult.get("secure_url"));
        result.put("publicId", (String) uploadResult.get("public_id"));
        return result;
    }

    public void deleteImage(String publicId) {
        if (publicId != null && !publicId.isEmpty() && !publicId.startsWith("fallback_")) {
            try {
                cloudinary.uploader().destroy(publicId, ObjectUtils.emptyMap());
            } catch (Exception ex) {
                log.warn("Could not destroy image on Cloudinary: {}", ex.getMessage());
            }
        }
    }

    public Map<String, Object> uploadAttachment(MultipartFile file) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File đính kèm không được để trống");
        }

        String contentType = file.getContentType();
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "document.pdf";
        boolean isImage = (contentType != null && contentType.startsWith("image/"))
                || (originalFilename.matches("(?i).*\\.(jpg|jpeg|png|gif|webp|svg)$"));

        String resourceType = isImage ? "image" : "raw";

        Map<String, Object> uploadParams = new HashMap<>();
        uploadParams.put("folder", "pcmarket/docs");
        uploadParams.put("resource_type", resourceType);

        if (!isImage) {
            // Guarantee file name retains .pdf or original extension so OS/browsers associate the PDF icon
            String cleanName = originalFilename.replaceAll("[^a-zA-Z0-9._-]", "_");
            if (!cleanName.toLowerCase().endsWith(".pdf") && contentType != null && contentType.contains("pdf")) {
                cleanName += ".pdf";
            }
            String publicId = UUID.randomUUID().toString().substring(0, 8) + "_" + cleanName;
            uploadParams.put("public_id", publicId);
        } else {
            uploadParams.put("use_filename", true);
            uploadParams.put("unique_filename", true);
        }

        Map<?, ?> uploadResult = cloudinary.uploader().upload(file.getBytes(), uploadParams);
        Map<String, Object> result = new HashMap<>();
        uploadResult.forEach((key, value) -> result.put(String.valueOf(key), value));
        result.put("url", (String) uploadResult.get("secure_url"));
        result.put("publicId", (String) uploadResult.get("public_id"));
        result.put("originalFilename", originalFilename);
        return result;
    }
}
