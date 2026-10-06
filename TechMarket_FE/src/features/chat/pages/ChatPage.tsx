import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useSearchParams } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { chatApi } from "@/features/chat/services/chatApi";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import {
  appendMessageIfMissing,
  markOwnMessagesRead,
  replaceMessage,
} from "@/features/chat/utils/chatMessageState";
import type { Conversation, Message } from "@/features/chat/types";
import { useChatComposer } from "@/features/chat/hooks/useChatComposer";
import { useChatMessageHistory } from "@/features/chat/hooks/useChatMessageHistory";
import { Button, Modal } from "@/components/ui/antd";
import ChatAvatar from "@/features/chat/components/ChatAvatar";
import ConversationList from "@/features/chat/components/ConversationList";
import ChatPanel from "@/features/chat/components/ChatPanel";
import ConversationDetails from "@/features/chat/components/ConversationDetails";
import { errorMessage } from "@/features/chat/utils/errorMessage";

function isChatVisibleOnScreen(mobileView: "list" | "chat") {
  return (
    document.visibilityState === "visible" &&
    (window.matchMedia("(min-width: 768px)").matches || mobileView === "chat")
  );
}

export default function ChatPage() {
  const searchParams = useSearchParams();
  const sellerId = searchParams.get("sellerId");
  const listingId = searchParams.get("listingId");
  const targetScope = searchParams.get("scope") === "SHOP" ? "SHOP" : "PERSONAL";
  const actorScope = useActiveIdentityStore((state) => state.scope);
  const requestedConversationId = searchParams.get("conversationId");
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { sendTyping, subscribe, refreshUnreadCount } = useChatRealtime();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [keyword, setKeyword] = useState("");
  const [typing, setTyping] = useState(false);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMoreConversations, setLoadingMoreConversations] =
    useState(false);
  const [hasMoreConversations, setHasMoreConversations] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");
  const [desktopDetailsOpen, setDesktopDetailsOpen] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [, setRelativeClock] = useState(() => Date.now());
  const conversationRequestVersionRef = useRef(0);
  const conversationPageRef = useRef(0);
  const conversationPageInFlightRef = useRef(false);
  const conversationListRef = useRef<HTMLDivElement | null>(null);
  const mobileViewRef = useRef(mobileView);
  const remoteTypingTimerRef = useRef<number | undefined>(undefined);
  const activeConversationId = activeConversation?.id;
  const {
    input,
    uploads,
    replyTo,
    forwarding,
    forwardTargets,
    sending,
    forwardSending,
    uploading,
    fileInputRef,
    setReplyTo,
    setForwarding,
    stopTyping,
    clearDraft,
    handleInputChange,
    handleUpload,
    removeUpload,
    handleSend,
    handleReaction,
    handleRecall,
    openForward,
    handleForward,
    recallingMessageId,
  } = useChatComposer({
    conversationId: activeConversationId,
    actorScope,
    sendTyping,
    setMessages,
    setError,
  });
  const {
    containerRef: messagesContainerRef,
    hasOlder: hasOlderMessages,
    loadingOlder: loadingOlderMessages,
    handleScroll: handleMessagesScroll,
    setInitialPageLast,
  } = useChatMessageHistory({
    conversationId: activeConversationId,
    actorScope,
    currentUserId: user?.id,
    messages,
    setMessages,
    setError,
    loading: loadingMessages,
    typing,
  });

  useEffect(() => {
    mobileViewRef.current = mobileView;
  }, [mobileView]);

  useLayoutEffect(() => {
    conversationRequestVersionRef.current += 1;
    conversationPageInFlightRef.current = false;
    conversationPageRef.current = 0;
    setConversations([]);
    setActiveConversation(null);
    setMessages([]);
    setError(null);
    setMobileView("list");
  }, [actorScope]);

  useEffect(() => {
    const timer = window.setInterval(
      () => setRelativeClock(Date.now()),
      60_000,
    );
    return () => window.clearInterval(timer);
  }, []);

  const loadConversations = useCallback(
    async (search: string, page: number, requestVersion: number) => {
      if (page === 0) setLoadingConversations(true);
      else setLoadingMoreConversations(true);
      try {
        const response = await chatApi.getConversations(search, page, 30, actorScope);
        if (requestVersion !== conversationRequestVersionRef.current) return;
        const items = response.data?.content ?? [];
        if (page === 0) {
          setConversations(items);
          setActiveConversation((current) => {
            if (current)
              return items.find((item) => item.id === current.id) ?? current;
            if (requestedConversationId)
              return (
                items.find((item) => item.id === requestedConversationId) ??
                null
              );
            return items[0] ?? null;
          });
        } else {
          setConversations((current) => {
            const existingIds = new Set(current.map((item) => item.id));
            return [
              ...current,
              ...items.filter((item) => !existingIds.has(item.id)),
            ];
          });
        }
        conversationPageRef.current = page;
        setHasMoreConversations(Boolean(response.data && !response.data.last));
      } catch (requestError) {
        if (requestVersion === conversationRequestVersionRef.current)
          setError(
            errorMessage(requestError, "Không thể tải cuộc trò chuyện."),
          );
      } finally {
        if (requestVersion === conversationRequestVersionRef.current) {
          if (page === 0) setLoadingConversations(false);
          else {
            conversationPageInFlightRef.current = false;
            setLoadingMoreConversations(false);
          }
        }
      }
    },
    [actorScope, requestedConversationId],
  );

  const loadMoreConversations = useCallback(() => {
    if (
      !hasMoreConversations ||
      loadingConversations ||
      conversationPageInFlightRef.current
    )
      return;
    conversationPageInFlightRef.current = true;
    void loadConversations(
      keyword,
      conversationPageRef.current + 1,
      conversationRequestVersionRef.current,
    );
  }, [hasMoreConversations, keyword, loadConversations, loadingConversations]);

  useEffect(() => {
    const container = conversationListRef.current;
    if (
      !container ||
      container.clientHeight === 0 ||
      loadingConversations ||
      loadingMoreConversations ||
      !hasMoreConversations ||
      container.scrollHeight > container.clientHeight + 120
    )
      return;
    loadMoreConversations();
  }, [
    conversations,
    hasMoreConversations,
    loadingConversations,
    loadingMoreConversations,
    loadMoreConversations,
  ]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    void (async () => {
      try {
        if (sellerId || listingId) {
          const target = listingId ? { listingId } : { partnerId: sellerId!, partnerScope: targetScope as 'PERSONAL' | 'SHOP' };
          const created = await chatApi.createConversation(target, actorScope);
          if (!cancelled) {
            setActiveConversation(created.data);
            setMobileView("chat");
          }
        }
      } catch (requestError) {
        if (!cancelled)
          setError(
            errorMessage(requestError, "Không thể mở cuộc trò chuyện."),
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [actorScope, isAuthenticated, listingId, sellerId, targetScope]);

  useEffect(() => {
    if (!isAuthenticated) return;
    const requestVersion = ++conversationRequestVersionRef.current;
    conversationPageInFlightRef.current = false;
    conversationPageRef.current = 0;
    setHasMoreConversations(false);
    setLoadingMoreConversations(false);
    setLoadingConversations(true);
    const timer = window.setTimeout(
      () => void loadConversations(keyword, 0, requestVersion),
      300,
    );
    return () => window.clearTimeout(timer);
  }, [actorScope, isAuthenticated, keyword, loadConversations]);

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }
    let cancelled = false;
    setLoadingMessages(true);
    setError(null);
    setReplyTo(null);
    setTyping(false);
    void (async () => {
      try {
        const response = await chatApi.getMessages(activeConversationId, undefined, 0, 50, actorScope);
        if (cancelled) return;
        const nextMessages = [...(response.data?.content ?? [])].reverse();
        setInitialPageLast(activeConversationId, response.data?.last ?? true);
        setMessages(nextMessages);
        const latest = nextMessages.at(-1);
        if (
          latest &&
          latest.senderId !== user?.id &&
          isChatVisibleOnScreen(mobileViewRef.current)
        ) {
          await chatApi.markRead(activeConversationId, actorScope);
          refreshUnreadCount();
          setConversations((current) =>
            current.map((item) =>
              item.id === activeConversationId
                ? { ...item, unreadCount: 0 }
                : item,
            ),
          );
        }
      } catch (requestError) {
        if (!cancelled)
          setError(
            errorMessage(requestError, "Không thể tải tin nhắn."),
          );
      } finally {
        if (!cancelled) setLoadingMessages(false);
      }
    })();
    return () => {
      cancelled = true;
      stopTyping(activeConversationId);
    };
  }, [
    activeConversationId,
    actorScope,
    refreshUnreadCount,
    setReplyTo,
    setInitialPageLast,
    stopTyping,
    user?.id,
  ]);

  // Listener đọc state mới nhất qua ref nên chỉ đăng ký một lần, không bị hủy mỗi khi state đổi.
  const listenerStateRef = useRef({ activeConversationId, conversations, mobileView, actorScope, user });
  useEffect(() => {
    listenerStateRef.current = { activeConversationId, conversations, mobileView, actorScope, user };
  });

  useEffect(
    () =>
      subscribe((event) => {
        const { activeConversationId, conversations, mobileView, actorScope, user } = listenerStateRef.current;
        if (event.type === "PRESENCE_CHANGED" && event.userId) {
          setConversations((current) =>
            current.map((conversation) =>
              conversation.partner?.id === event.userId
                ? {
                    ...conversation,
                    partner: {
                      ...conversation.partner!,
                      online: Boolean(event.online),
                      lastSeenAt: event.lastSeenAt,
                    },
                  }
                : conversation,
            ),
          );
          setActiveConversation((current) => {
            if (!current?.partner || current.partner.id !== event.userId)
              return current;
            return {
              ...current,
              partner: {
                ...current.partner,
                online: Boolean(event.online),
                lastSeenAt: event.lastSeenAt,
              },
            };
          });
          return;
        }

        const eventConversationId = event.conversationId ?? event.message?.conversationId;
        if (
          eventConversationId &&
          eventConversationId !== activeConversationId &&
          !conversations.some((conversation) => conversation.id === eventConversationId)
        ) {
          return;
        }

        if (
          event.type === "TYPING_CHANGED" &&
          event.conversationId === activeConversationId &&
          event.userId !== user?.id
        ) {
          if (remoteTypingTimerRef.current !== undefined) {
            window.clearTimeout(remoteTypingTimerRef.current);
          }
          setTyping(Boolean(event.typing));
          if (event.typing) {
            remoteTypingTimerRef.current = window.setTimeout(
              () => setTyping(false),
              3500,
            );
          }
          return;
        }

        if (
          event.type === "MESSAGE_READ" &&
          event.conversationId === activeConversationId &&
          event.userId !== user?.id
        ) {
          setMessages((current) =>
            markOwnMessagesRead(current, user?.id, event.lastReadMessageId),
          );
          return;
        }

        if (event.type === "MESSAGE_UPDATED" && event.message) {
          setMessages((current) => replaceMessage(current, event.message!));
          if (event.message.type === "SYSTEM" && event.conversationId) {
            setConversations((current) =>
              current.map((conversation) => {
                const lastMessage = conversation.lastMessage;
                if (
                  conversation.id !== event.conversationId ||
                  !lastMessage ||
                  lastMessage.id !== event.message?.id
                ) {
                  return conversation;
                }
                return {
                  ...conversation,
                  lastMessage: {
                    ...lastMessage,
                    preview: "Tin nhắn đã được thu hồi",
                    type: "SYSTEM",
                  },
                };
              }),
            );
          }
          return;
        }

        if (
          event.type !== "MESSAGE_CREATED" ||
          !event.message ||
          !event.conversationId
        )
          return;
        const message = event.message;
        setTyping(false);
        if (activeConversationId === event.conversationId) {
          setMessages((current) => appendMessageIfMissing(current, message));
        }
        if (
          activeConversationId === event.conversationId &&
          message.senderId !== user?.id &&
          isChatVisibleOnScreen(mobileView)
        ) {
          void chatApi
            .markRead(event.conversationId, actorScope)
            .catch(() => undefined);
        }
        setConversations((current) =>
          current.map((conversation) =>
            conversation.id === event.conversationId
              ? {
                  ...conversation,
                  lastMessage: {
                    id: message.id,
                    senderId: message.senderId,
                    preview:
                      message.content ||
                      (message.attachments?.length ? "[Tệp đính kèm]" : ""),
                    type: message.type,
                    createdAt: message.createdAt,
                  },
                  lastMessageAt: message.createdAt,
                  unreadCount:
                    activeConversationId === event.conversationId ||
                    message.senderId === user?.id
                      ? 0
                      : conversation.unreadCount + 1,
                }
              : conversation,
          ),
        );
      }),
    [subscribe],
  );

  useEffect(
    () => () => {
      if (remoteTypingTimerRef.current !== undefined)
        window.clearTimeout(remoteTypingTimerRef.current);
    },
    [],
  );

  const selectConversation = (conversation: Conversation) => {
    clearDraft(activeConversationId);
    setActiveConversation(conversation);
    setMobileView("chat");
  };

  const mediaAttachments = messages
    .flatMap((message) => message.attachments ?? [])
    .filter(
      (attachment) =>
        attachment.mimeType.startsWith("image/") ||
        attachment.mimeType.startsWith("video/"),
    );

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      {error && (
        <div
          role="alert"
          className="mb-3 flex items-center justify-between rounded-xl border border-status-warning-border bg-status-warning-soft p-3 text-sm text-status-warning-strong"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError(null)}
            className="font-medium"
          >
            Đóng
          </button>
        </div>
      )}
      <div
        className={`grid min-h-0 flex-1 gap-2 overflow-hidden bg-slate-50 p-2 ${desktopDetailsOpen ? "md:grid-cols-[310px_minmax(0,1fr)_310px]" : "md:grid-cols-[310px_minmax(0,1fr)]"}`}
      >
        <ConversationList
          conversations={conversations}
          activeConversationId={activeConversationId}
          mobileView={mobileView}
          keyword={keyword}
          onKeywordChange={setKeyword}
          loading={loadingConversations}
          loadingMore={loadingMoreConversations}
          listRef={conversationListRef}
          onLoadMore={loadMoreConversations}
          onSelect={selectConversation}
        />

        <ChatPanel
          conversation={activeConversation}
          messages={messages}
          currentUserId={user?.id}
          mobileView={mobileView}
          typing={typing}
          loadingMessages={loadingMessages}
          loadingOlderMessages={loadingOlderMessages}
          hasOlderMessages={hasOlderMessages}
          messagesContainerRef={messagesContainerRef}
          onMessagesScroll={handleMessagesScroll}
          onBackToList={() => setMobileView("list")}
          onToggleDetails={() => setDesktopDetailsOpen((open) => !open)}
          replyTo={replyTo}
          onReplyChange={setReplyTo}
          uploads={uploads}
          onRemoveUpload={removeUpload}
          onSend={handleSend}
          fileInputRef={fileInputRef}
          uploading={uploading}
          onUpload={handleUpload}
          input={input}
          onInputChange={handleInputChange}
          sending={sending}
          onForward={openForward}
          onReaction={handleReaction}
          onRecall={handleRecall}
          recallingMessageId={recallingMessageId}
        />

        <ConversationDetails
          conversation={activeConversation}
          mediaAttachments={mediaAttachments}
          visible={desktopDetailsOpen}
        />
      </div>

      {forwarding && (
        <Modal
          open
          onCancel={() => setForwarding(null)}
          title={(
            <div>
              <h3 className="font-semibold text-slate-900">
                Chuyển tiếp tin nhắn
              </h3>
              <p className="mt-0.5 text-xs font-normal text-slate-500">
                Chọn cuộc trò chuyện nhận tin
              </p>
            </div>
          )}
          footer={null}
          width={384}
          centered
          styles={{ body: { padding: 0 } }}
        >
            <div className="max-h-80 overflow-y-auto">
              {forwardTargets.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  Chưa có cuộc trò chuyện để chuyển tiếp.
                </p>
              ) : (
                forwardTargets.map((conversation) => (
                  <Button
                    key={conversation.id}
                    type="text"
                    block
                    disabled={forwardSending}
                    onClick={() => void handleForward(conversation)}
                    className="!h-auto !justify-start !gap-3 !rounded-none !border-b !border-slate-50 !p-3 !text-left !font-normal hover:!bg-slate-50"
                  >
                    <ChatAvatar
                      name={conversation.partner?.fullName}
                      image={conversation.partner?.avatarUrl}
                      small
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-800">
                        {conversation.partner?.fullName || "Người dùng"}
                      </p>
                      {conversation.listing && (
                        <p className="truncate text-xs text-slate-500">
                          {conversation.listing.title}
                        </p>
                      )}
                    </div>
                  </Button>
                ))
              )}
            </div>
        </Modal>
      )}
    </div>
  );
}
