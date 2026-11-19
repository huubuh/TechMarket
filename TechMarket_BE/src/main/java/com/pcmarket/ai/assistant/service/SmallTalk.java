package com.pcmarket.ai.assistant.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Set;

// Câu chào, câu xã giao trả lời ngay, không cần gọi AI.
public final class SmallTalk {

    private static final Set<String> PHRASES = Set.of(
            "chao", "xin chao", "chao ban", "chao shop", "chao ad", "hi", "hello", "helo", "alo", "hey",
            "cam on", "cam on ban", "thanks", "thank you", "ok", "oke", "okay", "uk", "um", "vang", "da",
            "ban la ai", "ban lam duoc gi", "ban giup duoc gi", "tam biet", "bye");

    public static final String REPLY = "Chào bạn! Mình giúp build cấu hình PC từ linh kiện, hoặc tư vấn chọn laptop, "
            + "màn hình, linh kiện, phụ kiện… từ hàng đang bán trên sàn. Bạn cần mua gì và ngân sách khoảng bao nhiêu?";

    private SmallTalk() {
    }

    public static boolean matches(String message) {
        return message == null || PHRASES.contains(plain(message)) || plain(message).isEmpty();
    }

    // Bỏ dấu, ký tự đặc biệt và khoảng trắng thừa để so khớp.
    static String plain(String text) {
        String noAccent = Normalizer.normalize(text.toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").replace('đ', 'd');
        return noAccent.replaceAll("[^a-z0-9 ]", " ").trim().replaceAll("\\s+", " ");
    }
}
