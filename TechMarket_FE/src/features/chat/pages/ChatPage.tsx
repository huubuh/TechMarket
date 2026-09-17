import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Circle,
  ChevronDown,
  Image as ImageIcon,
  Loader2,
  Menu,
  MessageCircle,
  Paperclip,
  Search,
  Send,
  Tag,
  UserRound,
  Video,
  X,
} from "lucide-react";
import Link from "@/components/ui/Link";
import { useAuth, useSearchParams } from "@/app/hooks";
import { chatApi } from "@/features/chat/chatApi";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import ChatMessageBubble from "@/features/chat/components/ChatMessageBubble";
import TypingIndicator from "@/features/chat/components/TypingIndicator";
import PendingAttachments from "@/features/chat/components/PendingAttachments";
import {
  formatLastSeen,
  formatPrice,
} from "@/features/chat/utils/chatFormatters";
import {
  appendMessageIfMissing,
  markOwnMessagesRead,
  replaceMessage,
} from "@/features/chat/utils/chatMessageState";
import type { Conversation, Message } from "@/features/chat/types";
import { useChatComposer } from "@/features/chat/hooks/useChatComposer";
import { useChatMessageHistory } from "@/features/chat/hooks/useChatMessageHistory";

function formatTime(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  return date.toDateString() === today.toDateString()
    ? date.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
}

function isChatVisibleOnScreen(mobileView: "list" | "chat") {
  return (
    document.visibilityState === "visible" &&
    (window.matchMedia("(min-width: 768px)").matches || mobileView === "chat")
  );
}

function Avatar({
  name,
  image,
  small = false,
}: {
  name?: string;
  image?: string;
  small?: boolean;
}) {
  return (
    <span
      className={`relative flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-50 font-semibold text-cyan-700 ${small ? "h-9 w-9 text-xs" : "h-11 w-11 text-sm"}`}
    >
      {image ? (
        <img src={image} alt="" className="h-full w-full object-cover" />
      ) : (
        name?.charAt(0).toUpperCase() || "U"
      )}
    </span>
  );
}

export default function ChatPage() {
  const searchParams = useSearchParams();
  const sellerId = searchParams.get("sellerId");
  const listingId = searchParams.get("listingId");
  const requestedConversationId = searchParams.get("conversationId");
  const { user, isAuthenticated } = useAuth();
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
  const [mediaOpen, setMediaOpen] = useState(false);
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

  useEffect(() => {
    const timer = window.setInterval(
      () => setRelativeClock(Date.now()),
      60_000,
    );
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    setMediaOpen(false);
  }, [activeConversationId]);

  const loadConversations = useCallback(
    async (search: string, page: number, requestVersion: number) => {
      if (page === 0) setLoadingConversations(true);
      else setLoadingMoreConversations(true);
      try {
        const response = await chatApi.getConversations(search, page);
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
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải cuộc trò chuyện.",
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
    [requestedConversationId],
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
          const target = listingId ? { listingId } : { partnerId: sellerId! };
          const created = await chatApi.createConversation(target);
          if (!cancelled) {
            setActiveConversation(created.data);
            setMobileView("chat");
          }
        }
      } catch (requestError) {
        if (!cancelled)
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Không thể mở cuộc trò chuyện.",
          );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, listingId, sellerId]);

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
  }, [isAuthenticated, keyword, loadConversations]);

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
        const response = await chatApi.getMessages(activeConversationId);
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
          await chatApi.markRead(activeConversationId, latest.id);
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
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải tin nhắn.",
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
    refreshUnreadCount,
    setReplyTo,
    setInitialPageLast,
    stopTyping,
    user?.id,
  ]);

  useEffect(
    () =>
      subscribe((event) => {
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
          void chatApi.markRead(event.conversationId, message.id);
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
    [activeConversationId, mobileView, subscribe, user?.id],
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

  const partner = activeConversation?.partner;
  const listing = activeConversation?.listing;
  const partnerShopUrl = partner ? `/shops/${partner.id}` : undefined;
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
          className="mb-3 flex items-center justify-between rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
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
        <aside
          className={`${mobileView === "chat" ? "hidden" : "flex"} min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:flex`}
        >
          <div className="border-b border-slate-100 p-4">
            <h1 className="text-lg font-semibold text-slate-900">Tin nhắn</h1>
            <div className="relative mt-3">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="Nhập từ khóa để tìm kiếm"
                className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>
          <div
            ref={conversationListRef}
            className="min-h-0 flex-1 overflow-y-auto"
            onScroll={(event) => {
              const container = event.currentTarget;
              if (
                container.scrollHeight -
                  container.scrollTop -
                  container.clientHeight <
                120
              ) {
                loadMoreConversations();
              }
            }}
          >
            {loadingConversations ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang tải...
              </div>
            ) : conversations.length === 0 ? (
              <p className="p-8 text-center text-sm text-slate-500">
                Chưa có cuộc trò chuyện nào.
              </p>
            ) : (
              conversations.map((conversation) => {
                const selected = activeConversationId === conversation.id;
                return (
                  <button
                    key={conversation.id}
                    type="button"
                    onClick={() => selectConversation(conversation)}
                    className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${selected ? "bg-cyan-50/70" : ""}`}
                  >
                    <div className="relative">
                      <Avatar
                        name={conversation.partner?.fullName}
                        image={conversation.partner?.avatarUrl}
                      />
                      {conversation.partner?.online && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium text-slate-900">
                          {conversation.partner?.fullName || "Người dùng"}
                        </span>
                        <span className="shrink-0 text-[10px] text-slate-400">
                          {formatTime(conversation.lastMessageAt)}
                        </span>
                      </div>
                      {conversation.listing && (
                        <p className="mt-1 flex truncate items-center gap-1 text-xs text-cyan-700">
                          <Tag className="h-3 w-3 shrink-0" />
                          {conversation.listing.title}
                        </p>
                      )}
                      <div className="mt-1 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-slate-500">
                          {conversation.lastMessage?.preview ||
                            "Chưa có tin nhắn"}
                        </p>
                        {conversation.unreadCount > 0 && (
                          <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-600 px-1 text-[10px] font-semibold text-white">
                            {conversation.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
            {loadingMoreConversations && (
              <div
                className="flex justify-center p-3 text-slate-500"
                role="status"
              >
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="sr-only">Đang tải thêm hội thoại</span>
              </div>
            )}
          </div>
        </aside>

        <section
          className={`${mobileView === "list" ? "hidden" : "flex"} min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:flex`}
        >
          {activeConversation ? (
            <>
              <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-4">
                <button
                  type="button"
                  onClick={() => setMobileView("list")}
                  aria-label="Mở danh sách hội thoại"
                  className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 md:hidden"
                >
                  <ArrowLeft className="h-5 w-5" />
                </button>
                <div className="relative">
                  <Avatar
                    name={partner?.fullName}
                    image={partner?.avatarUrl}
                    small
                  />
                  {partner?.online && (
                    <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-sm font-semibold text-slate-900">
                    {partner?.fullName || "Đang trao đổi"}
                  </h2>
                  <p
                    className={`flex items-center gap-1 text-xs ${typing ? "font-medium text-cyan-600" : "text-slate-500"}`}
                  >
                    <Circle
                      className={`h-2 w-2 ${partner?.online ? "fill-emerald-500 text-emerald-500" : "text-slate-300"}`}
                    />
                    {typing
                      ? "Đang nhập..."
                      : partner?.online
                        ? "Đang hoạt động"
                        : formatLastSeen(partner?.lastSeenAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDesktopDetailsOpen((open) => !open)}
                  aria-label="Thông tin hội thoại"
                  className="hidden rounded-lg bg-white p-2 text-slate-700 transition hover:text-slate-950 md:inline-flex"
                >
                  <Menu className="h-5 w-5" />
                </button>
              </div>
              {listing && (
                <Link
                  href={`/listings/${listing.id}`}
                  className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5"
                >
                  <div className="h-10 w-10 overflow-hidden rounded-lg bg-white">
                    {listing.primaryImageUrl ? (
                      <img
                        src={listing.primaryImageUrl}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="m-2 h-6 w-6 text-slate-300" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-medium text-slate-800">
                      {listing.title}
                    </p>
                    <p className="text-xs font-semibold text-rose-600">
                      {formatPrice(listing.price)}
                    </p>
                  </div>
                  <Tag className="h-4 w-4 text-slate-400" />
                </Link>
              )}
              <div
                ref={messagesContainerRef}
                onScroll={handleMessagesScroll}
                className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4"
              >
                {!loadingMessages && loadingOlderMessages && (
                  <div
                    className="flex justify-center text-slate-500"
                    role="status"
                  >
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span className="sr-only">Đang tải tin nhắn cũ</span>
                  </div>
                )}
                {!loadingMessages &&
                  hasOlderMessages &&
                  !loadingOlderMessages && (
                    <p className="text-center text-xs text-slate-400">
                      Kéo lên để xem tin nhắn cũ
                    </p>
                  )}
                {loadingMessages ? (
                  <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Đang tải tin nhắn...
                  </div>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">
                    Hãy gửi lời chào để bắt đầu trao đổi.
                  </p>
                ) : (
                  messages.map((message) => {
                    const mine = message.senderId === user?.id;
                    return (
                      <div
                        key={message.id}
                        className={`flex items-start gap-2 ${mine ? "justify-end" : ""}`}
                      >
                        {!mine && (
                          <span className="mt-1">
                            <Avatar
                              name={message.senderName}
                              image={message.senderAvatarUrl}
                              small
                            />
                          </span>
                        )}
                        <div className="max-w-[78%]">
                          <ChatMessageBubble
                            message={message}
                            mine={mine}
                            currentUserId={user?.id || ""}
                            showReplySource={Boolean(message.replyTo)}
                            onReply={setReplyTo}
                            onForward={openForward}
                            onReact={(item, emoji) =>
                              void handleReaction(item, emoji)
                            }
                            onRecall={handleRecall}
                            recalling={recallingMessageId === message.id}
                          />
                        </div>
                      </div>
                    );
                  })
                )}
                {typing && (
                  <TypingIndicator
                    name={partner?.fullName}
                    avatar={partner?.avatarUrl}
                  />
                )}
              </div>
              {replyTo && (
                <div className="flex items-center gap-3 border-t border-slate-100 bg-cyan-50/60 px-4 py-2 text-xs">
                  <div className="min-w-0 flex-1 border-l-2 border-cyan-500 pl-2">
                    <p className="font-semibold text-cyan-800">
                      Đang trả lời tin nhắn
                    </p>
                    <p className="truncate text-slate-600">
                      {replyTo.content || "[Tệp đính kèm]"}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setReplyTo(null)}
                    aria-label="Hủy trả lời"
                    className="rounded-full p-1 text-slate-500 hover:bg-white"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <PendingAttachments uploads={uploads} onRemove={removeUpload} />
              <form
                onSubmit={handleSend}
                className="flex items-end gap-2 border-t border-slate-100 bg-white p-3"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*,video/*,application/pdf,text/plain,application/zip,.docx,.xlsx"
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void handleUpload(file);
                    event.currentTarget.value = "";
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || uploads.length >= 5}
                  aria-label="Đính kèm ảnh, video hoặc tệp"
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                >
                  {uploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Paperclip className="h-4 w-4" />
                  )}
                </button>
                <textarea
                  value={input}
                  onChange={(event) => handleInputChange(event.target.value)}
                  rows={1}
                  placeholder="Nhập tin nhắn..."
                  className="min-h-11 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-cyan-400 focus:bg-white"
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey) {
                      event.preventDefault();
                      event.currentTarget.form?.requestSubmit();
                    }
                  }}
                />
                <button
                  type="submit"
                  disabled={sending || (!input.trim() && uploads.length === 0)}
                  className="flex h-11 items-center gap-1.5 rounded-xl bg-cyan-600 px-4 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                  <span className="hidden sm:inline">Gửi</span>
                </button>
              </form>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-slate-500">
              <MessageCircle className="h-10 w-10 text-slate-300" />
              <p className="text-sm">Chọn một cuộc trò chuyện để bắt đầu.</p>
            </div>
          )}
        </section>

        <aside
          className={`${desktopDetailsOpen ? "md:block" : "md:hidden"} hidden min-h-0 overflow-y-auto bg-transparent`}
        >
          {activeConversation && (
            <div className="space-y-4">
              <div className="rounded-2xl bg-white p-5 text-center shadow-sm">
                {partnerShopUrl ? (
                  <Link
                    href={partnerShopUrl}
                    aria-label={`Xem gian hàng của ${partner?.fullName || "người dùng"}`}
                    className="mx-auto block w-fit rounded-full transition hover:opacity-80"
                  >
                    <Avatar
                      name={partner?.fullName}
                      image={partner?.avatarUrl}
                    />
                  </Link>
                ) : (
                  <div className="mx-auto w-fit">
                    <Avatar
                      name={partner?.fullName}
                      image={partner?.avatarUrl}
                    />
                  </div>
                )}
                <h2 className="mt-3 text-sm font-semibold text-slate-900">
                  {partner?.fullName || "Người dùng"}
                </h2>
                {partnerShopUrl && (
                  <Link
                    href={partnerShopUrl}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-900 transition hover:bg-slate-200"
                  >
                    <UserRound className="h-3.5 w-3.5" />
                    Xem trang
                  </Link>
                )}
              </div>
              <div className="rounded-2xl bg-white p-4 shadow-sm">
                <div
                  className={`flex items-center justify-between ${mediaOpen ? "mb-3" : ""}`}
                >
                  <h3 className="text-sm font-semibold text-slate-900">
                    Ảnh &amp; video
                  </h3>
                  <button
                    type="button"
                    onClick={() => setMediaOpen((open) => !open)}
                    aria-expanded={mediaOpen}
                    aria-controls="conversation-media"
                    aria-label={
                      mediaOpen
                        ? "Thu gọn ảnh và video"
                        : `Mở ảnh và video (${mediaAttachments.length} tệp)`
                    }
                    className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <ChevronDown
                      className={`h-4 w-4 transition-transform ${mediaOpen ? "rotate-180" : ""}`}
                    />
                  </button>
                </div>
                {mediaOpen && (
                  <div id="conversation-media">
                    {mediaAttachments.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Chưa có ảnh hoặc video trong cuộc trò chuyện.
                      </p>
                    ) : (
                      <div className="grid max-h-36 grid-cols-3 gap-2 overflow-y-auto">
                        {mediaAttachments.map((attachment) => {
                          const isVideo =
                            attachment.mimeType.startsWith("video/");
                          return (
                            <a
                              key={attachment.id ?? attachment.url}
                              href={attachment.url}
                              target="_blank"
                              rel="noreferrer"
                              className="group relative aspect-square overflow-hidden rounded-lg border border-slate-200 bg-slate-100"
                              aria-label={`Mở ${attachment.originalName}`}
                            >
                              {isVideo ? (
                                <video
                                  src={attachment.url}
                                  muted
                                  preload="metadata"
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <img
                                  src={attachment.url}
                                  alt={attachment.originalName}
                                  loading="lazy"
                                  className="h-full w-full object-cover transition group-hover:scale-105"
                                />
                              )}
                              {isVideo && (
                                <span className="absolute inset-0 flex items-center justify-center bg-slate-950/20 text-white">
                                  <Video className="h-5 w-5" />
                                </span>
                              )}
                            </a>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {listing && (
                <div className="rounded-2xl bg-white p-4 shadow-sm">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Tin đang trao đổi
                  </h3>
                  <Link
                    href={`/listings/${listing.id}`}
                    className="mt-3 block overflow-hidden rounded-xl border border-slate-100"
                  >
                    <div className="h-32 bg-slate-100">
                      {listing.primaryImageUrl ? (
                        <img
                          src={listing.primaryImageUrl}
                          alt=""
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="m-auto h-8 w-8 translate-y-12 text-slate-300" />
                      )}
                    </div>
                    <div className="p-3">
                      <p className="line-clamp-2 text-xs font-medium text-slate-800">
                        {listing.title}
                      </p>
                      <p className="mt-1 text-sm font-semibold text-rose-600">
                        {formatPrice(listing.price)}
                      </p>
                    </div>
                  </Link>
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {forwarding && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setForwarding(null);
          }}
        >
          <div className="w-full max-w-sm overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-4">
              <div>
                <h3 className="font-semibold text-slate-900">
                  Chuyển tiếp tin nhắn
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  Chọn cuộc trò chuyện nhận tin
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForwarding(null)}
                className="rounded-full p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {forwardTargets.length === 0 ? (
                <p className="p-6 text-center text-sm text-slate-500">
                  Chưa có cuộc trò chuyện để chuyển tiếp.
                </p>
              ) : (
                forwardTargets.map((conversation) => (
                  <button
                    key={conversation.id}
                    type="button"
                    disabled={forwardSending}
                    onClick={() => void handleForward(conversation)}
                    className="flex w-full items-center gap-3 border-b border-slate-50 p-3 text-left hover:bg-slate-50 disabled:opacity-50"
                  >
                    <Avatar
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
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
