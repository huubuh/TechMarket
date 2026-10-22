package com.pcmarket.upload.service;

import com.cloudinary.Cloudinary;
import com.cloudinary.utils.ObjectUtils;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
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

    /** Lưu theo thư mục người dùng. */
    public Map<String, String> uploadImage(MultipartFile file, String folder, UUID ownerId) throws IOException {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("File tải lên không được để trống");
        }
        if (folder == null || !folder.matches("[a-z]+")) {
            throw new IllegalArgumentException("Thư mục không hợp lệ");
        }

        try {
            return doUploadImage(file, folder + "/" + ownerId);
        } catch (Exception ex) {
            // Báo lỗi thật để người dùng tải lại, không thay bằng ảnh khác.
            log.warn("Cloudinary image upload failed: {}", ex.getMessage());
            throw new AppException(ErrorCode.IMAGE_UPLOAD_FAILED, ex);
        }
    }

    /** Tải ảnh vào thư mục cố định; lỗi được ném nguyên để nơi gọi báo lỗi riêng. */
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

    public Map<String, String> uploadVideo(MultipartFile file, UUID ownerId) throws IOException {
        if (file == null || file.isEmpty() || file.getContentType() == null
                || !file.getContentType().startsWith("video/")) {
            throw new IllegalArgumentException("File tải lên phải là video");
        }
        Map<?, ?> uploadResult;
        try {
            uploadResult = cloudinary.uploader().upload(file.getBytes(), ObjectUtils.asMap(
                    "folder", "pcmarket/listings/videos/" + ownerId,
                    "resource_type", "video"
            ));
        } catch (Exception ex) {
            log.warn("Cloudinary video upload failed: {}", ex.getMessage());
            throw new AppException(ErrorCode.VIDEO_UPLOAD_FAILED, ex);
        }
        Map<String, String> result = new HashMap<>();
        result.put("url", (String) uploadResult.get("secure_url"));
        result.put("publicId", (String) uploadResult.get("public_id"));
        return result;
    }

    /** Chỉ xóa tệp của người gọi. */
    public void deleteOwnedImage(String publicId, UUID ownerId) {
        if (publicId == null || !publicId.matches("pcmarket/[a-z]+/" + ownerId + "/[^/]+")) {
            throw new AppException(ErrorCode.UPLOAD_FORBIDDEN);
        }
        deleteImage(publicId);
    }

    public void deleteOwnedVideo(String publicId, UUID ownerId) {
        if (publicId == null || !publicId.matches("pcmarket/listings/videos/" + ownerId + "/[^/]+")) {
            throw new AppException(ErrorCode.UPLOAD_FORBIDDEN);
        }
        try {
            cloudinary.uploader().destroy(publicId, ObjectUtils.asMap("resource_type", "video"));
        } catch (Exception ex) {
            log.warn("Could not destroy video on Cloudinary: {}", ex.getMessage());
        }
    }

    public void deleteImage(String publicId) {
        if (publicId != null && !publicId.isEmpty()) {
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
