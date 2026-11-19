package com.pcmarket.ai.assistant.model;

import java.util.List;

public record CategoryCandidates(String category, CandidateStatus status, List<BuildPart> parts, String note) {
}
