package com.pcmarket.ai.assistant.infra;

import com.pcmarket.ai.assistant.engine.PlatformSelector;
import com.pcmarket.ai.assistant.engine.PartCategories;
import com.pcmarket.ai.assistant.dto.BuildCard;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildSelection;
import com.pcmarket.ai.assistant.model.CategorySelection;
import com.pcmarket.ai.assistant.model.CheckStatus;
import com.pcmarket.ai.assistant.model.PreparedBuild;
import com.pcmarket.listing.entity.Listing;
import com.pcmarket.listing.entity.ListingScope;
import com.pcmarket.listing.mapper.ListingMapper;
import com.pcmarket.listing.repository.ListingRepository;
import com.pcmarket.shop.entity.Shop;
import com.pcmarket.shop.repository.ShopRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

import static com.pcmarket.ai.assistant.engine.PartCategories.label;

@Component
@RequiredArgsConstructor
public class BuildCardAssembler {

    private final ListingRepository listingRepository;
    private final ShopRepository shopRepository;
    private final ListingMapper listingMapper;

    @Transactional(readOnly = true)
    public BuildCard assemble(PreparedBuild prepared, BuildSelection selection, Map<String, String> reasons,
                              BigDecimal budget) {
        List<UUID> ids = selection.parts().stream().map(BuildPart::listingId).toList();
        Map<UUID, Listing> listings = listingRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Listing::getId, Function.identity()));
        Set<UUID> shopOwners = listings.values().stream()
                .filter(listing -> listing.getListingScope() == ListingScope.SHOP)
                .map(listing -> listing.getSeller().getId()).collect(Collectors.toSet());
        Map<UUID, Shop> shops = shopRepository.findAllById(shopOwners).stream()
                .collect(Collectors.toMap(Shop::getId, Function.identity()));

        List<BuildCard.Item> items = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        List<CategorySelection> ordered = selection.categories().stream()
                .sorted(Comparator.comparingInt(category -> PartCategories.order(category.category()))).toList();
        for (CategorySelection category : ordered) {
            Listing listing = category.part() == null ? null : listings.get(category.part().listingId());
            if (listing == null) {
                warnings.add(label(category.category()) + ": chưa có món phù hợp"
                        + (category.note() == null ? "" : ": " + category.note()));
                continue;
            }
            items.add(new BuildCard.Item(category.category(), label(category.category()),
                    reasons.get(category.category()),
                    listingMapper.toSummary(listing, shops.get(listing.getSeller().getId()), false)));
        }
        selection.report().checks().stream()
                .filter(check -> check.status() != CheckStatus.PASS)
                .forEach(check -> warnings.add(check.message()));

        String platform = prepared.platform() == null ? null : PlatformSelector.label(prepared.platform().platform());
        return new BuildCard(platform, budget, selection.report().total(), items, warnings);
    }

    // Gợi ý một món thì không cộng tổng tiền, vì người mua chỉ chọn một.
    @Transactional(readOnly = true)
    public BuildCard assembleChoices(List<BuildPart> parts, Map<UUID, String> reasons, BigDecimal budget,
                                     List<String> warnings) {
        Map<UUID, Listing> listings = listingRepository.findAllById(parts.stream().map(BuildPart::listingId).toList())
                .stream().collect(Collectors.toMap(Listing::getId, Function.identity()));
        Set<UUID> shopOwners = listings.values().stream()
                .filter(listing -> listing.getListingScope() == ListingScope.SHOP)
                .map(listing -> listing.getSeller().getId()).collect(Collectors.toSet());
        Map<UUID, Shop> shops = shopRepository.findAllById(shopOwners).stream()
                .collect(Collectors.toMap(Shop::getId, Function.identity()));
        List<BuildCard.Item> items = parts.stream().map(part -> listings.get(part.listingId())).filter(Objects::nonNull)
                .map(listing -> new BuildCard.Item(listing.getCategory().getSlug(), listing.getCategory().getName(),
                        reasons.get(listing.getId()),
                        listingMapper.toSummary(listing, shops.get(listing.getSeller().getId()), false)))
                .toList();
        return new BuildCard(null, budget, null, items, warnings);
    }
}
