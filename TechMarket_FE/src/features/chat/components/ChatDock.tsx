import { useEffect, useRef, useState } from "react";
import {
  Circle,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Minus,
  Paperclip,
  Send,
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
import PendingAttachments from "./PendingAttachments";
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
        className="fixed bottom-4 right-4 z-50 w-[min(390px,calc(100vw-2rem))] overflow-visible rounded-2xl border border-slate-200 bg-white shadow-xl"
        onPointerDown={(event) => {
          if (
            event.target instanceof Element &&
            event.target.closest(
              'button[aria-label="Thu nhỏ"], button[aria-label="Đóng"]',
            )
          ) {
            return;
          }
          engageRead();
        }}
      >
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
            className="rounded-lg p-1.5 hover:bg-cyan-600"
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
            className="rounded-lg p-1.5 hover:bg-cyan-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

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
                <div className="flex flex-1 items-center justify-center text-sm text-slate-500">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Đang tải...
                </div>
              ) : messages.length === 0 ? (
                <p className="py-12 text-center text-xs text-slate-500">
                  Hãy gửi lời chào để bắt đầu.
                </p>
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
            {replyTo && (
              <div className="flex items-center gap-2 border-t border-slate-100 bg-cyan-50 px-3 py-2 text-xs">
                <div className="min-w-0 flex-1 border-l-2 border-cyan-500 pl-2">
                  <p className="font-semibold text-cyan-800">
                    Đang trả lời tin nhắn
                  </p>
                  <p className="truncate text-slate-500">
                    {replyTo.content || "[Tệp đính kèm]"}
                  </p>
                </div>
                <button type="button" onClick={() => setReplyTo(null)}>
                  <X className="h-4 w-4 text-slate-500" />
                </button>
              </div>
            )}
            <PendingAttachments uploads={uploads} onRemove={removeUpload} />
            <form
              onSubmit={handleSend}
              className="flex items-end gap-2 rounded-b-2xl border-t border-slate-100 bg-white p-3"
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
                onFocus={engageRead}
                onChange={(event) => handleInputChange(event.target.value)}
                rows={1}
                placeholder="Nhập tin nhắn..."
                className="min-h-9 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-cyan-400"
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
                aria-label="Gửi"
                className="rounded-xl bg-cyan-600 p-2.5 text-white hover:bg-cyan-700 disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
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
