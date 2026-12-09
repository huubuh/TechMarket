import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { useEffect, useRef, useState } from "react";
import {
  Circle,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Minus,
  X,
} from "lucide-react";

import { useAuthStore } from "@/features/auth/authStore";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { chatApi } from "@/features/chat/services/chatApi";
import { formatLastSeen } from "@/features/chat/utils/chatFormatters";
import { formatPrice } from "@/lib/format";
import {
  appendMessageIfMissing,
  markOwnMessagesRead,
  replaceMessage,
} from "@/features/chat/utils/chatMessageState";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import type {
  Conversation,
  ListingSummary,
  Message,
} from "@/features/chat/types";
import { useChatComposer } from "@/features/chat/hooks/useChatComposer";
import { useChatMessageHistory } from "@/features/chat/hooks/useChatMessageHistory";
import ChatAvatar from "./ChatAvatar";
import ChatMessageBubble from "./ChatMessageBubble";
import TypingIndicator from "./TypingIndicator";
import ChatComposer from "./ChatComposer";
import { Button, Modal } from "@/components/ui/antd";
import Link from "@/components/ui/Link";
import { errorMessage } from "@/features/chat/utils/errorMessage";

export default function ChatDock() {
  const user = useAuthStore((state) => state.user);
  const actorScope = useActiveIdentityStore((state) => state.scope);
  const {
    dockTarget,
    closeDock,
    sendTyping,
    subscribe,
    incomingMessage,
    dismissIncomingMessage,
  } = useChatRealtime();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState(false);
  const [loading, setLoading] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [readEngaged, setReadEngaged] = useState(false);
  const [readRevision, setReadRevision] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [, setRelativeClock] = useState(() => Date.now());
  const remoteTypingTimerRef = useRef<number | undefined>(undefined);
  const loadedConversationIdRef = useRef<string | null>(null);
  const lastReadRequestIdRef = useRef<string | null>(null);
  const incomingMessageRef = useRef(incomingMessage);
  const actorScopeRef = useRef(actorScope);
  const incomingConversationId = incomingMessage?.conversationId;
  const conversationId = conversation?.id;
  const {
    input,
    uploads,
    replyTo,
    forwarding,
    forwardTargets,
    sending,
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
    conversationId,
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
    conversationId,
    actorScope,
    currentUserId: user?.id,
    messages,
    setMessages,
    setError,
    loading: loading || minimized,
    typing,
  });

  useEffect(() => {
    incomingMessageRef.current = incomingMessage;
  }, [incomingMessage]);

  useEffect(() => {
    const timer = window.setInterval(
      () => setRelativeClock(Date.now()),
      60_000,
    );
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (actorScopeRef.current !== actorScope) {
      actorScopeRef.current = actorScope;
      setConversation(null);
      setMessages([]);
      setReadEngaged(false);
      loadedConversationIdRef.current = null;
      lastReadRequestIdRef.current = null;
      clearDraft();
      setError(null);
      return;
    }

    if (!dockTarget && !incomingConversationId) {
      setConversation(null);
      setMessages([]);
      setReadEngaged(false);
      loadedConversationIdRef.current = null;
      lastReadRequestIdRef.current = null;
      clearDraft();
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setMinimized(false);
    setError(null);
    void (async () => {
      try {
        const initialIncomingMessage = incomingMessageRef.current;
        const conversationResponse = dockTarget
          ? await chatApi.createConversation({
              listingId: dockTarget.listingId,
            }, actorScope)
          : await chatApi.getConversation(incomingConversationId!, actorScope);
        const nextConversation = conversationResponse.data;
        const messageResponse = await chatApi.getMessages(nextConversation.id, undefined, 0, 50, actorScope);
        if (cancelled) return;
        setInitialPageLast(
          nextConversation.id,
          messageResponse.data?.last ?? true,
        );
        if (
          loadedConversationIdRef.current &&
          loadedConversationIdRef.current !== nextConversation.id
        ) {
          setReadEngaged(Boolean(dockTarget));
          lastReadRequestIdRef.current = null;
        } else if (dockTarget) {
          setReadEngaged(true);
        }
        loadedConversationIdRef.current = nextConversation.id;
        setConversation(nextConversation);
        const nextMessages = [...messageResponse.data.content].reverse();
        if (
          initialIncomingMessage &&
          !nextMessages.some(
            (message) => message.id === initialIncomingMessage.id,
          )
        ) {
          nextMessages.push(initialIncomingMessage);
        }
        setMessages(nextMessages);
      } catch (requestError) {
        if (!cancelled)
          setError(
            errorMessage(requestError, "Không thể mở cuộc trò chuyện."),
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [actorScope, clearDraft, dockTarget, incomingConversationId, setInitialPageLast]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        setReadRevision((current) => current + 1);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () =>
      document.removeEventListener("visibilitychange", onVisibilityChange);
  }, []);

  useEffect(() => {
    const latest = messages.at(-1);
    if (
      !readEngaged ||
      !conversationId ||
      minimized ||
      document.visibilityState !== "visible" ||
      !latest ||
      latest.senderId === user?.id ||
      lastReadRequestIdRef.current === latest.id
    ) {
      return;
    }

    lastReadRequestIdRef.current = latest.id;
    void chatApi.markRead(conversationId, actorScope).catch(() => {
      if (lastReadRequestIdRef.current === latest.id) {
        lastReadRequestIdRef.current = null;
      }
    });
  }, [
    conversationId,
    actorScope,
    messages,
    minimized,
    readEngaged,
    readRevision,
    user?.id,
  ]);

  useEffect(
    () =>
      subscribe((event) => {
        if (
          event.type === "PRESENCE_CHANGED" &&
          event.userId === conversation?.partner?.id
        ) {
          setConversation((current) =>
            current?.partner
              ? {
                  ...current,
                  partner: {
                    ...current.partner,
                    online: Boolean(event.online),
                    lastSeenAt: event.lastSeenAt,
                  },
                }
              : current,
          );
          return;
        }
        if (event.conversationId !== conversationId) return;
        if (event.type === "TYPING_CHANGED" && event.userId !== user?.id) {
          if (remoteTypingTimerRef.current !== undefined)
            window.clearTimeout(remoteTypingTimerRef.current);
          setTyping(Boolean(event.typing));
          if (event.typing)
            remoteTypingTimerRef.current = window.setTimeout(
              () => setTyping(false),
              3500,
            );
          return;
        }
        if (event.type === "MESSAGE_READ" && event.userId !== user?.id) {
          setMessages((current) =>
            markOwnMessagesRead(current, user?.id, event.lastReadMessageId),
          );
          return;
        }
        if (event.type === "MESSAGE_UPDATED" && event.message) {
          setMessages((current) => replaceMessage(current, event.message!));
          return;
        }
        if (
          event.type !== "MESSAGE_CREATED" ||
          !event.message ||
          !conversationId
        )
          return;
        setTyping(false);
        setMessages((current) =>
          appendMessageIfMissing(current, event.message!),
        );
      }),
    [conversation?.partner?.id, conversationId, subscribe, user?.id],
  );

  useEffect(
    () => () => {
      if (remoteTypingTimerRef.current !== undefined)
        window.clearTimeout(remoteTypingTimerRef.current);
    },
    [conversationId],
  );

  const toggleMinimized = () => {
    const next = !minimized;
    setMinimized(next);
    if (next) setReadEngaged(false);
    else engageRead();
  };

  const engageRead = () => {
    setReadEngaged(true);
    setReadRevision((current) => current + 1);
  };

  if ((!dockTarget && !incomingMessage) || !user) return null;
  const partner = conversation?.partner;
  const partnerName =
    partner?.fullName || incomingMessage?.senderName || "Người dùng";
  const partnerAvatar = partner?.avatarUrl || incomingMessage?.senderAvatarUrl;
  const listing: ListingSummary | undefined =
    conversation?.listing ??
    (dockTarget
      ? {
          id: dockTarget.listing.id,
          title: dockTarget.listing.title,
          price: dockTarget.listing.price,
          primaryImageUrl: dockTarget.listing.imageUrl,
        }
      : undefined);

  return (
    <>
      <div
        data-minimized={minimized}
        className={`tm-chat-dock fixed bottom-4 right-4 z-50 overflow-visible ${
          minimized
            ? "group h-14 w-14 rounded-full"
            : "w-[min(390px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white shadow-xl"
        }`}
        onPointerDown={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(
              'button[aria-label="Thu nhỏ"], button[aria-label="Mở rộng"], button[aria-label="Đóng"]',
            )
          ) {
            return;
          }
          engageRead();
        }}
      >
        {/* Lúc thu nhỏ chỉ còn ảnh đại diện tròn như bong bóng chat, bấm để mở lại. */}
        {minimized && (
          <>
            <button
              type="button"
              onClick={toggleMinimized}
              aria-label="Mở rộng"
              title={partnerName}
              className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-slate-200 transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/40"
            >
              <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-cyan-50 text-base font-semibold text-cyan-700">
                {partnerAvatar ? (
                  <img src={partnerAvatar} alt="" className="h-full w-full object-cover" />
                ) : (
                  partnerName.charAt(0).toUpperCase()
                )}
              </span>
              {partner?.online && (
                <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-status-success-light" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                stopTyping(conversationId);
                if (dockTarget) closeDock();
                else dismissIncomingMessage();
              }}
              aria-label="Đóng"
              title="Đóng"
              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-slate-700 text-white opacity-0 shadow transition-opacity hover:bg-slate-900 focus-visible:opacity-100 group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </>
        )}

        {!minimized && (
        <div className="flex items-center gap-3 rounded-t-2xl bg-cyan-700 px-4 py-3 text-white">
          <div className="relative">
            <ChatAvatar name={partnerName} image={partnerAvatar} small />
            {partner?.online && (
              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-cyan-700 bg-status-success-light" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{partnerName}</p>
            <p className="flex items-center gap-1 text-xs text-cyan-100">
              <Circle
                className={`h-2 w-2 ${partner?.online ? "fill-status-success-light text-status-success" : "text-cyan-200"}`}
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
            onClick={toggleMinimized}
            aria-label="Thu nhỏ"
            title="Thu nhỏ"
            className="rounded-full p-1.5 hover:bg-cyan-600"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              stopTyping(conversationId);
              if (dockTarget) closeDock();
              else dismissIncomingMessage();
            }}
            aria-label="Đóng"
            className="rounded-full p-1.5 hover:bg-cyan-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        )}

        {!minimized && (
          <>
            {listing && (
              <Link
                href={`/listings/${listing.id}`}
                className="flex gap-3 border-b border-slate-100 bg-slate-50 p-3 hover:bg-slate-100"
              >
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-white">
                  {listing.primaryImageUrl ? (
                    <img
                      src={listing.primaryImageUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="m-3 h-6 w-6 text-slate-300" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-xs font-medium text-slate-800">
                    {listing.title}
                  </p>
                  <p className="tm-price mt-1 text-xs font-semibold">
                    {formatPrice(listing.price)}
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              </Link>
            )}
            <div
              ref={messagesContainerRef}
              onScroll={handleMessagesScroll}
              className="flex h-72 flex-col gap-3 overflow-y-auto bg-slate-50/40 p-3"
            >
              {!loading && loadingOlderMessages && (
                <div
                  className="flex justify-center text-slate-500"
                  role="status"
                >
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span className="sr-only">Đang tải tin nhắn cũ</span>
                </div>
              )}
              {!loading && hasOlderMessages && !loadingOlderMessages && (
                <p className="text-center text-xs text-slate-400">
                  Kéo lên để xem tin nhắn cũ
                </p>
              )}
              {loading ? (
                <LoadingState className="flex-1 py-0" />
              ) : messages.length === 0 ? (
                <EmptyState className="text-xs">Hãy gửi lời chào để bắt đầu.</EmptyState>
              ) : (
                messages.map((message) => {
                  const mine = message.senderId === user.id;
                  return (
                    <div
                      key={message.id}
                      className={`flex items-start gap-2 ${mine ? "justify-end" : ""}`}
                    >
                      {!mine && (
                        <span className="mt-1">
                          <ChatAvatar
                            name={message.senderName}
                            image={message.senderAvatarUrl}
                            small
                          />
                        </span>
                      )}
                      <div className="max-w-[78%]">
                        <ChatMessageBubble
                          compact
                          message={message}
                          mine={mine}
                          currentUserId={user.id}
                          listing={listing}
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
                <TypingIndicator name={partnerName} avatar={partnerAvatar} />
              )}
            </div>
            {error && (
              <p className="border-t border-status-warning-border bg-status-warning-soft px-3 py-2 text-xs text-status-warning">
                {error}
              </p>
            )}
            <ChatComposer
              compact
              input={input}
              onInputChange={handleInputChange}
              onSend={handleSend}
              sending={sending}
              uploads={uploads}
              uploading={uploading}
              onUpload={handleUpload}
              onRemoveUpload={removeUpload}
              fileInputRef={fileInputRef}
              replyTo={replyTo}
              onCancelReply={() => setReplyTo(null)}
              onFocus={engageRead}
            />
          </>
        )}
      </div>

      {forwarding && (
        <Modal
          open
          onCancel={() => setForwarding(null)}
          title="Chuyển tiếp đến"
          footer={null}
          width={384}
          centered
          styles={{ body: { padding: 0 } }}
        >
            <div className="max-h-80 overflow-y-auto">
              {forwardTargets.map((target) => (
                <Button
                  key={target.id}
                  type="text"
                  block
                  onClick={() => void handleForward(target)}
                  className="!h-auto !justify-start !gap-3 !rounded-none !border-b !border-slate-50 !p-3 !text-left !font-normal hover:!bg-slate-50"
                >
                  <ChatAvatar
                    name={target.partner?.fullName}
                    image={target.partner?.avatarUrl}
                    small
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {target.partner?.fullName || "Người dùng"}
                    </p>
                    {target.listing && (
                      <p className="truncate text-xs text-slate-500">
                        {target.listing.title}
                      </p>
                    )}
                  </div>
                </Button>
              ))}
            </div>
        </Modal>
      )}
    </>
  );
}
