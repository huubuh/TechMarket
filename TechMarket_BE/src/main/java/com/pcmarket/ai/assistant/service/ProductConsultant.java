package com.pcmarket.ai.assistant.service;

import com.pcmarket.ai.assistant.document.AiConversation;
import com.pcmarket.ai.assistant.document.AiConversation.Elicitation;
import com.pcmarket.ai.assistant.dto.AiChatResponse;
import com.pcmarket.ai.assistant.dto.BuildCard;
import com.pcmarket.ai.assistant.engine.FollowUps;
import com.pcmarket.ai.assistant.engine.PartCatalog;
import com.pcmarket.ai.assistant.engine.PreferenceElicitor;
import com.pcmarket.ai.assistant.engine.PreferenceElicitor.Question;
import com.pcmarket.ai.assistant.engine.SpecValues;
import com.pcmarket.ai.assistant.engine.VndFormat;
import com.pcmarket.ai.assistant.infra.BuildCardAssembler;
import com.pcmarket.ai.assistant.infra.ConversationMemory;
import com.pcmarket.ai.assistant.llm.AiBuildSelector;
import com.pcmarket.ai.assistant.llm.ProductAdvisor;
import com.pcmarket.ai.assistant.llm.RequestExtractor;
import com.pcmarket.ai.assistant.model.BuildMemory;
import com.pcmarket.ai.assistant.model.BuildMode;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildPreferences;
import com.pcmarket.ai.assistant.model.BuildPurpose;
import com.pcmarket.ai.assistant.model.BuildRequest;
import com.pcmarket.ai.assistant.model.CategoryProfile;
import com.pcmarket.ai.assistant.model.PartSwap;
import com.pcmarket.ai.assistant.model.ShopCategory;
import com.pcmarket.listing.entity.ItemCondition;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Predicate;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static com.pcmarket.ai.assistant.engine.FollowUps.normalize;
import static com.pcmarket.ai.assistant.engine.PartCategories.CPU;
import static com.pcmarket.ai.assistant.engine.PartCategories.MAINBOARD;

// Tư vấn một món: hỏi đủ nhu cầu rồi mới gợi ý.
@Slf4j
@Component
@RequiredArgsConstructor
public class ProductConsultant {

    static final String SUGGEST_NOW = "Gợi ý luôn";
    static final String FIT_COMPUTER = "Máy này có hợp với mình không?";
    static final String FIT_ITEM = "Món này có hợp với mình không?";
    static final String PRICE_CHECK = "Giá này có hợp lý không?";
    static final String SIMILAR = "Xem lựa chọn khác cùng tầm giá";
    static final String CHEAPER = "Xem lựa chọn rẻ hơn";
    static final String OTHERS = "Xem lựa chọn khác";
    static final String BETTER = "Xem lựa chọn tốt hơn";
    private static final String PURPOSE = "PURPOSE";
    private static final Map<String, BuildPurpose> PURPOSES = new LinkedHashMap<>();
    // Nút xem thêm chỉ hiện khi bấm vào còn món để đưa.
    private static final Map<String, PartSwap.Direction> MORE = new LinkedHashMap<>();
    // Số câu gợi ý của AI được hiện.
    private static final int CARD_QUESTIONS = 2;
    private static final int REVIEW_QUESTIONS = 1;
    private static final int POOL_SIZE = 60;
    private static final int ADVISOR_CANDIDATES = 10;
    private static final int CHOICES = 3;
    private static final BigDecimal SIMILAR_RANGE = new BigDecimal("0.2");
    private static final BigDecimal PARENT_PRICE_RANGE = new BigDecimal("0.5");
    private static final BigDecimal HUNDRED = BigDecimal.valueOf(100);
    private static final Pattern COMPARE = Pattern.compile(
            "so sánh|khác nhau|khác gì|nên chọn|nên lấy|hơn kém|(cái|con|món|mẫu) nào (hơn|tốt hơn|ngon hơn|đáng mua hơn)");
    // Nhận câu so sánh kiểu "mấy cái trên".
    private static final Pattern ALL_SHOWN = Pattern.compile("ở trên|bên trên|vừa rồi|vừa gợi ý|các lựa chọn|"
            + "(mấy|các|những|hai|ba|2|3) (món|con|cái|mẫu|lựa chọn)|cả (hai|ba|2|3)");
    // "dưới 8 triệu" khác "tối đa 8 triệu": không lấy món đúng 8 triệu.
    private static final Pattern BELOW = Pattern.compile(
            "dưới\\s+(\\d|một|hai|ba|bốn|năm|sáu|bảy|tám|chín|mười)");
    private static final Pattern LEAD_WORDS = Pattern.compile(
            "^(mình |em |tôi )?(muốn |cần |đang cần |đang tìm )?(tư vấn |mua |tìm |chọn |xem )?(giúp mình |cho mình |giúp )?");
    // Lệch dưới ngần này phần trăm thì coi như ngang giá giữa.
    private static final int SAME_PRICE_PERCENT = 5;
    // Số tiền như "2tr", "500k", "1tr5" không phải tên model.
    private static final Pattern PRICE_WORD = Pattern.compile("\\d+([.,]\\d+)?(k|tr|trieu|triệu|m|đ|d|vnd|cu|củ)\\d*");

    static {
        PURPOSES.put("Học tập", BuildPurpose.STUDY);
        PURPOSES.put("Văn phòng", BuildPurpose.OFFICE);
        PURPOSES.put("Chơi game", BuildPurpose.GAMING_ESPORTS);
        PURPOSES.put("Đồ họa, dựng video", BuildPurpose.VIDEO_EDIT);
        PURPOSES.put("Lập trình", BuildPurpose.PROGRAMMING);
        MORE.put(CHEAPER, PartSwap.Direction.CHEAPER);
        MORE.put(OTHERS, PartSwap.Direction.OTHER);
        MORE.put(BETTER, PartSwap.Direction.UPGRADE);
    }

    private final PartCatalog catalog;
    private final ProductAdvisor advisor;
    private final BuildCardAssembler cardAssembler;
    private final ConversationMemory memory;

    // Người dùng bấm nút thì xử lý luôn, không cần AI đọc câu.
    public Optional<AiChatResponse> quickAnswer(String message, BuildPart viewed, AiConversation conversation,
                                                UUID userId) {
        String said = normalize(message);
        if (viewed != null) {
            if (said.equals(normalize(FIT_COMPUTER)) || said.equals(normalize(FIT_ITEM))) {
                return Optional.of(startEvaluation(viewed, List.of(), message, conversation, userId));
            }
            if (said.equals(normalize(PRICE_CHECK))) {
                return Optional.of(priceCheck(viewed, conversation.getId(), userId));
            }
        }
        // Bấm "cùng tầm giá" thì so với món vừa nhận xét, kể cả khi đã sang trang khác.
        if (said.equals(normalize(SIMILAR))) {
            BuildPart anchor = evaluated(conversation).orElse(viewed);
            if (anchor != null) {
                return Optional.of(similar(anchor, conversation, userId));
            }
        }
        Optional<PartSwap.Direction> direction = MORE.entrySet().stream()
                .filter(entry -> normalize(entry.getKey()).equals(said)).map(Map.Entry::getValue).findFirst();
        if (direction.isPresent()) {
            BuildMemory remembered = memory.recall(conversation);
            List<BuildPart> shown = remembered.parts();
            BuildRequest previous = remembered.request();
            if (previous != null && previous.mode() == BuildMode.PRODUCT && previous.budget() != null
                    && !shown.isEmpty()) {
                return Optional.of(moreChoices(direction.get(), previous, shown, conversation, userId));
            }
        }
        if (COMPARE.matcher(said).find()) {
            Optional<AiChatResponse> compared = compare(message, said, conversation, userId);
            if (compared.isPresent()) {
                return compared;
            }
        }
        Elicitation state = conversation.getElicitation();
        BuildRequest request = conversation.getRequest();
        boolean waiting = state != null && state.getSlot() != null && request != null
                && request.mode() == BuildMode.PRODUCT;
        AiConversation.Option chosen = !waiting ? null : state.getOptions().stream()
                .filter(option -> normalize(option.getLabel()).equals(said)).findFirst().orElse(null);
        if (!waiting || (chosen == null && !said.equals(normalize(SUGGEST_NOW)))) {
            // Câu chỉ là tên một danh mục trên sàn thì hiểu luôn là tư vấn món đó, không cần AI đọc.
            return namedCategory(said).map(category -> advise(message,
                    product(category, List.of(), null, BuildPreferences.none()), BuildMemory.empty(), conversation,
                    userId, viewed));
        }
        if (chosen == null) {
            state.setSkip(true);
        } else {
            request = apply(state, request, chosen);
        }
        state.setSlot(null);
        state.setOptions(new ArrayList<>());
        memory.rememberRequest(conversation, request);
        if (state.isEvaluating()) {
            BuildPart current = viewed != null && viewed.listingId().toString().equals(state.getViewedId()) ? viewed
                    : catalog.findVisible(List.of(UUID.fromString(state.getViewedId()))).stream().findFirst().orElse(null);
            return Optional.of(current == null
                    ? text("Tin bạn hỏi không còn bán nữa. Bạn cho mình biết nhu cầu để chọn món khác nhé.", conversation)
                    : evaluate(current, request, conversation, userId));
        }
        return Optional.of(proceed(request, state, conversation, userId));
    }

    public AiChatResponse advise(String message, BuildRequest request, BuildMemory remembered,
                                 AiConversation conversation, UUID userId, BuildPart viewed) {
        String category = request.include().getFirst();
        List<BuildPart> shown = remembered.request() != null && remembered.request().mode() == BuildMode.PRODUCT
                ? remembered.parts() : List.of();
        if (!request.swaps().isEmpty() && !shown.isEmpty() && remembered.request().budget() != null) {
            return moreChoices(request.swaps().getFirst().direction(), request, shown, conversation, userId);
        }
        // Đang xem món cùng loại mà chưa nói ngân sách thì đánh giá món đó trước, chưa đưa danh sách.
        if (viewed != null && request.budget() == null && inTree(category, viewed.category())) {
            return startEvaluation(viewed, request.purposes(), message, conversation, userId);
        }
        Elicitation state = conversation.getElicitation();
        BuildRequest previous = conversation.getRequest();
        if (state == null || state.isEvaluating() || !inTree(state.getCategory(), category)) {
            state = new Elicitation();
            state.setCategory(category);
            state.setRequest(message);
            conversation.setElicitation(state);
        } else if (previous != null && !Objects.equals(previous.budget(), request.budget())) {
            // Người dùng tự gõ ngân sách mới thì bỏ khoảng giá đã chọn trước đó.
            state.setMinPrice(null);
        }
        // Chỉ coi là người dùng nói ngân sách khi số tiền khác lần trước.
        if (request.budget() != null && (previous == null || !Objects.equals(previous.budget(), request.budget()))) {
            state.setBudgetGiven(true);
            state.setBelowOnly(BELOW.matcher(message.toLowerCase(Locale.ROOT)).find());
        }
        state.setSlot(null);
        List<String> models = modelWords(message, viewed);
        if (!models.isEmpty()) {
            state.setModels(models);
        }
        if (state.getSocket() == null) {
            state.setSocket(pairedSocket(category, viewed));
        }
        memory.rememberRequest(conversation, request);
        return proceed(request, state, conversation, userId);
    }

    private BuildRequest apply(Elicitation state, BuildRequest request, AiConversation.Option chosen) {
        String value = chosen.getValue();
        switch (state.getSlot()) {
            case "BRANCH" -> {
                return with(request, request.purposes(), request.budget(), value);
            }
            case "BUDGET" -> {
                BigDecimal[] range = PreferenceElicitor.parseRange(value);
                state.setMinPrice(range[0]);
                state.setBudgetGiven(true);
                state.setBelowOnly(false);
                return with(request, request.purposes(), range[1], request.include().getFirst());
            }
            case "PREFERENCE" -> {
                state.setPreferenceAsked(true);
                state.setPreferenceValue(PreferenceElicitor.ANY.equals(value) ? null : value);
                return request;
            }
            case PURPOSE -> {
                return with(request, List.of(BuildPurpose.valueOf(value)), request.budget(), request.include().getFirst());
            }
            default -> {
                return request;
            }
        }
    }

    // Hỏi tiếp nếu còn câu giúp lọc hàng, đủ rồi thì gợi ý.
    private AiChatResponse proceed(BuildRequest request, Elicitation state, AiConversation conversation, UUID userId) {
        String category = request.include().getFirst();
        CategoryProfile profile = profile(category);
        List<BuildPart> pool = pool(profile, request.preferences().itemConditions(), userId);
        if (pool.isEmpty()) {
            conversation.setElicitation(null);
            memory.rememberBuild(conversation, null);
            return new AiChatResponse("Hiện chưa có tin " + shortName(profile.name()) + " nào đang bán.",
                    conversation.getId(), null, FollowUps.TOPICS);
        }
        List<String> unmatched = new ArrayList<>();
        pool = narrow(pool, state, unmatched);
        Optional<Question> question = PreferenceElicitor.next(profile, pool, new PreferenceElicitor.Known(
                state.getMinPrice(), request.budget(), state.isPreferenceAsked(), state.getAsked(), state.isSkip()));
        if (question.isPresent()) {
            Question asked = question.get();
            state.setSlot(asked.slot().name());
            state.setOptions(asked.options().stream()
                    .map(option -> new AiConversation.Option(option.label(), option.value()))
                    .collect(Collectors.toCollection(ArrayList::new)));
            state.setAsked(state.getAsked() + 1);
            if (asked.slot() == PreferenceElicitor.Slot.PREFERENCE) {
                state.setPreferenceKey(asked.fieldKey());
                state.setPreferenceLabel(asked.fieldLabel());
            }
            memory.rememberBuild(conversation, null);
            List<String> replies = new ArrayList<>(asked.options().stream().map(PreferenceElicitor.Option::label).toList());
            replies.add(SUGGEST_NOW);
            return new AiChatResponse(asked.text(), conversation.getId(), null, replies);
        }
        return recommend(request, state, profile, pool, unmatched, conversation);
    }

    private AiChatResponse recommend(BuildRequest request, Elicitation state, CategoryProfile profile,
                                     List<BuildPart> pool, List<String> unmatched, AiConversation conversation) {
        BigDecimal max = request.budget();
        BigDecimal min = state.getMinPrice();
        List<BuildPart> inRange = pool.stream().filter(part -> fits(part.price(), min, max, state)).toList();
        List<String> warnings = new ArrayList<>();
        boolean noneInRange = inRange.isEmpty();
        if (noneInRange) {
            inRange = pool.stream().sorted(Comparator.comparing(BuildPart::price)).limit(ADVISOR_CANDIDATES).toList();
            warnings.add("Chưa có tin trong tầm giá, đây là các món rẻ nhất đang bán");
        }
        String key = state.getPreferenceKey();
        String wanted = state.getPreferenceValue();
        Predicate<BuildPart> matches = part -> wanted == null
                || PreferenceElicitor.value(part, key).map(wanted::equals).orElse(false);
        Set<String> branch = treeSlugs(profile.slug());
        BigDecimal target = max == null ? median(inRange.stream().map(BuildPart::price).toList()) : min == null ? max
                : min.add(max).divide(BigDecimal.valueOf(2), 0, RoundingMode.HALF_UP);
        List<BuildPart> candidates = new ArrayList<>(inRange.stream()
                .sorted(Comparator.comparing((BuildPart part) -> !matches.test(part))
                        .thenComparing(part -> !branch.contains(part.category()))
                        .thenComparing(part -> part.price().subtract(target).abs()))
                .limit(ADVISOR_CANDIDATES).toList());
        Map<UUID, String> notes = new HashMap<>();
        // Trong khoảng giá có ít món thì thêm món giá gần nhất bên ngoài để vẫn có lựa chọn so sánh.
        Set<UUID> nearby = new HashSet<>();
        if (warnings.isEmpty() && candidates.size() < CHOICES) {
            Set<UUID> taken = candidates.stream().map(BuildPart::listingId).collect(Collectors.toSet());
            pool.stream().filter(part -> !taken.contains(part.listingId()))
                    .sorted(Comparator.comparing(part -> outside(part.price(), min, max)))
                    .limit(CHOICES - candidates.size()).forEach(part -> {
                        nearby.add(part.listingId());
                        notes.put(part.listingId(), "ngoài khoảng giá người mua chọn");
                        candidates.add(part);
                    });
        }
        if (wanted != null) {
            candidates.stream().filter(matches.negate()).forEach(part -> notes.put(part.listingId(),
                    "không đúng ưu tiên " + state.getPreferenceLabel() + " là " + wanted + ", tin ghi "
                            + PreferenceElicitor.value(part, key).orElse("không rõ")));
        }
        ProductAdvisor.Advice advice = advisor.choose(needs(request, state, profile), profile.path(), candidates, notes)
                .orElseGet(() -> {
                    log.info("AI chưa chọn được món phù hợp, dùng các món xếp đầu");
                    return topPicks(candidates);
                });
        // AI chọn ít hơn số món có thì thêm các món xếp đầu còn lại cho đủ để so sánh.
        List<BuildPart> chosen = new ArrayList<>(advice.parts());
        Map<UUID, String> reasons = new HashMap<>(advice.reasons());
        for (BuildPart part : candidates) {
            if (chosen.size() >= Math.min(CHOICES, candidates.size())) {
                break;
            }
            if (!chosen.contains(part)) {
                chosen.add(part);
                if (nearby.contains(part.listingId())) {
                    reasons.put(part.listingId(), "Thêm để so sánh: giá " + VndFormat.format(part.price())
                            + " nằm ngoài khoảng giá bạn chọn.");
                }
            }
        }
        long added = chosen.stream().filter(part -> nearby.contains(part.listingId())).count();
        if (added > 0) {
            warnings.add("Trong khoảng giá bạn chọn có " + (chosen.size() - added) + " món, mình thêm " + added
                    + " món giá gần nhất để so sánh");
        }
        // Nhớ mức giá để lần sau bấm "rẻ hơn" biết so với bao nhiêu.
        BigDecimal budget = max != null ? max : pool.stream().map(BuildPart::price).max(BigDecimal::compareTo).orElseThrow();
        memory.rememberRequest(conversation, with(request, request.purposes(), budget, request.include().getFirst()));
        unmatched.forEach(word -> warnings.addFirst("Chưa có tin nào ghi " + word + ", đây là các lựa chọn gần nhất"));
        BuildCard card = cardAssembler.assembleChoices(chosen, reasons, budget, warnings);
        memory.rememberBuild(conversation, card);
        state.setSlot(null);
        Set<UUID> shown = startShown(conversation, chosen);
        // Không có món nào trong tầm giá thì nói thẳng, không để AI mời chọn như món vừa ngân sách.
        String reply = noneInRange ? "Chưa có " + shortName(profile.name()).toLowerCase(Locale.ROOT)
                + " nào trong tầm giá bạn chọn. Đây là các món rẻ nhất đang bán, từ "
                + VndFormat.format(chosen.stream().map(BuildPart::price).min(BigDecimal::compareTo).orElseThrow()) + "."
                : advice.summary() != null ? advice.summary()
                : "Đây là các lựa chọn " + shortName(profile.name()) + " hợp nhu cầu của bạn đang bán trên sàn.";
        return new AiChatResponse(reply, conversation.getId(), card, FollowUps.merge(
                aboutCard(advice.followUps(), candidates, chosen, profile), CARD_QUESTIONS,
                actions(pool, chosen, shown, budget, state)));
    }

    // Bỏ câu gợi ý nhắc tới món không có trong danh sách đang hiện.
    private static List<String> aboutCard(List<String> followUps, List<BuildPart> candidates, List<BuildPart> card,
                                          CategoryProfile profile) {
        Set<String> inCard = card.stream().flatMap(part -> ComparisonTable.keys(part, profile).stream())
                .collect(Collectors.toSet());
        Set<UUID> cardIds = card.stream().map(BuildPart::listingId).collect(Collectors.toSet());
        Set<String> others = candidates.stream().filter(part -> !cardIds.contains(part.listingId()))
                .flatMap(part -> ComparisonTable.keys(part, profile).stream()).filter(key -> !inCard.contains(key))
                .collect(Collectors.toSet());
        return followUps.stream().filter(Objects::nonNull)
                .filter(chip -> ComparisonTable.words(chip).stream().noneMatch(others::contains)).toList();
    }

    private AiChatResponse moreChoices(PartSwap.Direction direction, BuildRequest request, List<BuildPart> shown,
                                       AiConversation conversation, UUID userId) {
        String category = request.include().getFirst();
        CategoryProfile profile = profile(category);
        BigDecimal budget = request.budget() != null ? request.budget() : conversation.getRequest().budget();
        Elicitation limits = conversation.getElicitation();
        List<BuildPart> pool = narrow(pool(profile, request.preferences().itemConditions(), userId), limits,
                new ArrayList<>());
        Set<UUID> skip = shownSoFar(conversation, shown);
        List<BuildPart> candidates = more(direction, pool, shown, skip, budget, limits);
        if (candidates.isEmpty()) {
            return new AiChatResponse("Mình chưa tìm thêm được lựa chọn phù hợp, các gợi ý trước vẫn là sát nhất.",
                    conversation.getId(), null, actions(pool, shown, skip, budget, limits));
        }
        String wish = switch (direction) {
            case CHEAPER -> "rẻ hơn";
            case UPGRADE -> "tốt hơn";
            case OTHER -> "khác";
        };
        String needs = "Người mua muốn xem lựa chọn " + wish + " so với các món đã gợi ý: "
                + shown.stream().map(RequestExtractor::describe).collect(Collectors.joining("; "))
                + (conversation.getElicitation() == null ? ""
                : ". " + needs(request, conversation.getElicitation(), profile));
        ProductAdvisor.Advice advice = advisor.choose(needs, profile.path(), candidates, Map.of())
                .orElseGet(() -> topPicks(candidates));
        BuildCard card = cardAssembler.assembleChoices(advice.parts(), advice.reasons(), budget, List.of());
        memory.rememberBuild(conversation, card);
        String reply = advice.summary() != null ? advice.summary()
                : "Đây là các lựa chọn " + shortName(profile.name()) + " " + wish + " đang bán trên sàn.";
        advice.parts().forEach(part -> skip.add(part.listingId()));
        conversation.setShownListingIds(skip.stream().map(UUID::toString).toList());
        return new AiChatResponse(reply, conversation.getId(), card, FollowUps.merge(
                aboutCard(advice.followUps(), candidates, advice.parts(), profile), CARD_QUESTIONS,
                actions(pool, advice.parts(), skip, budget, limits)));
    }

    // So sánh các món trong thẻ gợi ý gần nhất: code dựng bảng từ tin đăng, AI chỉ viết lời khuyên.
    private Optional<AiChatResponse> compare(String message, String said, AiConversation conversation, UUID userId) {
        BuildMemory remembered = memory.recall(conversation);
        BuildRequest request = remembered.request();
        List<BuildPart> shown = remembered.parts();
        if (request == null || request.mode() != BuildMode.PRODUCT || shown.isEmpty()) {
            return Optional.empty();
        }
        CategoryProfile profile = profile(request.include().getFirst());
        List<BuildPart> named = shown.stream().filter(part -> ComparisonTable.mentions(said, part, profile)).toList();
        // Món nhắc tới có thể nằm ở thẻ trước, như "so sánh với Akko TAC87" sau khi xem thêm.
        Set<UUID> inCard = shown.stream().map(BuildPart::listingId).collect(Collectors.toSet());
        List<UUID> earlierIds = conversation.getShownListingIds().stream().map(UUID::fromString)
                .filter(id -> !inCard.contains(id)).toList();
        List<BuildPart> earlier = named.size() >= 2 || earlierIds.isEmpty() ? List.of()
                : catalog.findVisible(earlierIds).stream().filter(part -> ComparisonTable.mentions(said, part, profile))
                        .limit(1).toList();
        List<BuildPart> compared = named.size() >= 2 ? named.stream().limit(CHOICES).toList()
                : !earlier.isEmpty() ? Stream.concat(shown.stream().limit(CHOICES - 1), earlier.stream()).toList()
                : ALL_SHOWN.matcher(said).find() ? shown : List.of();
        if (compared.size() < 2) {
            return Optional.empty();
        }
        String table = ComparisonTable.build(compared, profile);
        Elicitation state = conversation.getElicitation();
        String needs = state != null && !state.isEvaluating() ? needs(request, state, profile) : "Loại hàng: " + profile.path();
        FollowUps.Reply advice = advisor.conclude(message, needs, table).map(FollowUps::split)
                .orElse(new FollowUps.Reply("", List.of()));
        String reply = table + "\n\n" + (advice.text().isEmpty()
                ? "Bảng trên lấy từ thông số trong tin đăng. Bạn cho mình biết dùng để làm gì, mình khuyên nên chọn món nào nhé."
                : advice.text());
        List<BuildPart> pool = pool(profile, request.preferences().itemConditions(), userId);
        List<String> actions = actions(pool, shown, shownSoFar(conversation, shown), request.budget(), state);
        return Optional.of(new AiChatResponse(reply, conversation.getId(), null,
                FollowUps.merge(advice.followUps(), CARD_QUESTIONS, actions)));
    }

    private Optional<BuildPart> evaluated(AiConversation conversation) {
        Elicitation state = conversation.getElicitation();
        if (state == null || !state.isEvaluating() || state.getViewedId() == null) {
            return Optional.empty();
        }
        return catalog.findVisible(List.of(UUID.fromString(state.getViewedId()))).stream().findFirst();
    }

    private static boolean fits(BigDecimal price, BigDecimal min, BigDecimal max, Elicitation limits) {
        boolean belowOnly = limits != null && limits.isBelowOnly();
        return PreferenceElicitor.inRange(price, min, max) && !(belowOnly && max != null && price.compareTo(max) == 0);
    }

    // Rẻ hơn thì dưới món rẻ nhất đang hiện, tốt hơn thì trên món đắt nhất; bỏ các món đã gợi ý.
    private static List<BuildPart> more(PartSwap.Direction direction, List<BuildPart> pool, List<BuildPart> shown,
                                        Set<UUID> skip, BigDecimal budget, Elicitation limits) {
        BigDecimal max = direction == PartSwap.Direction.CHEAPER
                ? shown.stream().map(BuildPart::price).min(BigDecimal::compareTo).orElseThrow().subtract(BigDecimal.ONE)
                        .min(budget)
                : budget;
        BigDecimal chosenMin = limits == null ? null : limits.getMinPrice();
        BigDecimal floor = switch (direction) {
            case CHEAPER -> null;
            case OTHER -> chosenMin;
            case UPGRADE -> Stream.concat(shown.stream().map(BuildPart::price), Stream.ofNullable(chosenMin))
                    .max(BigDecimal::compareTo).orElseThrow();
        };
        return pool.stream().filter(part -> !skip.contains(part.listingId()))
                .filter(part -> fits(part.price(), floor, max, limits))
                .sorted(Comparator.comparing((BuildPart part) -> part.price().subtract(max).abs()))
                .limit(ADVISOR_CANDIDATES).toList();
    }

    // Dùng chung cách lọc với lúc bấm nên chip nào hiện ra cũng còn món để đưa.
    private static List<String> actions(List<BuildPart> pool, List<BuildPart> shown, Set<UUID> skip,
                                        BigDecimal budget, Elicitation limits) {
        if (shown.isEmpty() || budget == null) {
            return List.of();
        }
        return MORE.entrySet().stream().filter(entry -> !more(entry.getValue(), pool, shown, skip, budget, limits).isEmpty())
                .map(Map.Entry::getKey).toList();
    }

    private static Set<UUID> shownSoFar(AiConversation conversation, List<BuildPart> card) {
        Set<UUID> shown = conversation.getShownListingIds().stream().map(UUID::fromString)
                .collect(Collectors.toCollection(HashSet::new));
        card.forEach(part -> shown.add(part.listingId()));
        return shown;
    }

    // Lần tư vấn mới bắt đầu đếm lại các món đã gợi ý.
    private static Set<UUID> startShown(AiConversation conversation, List<BuildPart> parts) {
        Set<UUID> shown = parts.stream().map(BuildPart::listingId).collect(Collectors.toCollection(HashSet::new));
        conversation.setShownListingIds(shown.stream().map(UUID::toString).toList());
        return shown;
    }

    private AiChatResponse startEvaluation(BuildPart viewed, List<BuildPurpose> purposes, String message,
                                           AiConversation conversation, UUID userId) {
        Elicitation state = new Elicitation();
        state.setEvaluating(true);
        state.setViewedId(viewed.listingId().toString());
        state.setCategory(viewed.category());
        state.setRequest(message);
        conversation.setElicitation(state);
        BuildRequest request = product(viewed.category(), purposes, null, BuildPreferences.none());
        memory.rememberRequest(conversation, request);
        memory.rememberBuild(conversation, null);
        // Máy tính thì cần biết dùng làm gì mới nhận xét đúng.
        if (purposes.isEmpty() && computer(viewed.category())) {
            state.setSlot(PURPOSE);
            state.setAsked(1);
            state.setOptions(PURPOSES.entrySet().stream()
                    .map(entry -> new AiConversation.Option(entry.getKey(), entry.getValue().name()))
                    .collect(Collectors.toCollection(ArrayList::new)));
            return new AiChatResponse("Bạn đang xem **" + plain(viewed.title())
                    + "**. Bạn định dùng máy chủ yếu để làm gì?", conversation.getId(), null,
                    List.copyOf(PURPOSES.keySet()));
        }
        return evaluate(viewed, request, conversation, userId);
    }

    // Chỉ nhận xét món đang xem; danh sách so sánh để người dùng tự bấm xem.
    private AiChatResponse evaluate(BuildPart viewed, BuildRequest request, AiConversation conversation, UUID userId) {
        CategoryProfile profile = profile(viewed.category());
        String fact = priceFact(viewed);
        String needs = request.purposes().isEmpty() ? "Người mua chưa nêu nhu cầu cụ thể."
                : "Mục đích dùng: " + purposeText(request.purposes());
        Optional<ProductAdvisor.Advice> advice = advisor.evaluate(needs, profile.path(), viewed, fact);
        memory.rememberRequest(conversation, with(request, request.purposes(), ceiling(viewed), viewed.category()));
        BuildCard card = cardAssembler.assembleChoices(List.of(viewed),
                advice.map(ProductAdvisor.Advice::reasons).orElse(Map.of()), viewed.price(), List.of());
        memory.rememberBuild(conversation, card);
        startShown(conversation, List.of(viewed));
        String summary = advice.map(ProductAdvisor.Advice::summary).orElse(null);
        String reply = (summary != null ? summary
                : "Mình chưa nhận xét chi tiết được lúc này, bạn xem thông số trong thẻ bên dưới nhé.")
                + (fact == null ? "" : "\n\n" + fact);
        List<String> actions = around(viewed, userId).isEmpty() ? List.of() : List.of(SIMILAR);
        return new AiChatResponse(reply, conversation.getId(), card, FollowUps.merge(
                advice.map(ProductAdvisor.Advice::followUps).orElse(List.of()), REVIEW_QUESTIONS, actions));
    }

    private AiChatResponse priceCheck(BuildPart viewed, String conversationId, UUID userId) {
        String fact = priceFact(viewed);
        List<String> replies = new ArrayList<>(List.of(computer(viewed.category()) ? FIT_COMPUTER : FIT_ITEM));
        if (!around(viewed, userId).isEmpty()) {
            replies.add(SIMILAR);
        }
        return new AiChatResponse(fact != null ? fact
                : "Trên sàn chưa có đủ tin cùng loại để so giá món này.", conversationId, null, replies);
    }

    // Tìm món cùng loại có giá gần món đang xem; ít quá thì tìm rộng ra.
    private List<BuildPart> around(BuildPart viewed, UUID userId) {
        BigDecimal low = viewed.price().multiply(BigDecimal.ONE.subtract(SIMILAR_RANGE));
        BigDecimal high = ceiling(viewed);
        Predicate<BuildPart> usable = part -> !part.listingId().equals(viewed.listingId())
                && !Objects.equals(part.sellerId(), userId);
        List<BuildPart> around = new ArrayList<>(catalog.find(viewed.category(), high, Set.of(), false, POOL_SIZE).stream()
                .filter(usable).filter(part -> part.price().compareTo(low) >= 0).toList());
        String parent = parentSlug(profile(viewed.category()).path());
        if (around.size() < 2 && parent != null) {
            Set<UUID> found = around.stream().map(BuildPart::listingId).collect(Collectors.toSet());
            catalog.findInTree(parent, high, Set.of(), false, POOL_SIZE).stream().filter(usable)
                    .filter(part -> part.price().compareTo(low) >= 0 && !found.contains(part.listingId()))
                    .forEach(around::add);
        }
        return around;
    }

    private static BigDecimal ceiling(BuildPart viewed) {
        return viewed.price().multiply(BigDecimal.ONE.add(SIMILAR_RANGE)).setScale(0, RoundingMode.HALF_UP);
    }

    private AiChatResponse similar(BuildPart viewed, AiConversation conversation, UUID userId) {
        BigDecimal high = ceiling(viewed);
        CategoryProfile profile = profile(viewed.category());
        List<BuildPart> around = around(viewed, userId);
        if (around.isEmpty()) {
            return text("Hiện chưa có món nào cùng tầm giá với món bạn đang xem.", conversation);
        }
        List<BuildPart> candidates = around.stream()
                .sorted(Comparator.comparing((BuildPart part) -> !part.category().equals(viewed.category()))
                        .thenComparing(part -> part.price().subtract(viewed.price()).abs()))
                .limit(ADVISOR_CANDIDATES).toList();
        BuildRequest saved = conversation.getRequest();
        List<BuildPurpose> purposes = saved != null && saved.mode() == BuildMode.PRODUCT ? saved.purposes() : List.of();
        String needs = "Tìm lựa chọn cùng tầm giá để so với món người mua đang xem: " + RequestExtractor.describe(viewed)
                + (purposes.isEmpty() ? "" : ". Mục đích dùng: " + purposeText(purposes))
                + ". Lý do nêu món đó hơn hay kém món đang xem ở điểm nào.";
        ProductAdvisor.Advice advice = advisor.choose(needs, profile.path(), candidates, Map.of())
                .orElseGet(() -> topPicks(candidates));
        conversation.setElicitation(null);
        memory.rememberRequest(conversation, product(viewed.category(), purposes, high, BuildPreferences.none()));
        BuildCard card = cardAssembler.assembleChoices(advice.parts(), advice.reasons(), high, List.of());
        memory.rememberBuild(conversation, card);
        String reply = advice.summary() != null ? advice.summary()
                : "Đây là vài lựa chọn cùng tầm giá với món bạn đang xem.";
        // Món đang xem cũng tính là đã thấy để "xem lựa chọn khác" không đưa lại nó.
        Set<UUID> shown = startShown(conversation, Stream.concat(advice.parts().stream(), Stream.of(viewed)).toList());
        List<BuildPart> pool = pool(profile, BuildPreferences.none().itemConditions(), userId);
        return new AiChatResponse(reply, conversation.getId(), card, FollowUps.merge(
                aboutCard(advice.followUps(), candidates, advice.parts(), profile), CARD_QUESTIONS,
                actions(pool, advice.parts(), shown, high, null)));
    }

    // So giá với các tin cùng loại đang bán.
    String priceFact(BuildPart viewed) {
        CategoryProfile profile = profile(viewed.category());
        String scope = shortName(profile.name());
        List<BigDecimal> prices = catalog.find(viewed.category(), null, Set.of(), true, POOL_SIZE).stream()
                .filter(part -> !part.listingId().equals(viewed.listingId())).map(BuildPart::price).toList();
        String parent = parentSlug(profile.path());
        if (prices.size() < 2 && parent != null) {
            // Danh mục cha gồm nhiều dòng máy khác hẳn nhau nên chỉ so với tin giá gần món đang xem.
            BigDecimal low = viewed.price().multiply(BigDecimal.ONE.subtract(PARENT_PRICE_RANGE));
            BigDecimal high = viewed.price().multiply(BigDecimal.ONE.add(PARENT_PRICE_RANGE));
            prices = catalog.findInTree(parent, null, Set.of(), true, POOL_SIZE).stream()
                    .filter(part -> !part.listingId().equals(viewed.listingId())).map(BuildPart::price)
                    .filter(price -> price.compareTo(low) >= 0 && price.compareTo(high) <= 0).toList();
            scope = shortName(profile(parent).name());
        }
        if (prices.size() < 2) {
            return null;
        }
        List<BigDecimal> sorted = prices.stream().sorted().toList();
        BigDecimal middle = median(sorted);
        int percent = viewed.price().subtract(middle).multiply(HUNDRED).divide(middle, 0, RoundingMode.HALF_UP).intValue();
        String position = Math.abs(percent) < SAME_PRICE_PERCENT ? "ngang giá giữa"
                : percent < 0 ? "rẻ hơn khoảng " + -percent + "% so với giá giữa"
                : "đắt hơn khoảng " + percent + "% so với giá giữa";
        return "Về giá: tin này " + VndFormat.format(viewed.price()) + ", " + position + " của " + sorted.size() + " tin "
                + scope + " khác đang bán (từ " + VndFormat.format(sorted.getFirst()) + " đến "
                + VndFormat.format(sorted.getLast()) + ", giá giữa " + VndFormat.format(middle)
                + "). Giá còn tùy tình trạng và cấu hình từng tin.";
    }

    // Hàng còn bán trong loại này, bỏ hàng của người hỏi; ít quá thì tìm rộng ra.
    private List<BuildPart> pool(CategoryProfile profile, Set<ItemCondition> conditions, UUID userId) {
        Predicate<BuildPart> usable = part -> !Objects.equals(part.sellerId(), userId);
        List<BuildPart> pool = new ArrayList<>(catalog.findInTree(profile.slug(), null, conditions, true, POOL_SIZE)
                .stream().filter(usable).toList());
        String parent = parentSlug(profile.path());
        if (pool.size() < CHOICES && parent != null) {
            Set<UUID> found = pool.stream().map(BuildPart::listingId).collect(Collectors.toSet());
            catalog.findInTree(parent, null, conditions, true, POOL_SIZE).stream().filter(usable)
                    .filter(part -> !found.contains(part.listingId())).forEach(pool::add);
        }
        return pool;
    }

    // Lọc theo socket món đang xem và tên model người mua gõ; lọc hết món thì bỏ bước đó.
    private static List<BuildPart> narrow(List<BuildPart> pool, Elicitation state, List<String> unmatched) {
        if (state == null) {
            return pool;
        }
        List<BuildPart> left = pool;
        if (state.getSocket() != null) {
            String socket = SpecValues.normalize(state.getSocket());
            List<BuildPart> same = left.stream()
                    .filter(part -> socket.equals(SpecValues.normalize(SpecValues.text(part.specs(), "socket")))).toList();
            if (!same.isEmpty()) {
                left = same;
            }
        }
        for (String word : state.getModels()) {
            List<BuildPart> named = left.stream()
                    .filter(part -> part.title().toLowerCase(Locale.ROOT).contains(word)).toList();
            if (named.isEmpty()) {
                unmatched.add(word.toUpperCase(Locale.ROOT));
            } else {
                left = named;
            }
        }
        return left;
    }

    // Lấy từ có cả chữ lẫn số như "b650", "i5", bỏ số tiền.
    static List<String> modelWords(String message, BuildPart viewed) {
        Set<String> own = viewed == null ? Set.of() : ComparisonTable.words(viewed.title());
        return Arrays.stream(message.toLowerCase(Locale.ROOT).split("[^\\p{L}\\p{N}]+"))
                .filter(word -> word.chars().anyMatch(Character::isDigit) && word.chars().anyMatch(Character::isLetter))
                .filter(word -> !PRICE_WORD.matcher(word).matches() && !own.contains(word))
                .distinct().toList();
    }

    // Hỏi main khi đang xem CPU (hoặc ngược lại) thì lấy socket món đang xem để lọc.
    private String pairedSocket(String category, BuildPart viewed) {
        boolean pairs = viewed != null && (inTree(MAINBOARD, category) && inTree(CPU, viewed.category())
                || inTree(CPU, category) && inTree(MAINBOARD, viewed.category()));
        return pairs ? SpecValues.text(viewed.specs(), "socket") : null;
    }

    private String needs(BuildRequest request, Elicitation state, CategoryProfile profile) {
        List<String> parts = new ArrayList<>();
        parts.add("Loại hàng: " + profile.path());
        if (!request.purposes().isEmpty()) {
            parts.add("mục đích: " + purposeText(request.purposes()));
        }
        BigDecimal max = request.budget();
        BigDecimal min = state.getMinPrice();
        if (state.isBudgetGiven() && (min != null || max != null)) {
            parts.add("ngân sách: " + (min == null ? "đến " + VndFormat.format(max)
                    : max == null ? "trên " + VndFormat.format(min)
                    : "từ " + VndFormat.format(min) + " đến " + VndFormat.format(max)));
        }
        if (!state.getModels().isEmpty()) {
            parts.add("người mua hỏi dòng: " + String.join(" ", state.getModels()).toUpperCase(Locale.ROOT));
        }
        if (state.getSocket() != null) {
            parts.add("chỉ lấy món socket " + state.getSocket() + " để lắp cùng món đang xem");
        }
        if (state.isPreferenceAsked() && state.getPreferenceLabel() != null) {
            parts.add("ưu tiên " + state.getPreferenceLabel() + ": "
                    + (state.getPreferenceValue() == null ? "không quan trọng" : state.getPreferenceValue()));
        }
        if (state.getRequest() != null) {
            parts.add("câu gốc: " + state.getRequest().replaceAll("[<>]", ""));
        }
        return String.join("; ", parts);
    }

    // Bỏ lời dẫn như "tư vấn", "mua" rồi so với tên danh mục.
    private Optional<String> namedCategory(String said) {
        String rest = LEAD_WORDS.matcher(said).replaceFirst("").trim();
        if (rest.isEmpty()) {
            return Optional.empty();
        }
        return catalog.shopCategories().stream().filter(category -> {
            String name = category.path().substring(category.path().lastIndexOf('>') + 1).trim().toLowerCase(Locale.ROOT);
            return Arrays.stream(name.split(" - ")).map(String::trim).anyMatch(rest::equals);
        }).map(ShopCategory::slug).findFirst();
    }

    private CategoryProfile profile(String category) {
        return catalog.profile(category).orElseGet(() -> {
            String path = catalog.shopCategories().stream().filter(item -> item.slug().equals(category))
                    .map(ShopCategory::path).findFirst().orElse(category);
            return new CategoryProfile(category, path.substring(path.lastIndexOf('>') + 1).trim(), path, List.of(),
                    List.of(), Map.of());
        });
    }

    private boolean inTree(String category, String child) {
        return category != null && child != null && treeSlugs(category).contains(child);
    }

    private Set<String> treeSlugs(String category) {
        List<ShopCategory> categories = catalog.shopCategories();
        String path = categories.stream().filter(item -> item.slug().equals(category)).map(ShopCategory::path)
                .findFirst().orElse(null);
        if (path == null) {
            return Set.of(category);
        }
        return Stream.concat(Stream.of(category), categories.stream()
                .filter(item -> item.path().startsWith(path + " >")).map(ShopCategory::slug)).collect(Collectors.toSet());
    }

    private String parentSlug(String path) {
        if (path == null || !path.contains(">")) {
            return null;
        }
        String parentPath = path.substring(0, path.lastIndexOf('>')).trim();
        return catalog.shopCategories().stream().filter(item -> item.path().equals(parentPath)).map(ShopCategory::slug)
                .findFirst().orElse(null);
    }

    // AI lỗi thì lấy các món xếp đầu.
    private static ProductAdvisor.Advice topPicks(List<BuildPart> candidates) {
        return new ProductAdvisor.Advice(candidates.subList(0, Math.min(CHOICES, candidates.size())), Map.of(), null);
    }

    private static BuildRequest with(BuildRequest request, List<BuildPurpose> purposes, BigDecimal budget,
                                     String category) {
        return product(category, purposes, budget, request.preferences());
    }

    private static BuildRequest product(String category, List<BuildPurpose> purposes, BigDecimal budget,
                                        BuildPreferences preferences) {
        return new BuildRequest(BuildMode.PRODUCT, purposes, budget, List.of(category), List.of(), preferences,
                List.of(), List.of(), List.of());
    }

    private static BigDecimal median(List<BigDecimal> values) {
        List<BigDecimal> sorted = values.stream().sorted().toList();
        int middle = sorted.size() / 2;
        return sorted.size() % 2 == 1 ? sorted.get(middle)
                : sorted.get(middle - 1).add(sorted.get(middle)).divide(BigDecimal.valueOf(2), 0, RoundingMode.HALF_UP);
    }

    private static BigDecimal outside(BigDecimal price, BigDecimal min, BigDecimal max) {
        if (max != null && price.compareTo(max) > 0) {
            return price.subtract(max);
        }
        return min != null && price.compareTo(min) <= 0 ? min.subtract(price) : BigDecimal.ZERO;
    }


    private static String purposeText(List<BuildPurpose> purposes) {
        return purposes.stream().map(AiBuildSelector::purposeLabel).collect(Collectors.joining(", "));
    }

    // Laptop và máy bộ cần biết mục đích dùng mới nhận xét được.
    static boolean computer(String category) {
        return category.startsWith("laptop") || category.startsWith("pc-") || category.equals("macbook")
                || category.equals("mini-pc");
    }

    // Tên ngắn để viết vào câu, bỏ phần diễn giải sau dấu gạch như "VGA - Card đồ họa".
    private static String shortName(String name) {
        return name.split(" - ")[0].trim();
    }

    // Tiêu đề do người bán đặt nên bỏ ký tự mà khung chat hiểu là định dạng.
    static String plain(String title) {
        return title.replace('[', '(').replace(']', ')').replace("*", "");
    }


    private static AiChatResponse text(String reply, AiConversation conversation) {
        return new AiChatResponse(reply, conversation.getId(), null);
    }
}
