package com.pcmarket.ai.assistant.infra;

import com.pcmarket.ai.assistant.engine.PartCatalog;
import com.pcmarket.ai.assistant.document.AiConversation;
import com.pcmarket.ai.assistant.document.AiConversation.Message;
import com.pcmarket.ai.assistant.document.AiConversation.Pick;
import com.pcmarket.ai.assistant.dto.AiChatResponse;
import com.pcmarket.ai.assistant.dto.BuildCard;
import com.pcmarket.ai.assistant.model.BuildMemory;
import com.pcmarket.ai.assistant.model.BuildPart;
import com.pcmarket.ai.assistant.model.BuildRequest;
import com.pcmarket.ai.assistant.repository.AiConversationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Slf4j
@Component
@RequiredArgsConstructor
public class ConversationMemory {

    private static final int STORED_MESSAGES = 60;
    private static final int CONTEXT_MESSAGES = 10;
    private static final int CONTEXT_MESSAGE_LIMIT = 500;
    private static final int TITLE_LIMIT = 60;
    private static final int HISTORY_SIZE = 30;

    private final AiConversationRepository repository;
    private final PartCatalog catalog;

    // Không tìm thấy hoặc không phải của người này thì mở đoạn chat mới.
    public AiConversation load(String conversationId, String userId) {
        if (conversationId == null || conversationId.isBlank()) {
            return fresh(UUID.randomUUID().toString(), userId);
        }
        AiConversation found;
        try {
            found = repository.findById(conversationId).orElse(null);
        } catch (RuntimeException exception) {
            log.warn("Không đọc được hội thoại trợ lý: {}", exception.getMessage());
            return fresh(UUID.randomUUID().toString(), userId);
        }
        if (found == null) {
            return fresh(conversationId, userId);
        }
        // Hội thoại của tài khoản khác thì không đọc và không ghi đè.
        if (found.getUserId() != null && !found.getUserId().equals(userId)) {
            return fresh(UUID.randomUUID().toString(), userId);
        }
        // Khách đăng nhập thì đoạn chat được gắn vào tài khoản.
        found.setUserId(userId);
        return found;
    }

    // Đọc lại giá; hủy cấu hình nếu có món ngừng bán.
    public BuildMemory recall(AiConversation conversation) {
        BuildRequest saved = conversation.getRequest();
        if (saved == null) {
            return BuildMemory.empty();
        }
        List<UUID> ids = Stream.concat(conversation.getFixedListingIds().stream(),
                        conversation.getBuild().stream().map(Pick::getListingId))
                .map(UUID::fromString).distinct().toList();
        // Bỏ món do chính người này bán, vì họ không tự mua hàng của mình.
        UUID owner = conversation.getUserId() == null ? null : UUID.fromString(conversation.getUserId());
        Map<UUID, BuildPart> parts = catalog.findVisible(ids).stream()
                .filter(part -> owner == null || !owner.equals(part.sellerId()))
                .collect(Collectors.toMap(BuildPart::listingId, Function.identity()));

        List<BuildPart> fixed = conversation.getFixedListingIds().stream()
                .map(id -> parts.get(UUID.fromString(id))).filter(Objects::nonNull).toList();
        List<BuildMemory.Item> build = conversation.getBuild().stream()
                .map(pick -> new BuildMemory.Item(parts.get(UUID.fromString(pick.getListingId())), pick.getReason()))
                .toList();
        if (build.stream().anyMatch(item -> item.part() == null)) {
            build = List.of();
        }
        return new BuildMemory(new BuildRequest(saved.mode(), saved.purposes(), saved.budget(), saved.include(),
                saved.owned(), saved.preferences(), fixed, List.of(), saved.missing()), build);
    }

    public void rememberRequest(AiConversation conversation, BuildRequest request) {
        conversation.setFixedListingIds(request.fixed().stream().map(part -> part.listingId().toString()).toList());
        conversation.setRequest(new BuildRequest(request.mode(), request.purposes(), request.budget(), request.include(),
                request.owned(), request.preferences(), List.of(), List.of(), request.missing()));
    }

    // card null khi yêu cầu mới chưa có cấu hình.
    public void rememberBuild(AiConversation conversation, BuildCard card) {
        conversation.setBuild(card == null ? List.of() : card.items().stream()
                .map(item -> new Pick(item.category(), item.listing().id().toString(), item.reason())).toList());
    }

    public List<Message> recentTurns(AiConversation conversation) {
        List<Message> messages = conversation.getMessages();
        return messages.subList(Math.max(0, messages.size() - CONTEXT_MESSAGES), messages.size()).stream()
                .map(message -> new Message(message.getRole(), clip(message.getContent(), CONTEXT_MESSAGE_LIMIT), null))
                .toList();
    }

    // Ghi thêm một lượt hỏi đáp; lỗi ghi không làm hỏng câu trả lời.
    public void save(AiConversation conversation, String userMessage, AiChatResponse response) {
        List<Message> messages = new ArrayList<>(conversation.getMessages());
        messages.add(new Message("user", userMessage, null));
        messages.add(new Message("assistant", response.reply(), response.build(), response.quickReplies()));
        conversation.setMessages(new ArrayList<>(
                messages.subList(Math.max(0, messages.size() - STORED_MESSAGES), messages.size())));
        if (conversation.getTitle() == null) {
            conversation.setTitle(clip(userMessage, TITLE_LIMIT));
        }
        try {
            repository.save(conversation);
        } catch (RuntimeException exception) {
            log.warn("Không lưu được hội thoại trợ lý: {}", exception.getMessage());
        }
    }

    public List<AiConversation> history(String userId) {
        return repository.findSummariesByUserId(userId,
                PageRequest.of(0, HISTORY_SIZE, Sort.by(Sort.Direction.DESC, "updatedAt")));
    }

    // Hội thoại khách được gắn vào tài khoản mở nó, để giữ lại đoạn chat sau khi đăng nhập.
    public Optional<AiConversation> find(String userId, String conversationId) {
        Optional<AiConversation> found = repository.findById(conversationId);
        found.filter(conversation -> conversation.getUserId() == null).ifPresent(conversation -> {
            conversation.setUserId(userId);
            repository.save(conversation);
        });
        return found.filter(conversation -> userId.equals(conversation.getUserId()));
    }

    public boolean delete(String userId, String conversationId) {
        return repository.deleteByIdAndUserId(conversationId, userId) > 0;
    }

    private static AiConversation fresh(String conversationId, String userId) {
        AiConversation conversation = new AiConversation();
        conversation.setId(conversationId);
        conversation.setUserId(userId);
        return conversation;
    }

    private static String clip(String text, int limit) {
        return text.length() > limit ? text.substring(0, limit) + "…" : text;
    }
}
