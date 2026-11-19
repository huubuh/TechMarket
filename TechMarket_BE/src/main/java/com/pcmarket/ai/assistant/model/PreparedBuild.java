package com.pcmarket.ai.assistant.model;

import java.util.List;

// Ứng viên chờ AI hoặc code chọn; platform null với phụ kiện.
public record PreparedBuild(PlatformChoice platform, List<CategoryCandidates> candidates) {

    public boolean ready() {
        return platform == null || platform.found();
    }
}
