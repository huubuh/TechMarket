package com.pcmarket.ai.assistant.service;

import com.pcmarket.ai.assistant.dto.PcBuilderCheckRequest;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckResponse;
import com.pcmarket.ai.assistant.engine.CompatibilityChecker;
import com.pcmarket.ai.assistant.engine.PartCatalog;
import com.pcmarket.ai.assistant.engine.PartCategories;
import com.pcmarket.ai.assistant.engine.SpecValues;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CompatibilityReport;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PcBuilderService {

    private final PartCatalog partCatalog;
    private final CompatibilityChecker compatibilityChecker;

    @Transactional(readOnly = true)
    public PcBuilderCheckResponse checkBuild(PcBuilderCheckRequest request) {
        List<UUID> ids = request == null || request.listingIds() == null
                ? List.of()
                : request.listingIds().stream().filter(Objects::nonNull).distinct().toList();

        if (ids.isEmpty()) {
            return new PcBuilderCheckResponse(true, BigDecimal.ZERO, null, List.of());
        }

        List<BuildPart> parts = partCatalog.findVisible(ids);
        BigDecimal budget = request != null && request.budget() != null && request.budget().compareTo(BigDecimal.ZERO) > 0
                ? request.budget()
                : null;
        CompatibilityReport report = compatibilityChecker.check(parts, budget);

        Integer recommendedPsu = estimateRecommendedPsu(parts);
        List<PcBuilderCheckResponse.CheckItem> checks = report.checks().stream()
                .map(check -> new PcBuilderCheckResponse.CheckItem(
                        check.rule(),
                        check.status().name(),
                        check.message(),
                        check.listingIds().stream().map(UUID::toString).toList()
                ))
                .toList();

        return new PcBuilderCheckResponse(report.compatible(), report.total(), recommendedPsu, checks);
    }

    private Integer estimateRecommendedPsu(List<BuildPart> parts) {
        double cpuTdp = 0;
        double gpuTdp = 0;
        boolean hasCpuOrGpu = false;
        for (BuildPart part : parts) {
            if (PartCategories.CPU.equals(part.category())) {
                Double tdp = SpecValues.number(part.specs(), "tdp");
                if (tdp != null) {
                    cpuTdp += tdp;
                    hasCpuOrGpu = true;
                }
            } else if (PartCategories.VGA.equals(part.category())) {
                Double tdp = SpecValues.number(part.specs(), "tdp");
                if (tdp != null) {
                    gpuTdp += tdp;
                    hasCpuOrGpu = true;
                }
            }
        }
        return hasCpuOrGpu ? CompatibilityChecker.requiredPsuWattage(cpuTdp, gpuTdp) : null;
    }
}
