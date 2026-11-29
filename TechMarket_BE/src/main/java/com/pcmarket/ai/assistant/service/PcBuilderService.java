package com.pcmarket.ai.assistant.service;

import com.pcmarket.ai.assistant.dto.PcBuilderCheckRequest;
import com.pcmarket.ai.assistant.dto.PcBuilderCheckResponse;
import com.pcmarket.ai.assistant.dto.SavePcBuildRequest;
import com.pcmarket.ai.assistant.dto.SavedPcBuildResponse;
import com.pcmarket.ai.assistant.engine.CompatibilityChecker;
import com.pcmarket.ai.assistant.engine.PartCatalog;
import com.pcmarket.ai.assistant.engine.PartCategories;
import com.pcmarket.ai.assistant.engine.SpecValues;
import com.pcmarket.ai.assistant.entity.SavedPcBuild;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.CompatibilityReport;
import com.pcmarket.ai.assistant.repository.SavedPcBuildRepository;
import com.pcmarket.common.exception.AppException;
import com.pcmarket.common.exception.ErrorCode;
import com.pcmarket.common.exception.ResourceNotFoundException;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.entity.ListingStatus;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.repository.ShopRepository;
import com.pcmarket.user.entity.User;
import com.pcmarket.user.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PcBuilderService {

    private static final Set<String> VALID_SLOTS = Set.copyOf(PartCategories.PC_PARTS);

    private final PartCatalog partCatalog;
    private final CompatibilityChecker compatibilityChecker;
    private final SavedPcBuildRepository savedPcBuildRepository;
    private final UserRepository userRepository;
    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;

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

    @Transactional(readOnly = true)
    public List<SavedPcBuildResponse> listSavedBuilds(UUID userId) {
        List<SavedPcBuild> builds = savedPcBuildRepository.findByUserIdOrderByUpdatedAtDesc(userId);
        return toResponses(builds);
    }

    @Transactional
    public SavedPcBuildResponse createSavedBuild(UUID userId, SavePcBuildRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_FOUND));
        if (savedPcBuildRepository.countByUserId(userId) >= SavedPcBuild.MAX_PER_USER) {
            throw new IllegalArgumentException(
                    "Bạn chỉ có thể lưu tối đa " + SavedPcBuild.MAX_PER_USER + " cấu hình PC. Hãy xóa bớt cấu hình cũ.");
        }

        Map<String, String> cleanSlots = sanitizeSlots(request.slots());
        SavedPcBuild entity = SavedPcBuild.builder()
                .user(user)
                .name(sanitizeName(request.name()))
                .budget(sanitizeBudget(request.budget()))
                .slots(cleanSlots)
                .build();

        SavedPcBuild saved = savedPcBuildRepository.save(entity);
        return toResponses(List.of(saved)).getFirst();
    }

    @Transactional
    public SavedPcBuildResponse updateSavedBuild(UUID userId, UUID buildId, SavePcBuildRequest request) {
        SavedPcBuild entity = savedPcBuildRepository.findByIdAndUserId(buildId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cấu hình PC đã lưu"));

        entity.setName(sanitizeName(request.name()));
        entity.setBudget(sanitizeBudget(request.budget()));
        entity.setSlots(sanitizeSlots(request.slots()));

        SavedPcBuild saved = savedPcBuildRepository.save(entity);
        return toResponses(List.of(saved)).getFirst();
    }

    @Transactional
    public void deleteSavedBuild(UUID userId, UUID buildId) {
        SavedPcBuild entity = savedPcBuildRepository.findByIdAndUserId(buildId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy cấu hình PC đã lưu"));
        savedPcBuildRepository.delete(entity);
    }

    private List<SavedPcBuildResponse> toResponses(List<SavedPcBuild> builds) {
        if (builds.isEmpty()) return List.of();

        Set<UUID> allListingIds = new HashSet<>();
        for (SavedPcBuild build : builds) {
            if (build.getSlots() == null) continue;
            for (String rawId : build.getSlots().values()) {
                UUID parsed = parseUuid(rawId);
                if (parsed != null) allListingIds.add(parsed);
            }
        }

        Map<UUID, Listing> listingMap = allListingIds.isEmpty()
                ? Map.of()
                : listingRepository.findAllById(allListingIds).stream()
                        .collect(Collectors.toMap(Listing::getId, Function.identity()));

        Set<UUID> shopOwnerIds = listingMap.values().stream()
                .filter(l -> l.getListingScope() == ListingScope.SHOP && l.getSeller() != null)
                .map(l -> l.getSeller().getId())
                .collect(Collectors.toSet());
        Map<UUID, Shop> shopMap = shopOwnerIds.isEmpty()
                ? Map.of()
                : shopRepository.findAllById(shopOwnerIds).stream()
                        .collect(Collectors.toMap(Shop::getId, Function.identity()));

        List<SavedPcBuildResponse> responses = new ArrayList<>(builds.size());
        for (SavedPcBuild build : builds) {
            Map<String, SavedPcBuildResponse.SavedPartItem> parts = new LinkedHashMap<>();
            BigDecimal totalPrice = BigDecimal.ZERO;
            int unavailableCount = 0;

            Map<String, String> rawSlots = build.getSlots() != null ? build.getSlots() : Map.of();
            for (String slot : PartCategories.PC_PARTS) {
                String rawId = rawSlots.get(slot);
                if (rawId == null || rawId.isBlank()) continue;
                UUID listingId = parseUuid(rawId);
                Listing listing = listingId != null ? listingMap.get(listingId) : null;
                if (listing == null) {
                    unavailableCount++;
                    parts.put(slot, new SavedPcBuildResponse.SavedPartItem(
                            rawId,
                            "Tin đăng không còn tồn tại",
                            BigDecimal.ZERO,
                            null,
                            PartCategories.label(slot),
                            slot,
                            null,
                            null,
                            null,
                            null,
                            Map.of(),
                            "DELETED",
                            false
                    ));
                    continue;
                }

                boolean available = listing.getStatus() == ListingStatus.ACTIVE
                        && !listing.isAdminRestricted()
                        && (listing.getQuantity() == null || listing.getQuantity() > 0);
                if (!available) unavailableCount++;

                BigDecimal price = listing.getPrice() != null ? listing.getPrice() : BigDecimal.ZERO;
                totalPrice = totalPrice.add(price);

                String sellerName = listing.getSeller() != null ? listing.getSeller().getFullName() : null;
                if (listing.getListingScope() == ListingScope.SHOP && listing.getSeller() != null) {
                    Shop shop = shopMap.get(listing.getSeller().getId());
                    if (shop != null && shop.getShopName() != null) {
                        sellerName = shop.getShopName();
                    }
                }

                parts.put(slot, new SavedPcBuildResponse.SavedPartItem(
                        listing.getId().toString(),
                        listing.getTitle() != null ? listing.getTitle() : "Tin đăng chưa đặt tiêu đề",
                        price,
                        listing.primaryImageUrl(),
                        listing.getCategory() != null ? listing.getCategory().getName() : PartCategories.label(slot),
                        slot,
                        listing.getItemCondition() != null ? listing.getItemCondition().name() : null,
                        listing.getCity(),
                        listing.getListingScope() != null ? listing.getListingScope().name() : null,
                        sellerName,
                        listing.getSpecifications() != null ? listing.getSpecifications() : Map.of(),
                        listing.getStatus().name(),
                        available
                ));
            }

            responses.add(new SavedPcBuildResponse(
                    build.getId(),
                    build.getName(),
                    build.getBudget(),
                    totalPrice,
                    unavailableCount,
                    parts,
                    build.getCreatedAt(),
                    build.getUpdatedAt()
            ));
        }
        return responses;
    }

    private String sanitizeName(String name) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Tên cấu hình không được để trống");
        }
        String trimmed = name.trim();
        return trimmed.length() > 100 ? trimmed.substring(0, 100) : trimmed;
    }

    private BigDecimal sanitizeBudget(BigDecimal budget) {
        if (budget == null || budget.compareTo(BigDecimal.ZERO) <= 0) return null;
        return budget;
    }

    private Map<String, String> sanitizeSlots(Map<String, String> slots) {
        if (slots == null || slots.isEmpty()) {
            throw new IllegalArgumentException("Cấu hình cần chọn ít nhất 1 linh kiện");
        }
        Map<String, String> cleaned = new LinkedHashMap<>();
        for (Map.Entry<String, String> entry : slots.entrySet()) {
            if (entry.getKey() == null || entry.getValue() == null) continue;
            String key = entry.getKey().trim().toLowerCase(Locale.ROOT);
            if (!VALID_SLOTS.contains(key)) continue;
            UUID parsed = parseUuid(entry.getValue().trim());
            if (parsed != null) {
                cleaned.put(key, parsed.toString());
            }
        }
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("Cấu hình cần chọn ít nhất 1 linh kiện hợp lệ");
        }
        return cleaned;
    }

    private UUID parseUuid(String value) {
        if (value == null || value.isBlank()) return null;
        try {
            return UUID.fromString(value.trim());
        } catch (IllegalArgumentException ex) {
            return null;
        }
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
