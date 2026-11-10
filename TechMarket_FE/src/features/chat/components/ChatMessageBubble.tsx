import { createPortal } from "react-dom";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  Copy,
  FileText,
  Forward,
  MoreVertical,
  Reply,
  RotateCcw,
  Smile,
} from "lucide-react";
import Link from "@/components/ui/Link";
import type { ListingSummary, Message, MessageOrder } from "@/features/chat/types";
import OfferMessageCard from "@/features/offer/components/OfferMessageCard";

const REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "😡"] as const;

function formatTime(value?: string) {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function ReplyMeta({
  message,
  mine,
  currentUserId,
}: {
  message: Message;
  mine: boolean;
  currentUserId: string;
}) {
  if (!message.replyTo) return null;

  const repliedToCurrentUser = message.replyTo.senderId === currentUserId;
  const label = mine
    ? repliedToCurrentUser
      ? "Bạn đã trả lời chính mình"
      : "Bạn đã trả lời tin nhắn"
    : repliedToCurrentUser
      ? "Đã trả lời bạn"
      : "Đã trả lời tin nhắn";

  return (
    <div
      className={`mb-1 flex items-center gap-1 text-xs font-medium text-slate-500 ${
        mine ? "justify-end" : ""
      }`}
    >
      <Reply className="h-3 w-3" />
      <span>{label}</span>
    </div>
  );
}

function ReplySource({
  message,
  mine,
  currentUserId,
}: {
  message: Message;
  mine: boolean;
  currentUserId: string;
}) {
  if (!message.replyTo) return null;

  const repliedMessageIsMine = message.replyTo.senderId === currentUserId;

  return (
    <div className={`-mb-3 flex ${mine ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl border px-3 pb-5 pt-2 text-left text-sm leading-6 ${
          repliedMessageIsMine
            ? "border-cyan-600 bg-cyan-600 text-white"
            : "border-slate-200 bg-slate-100 text-slate-800"
        }`}
      >
        <p className="truncate">{message.replyTo.contentPreview}</p>
      </div>
    </div>
  );
}

// Mở đơn theo vai trò của người xem.
function orderUrl(order: MessageOrder, currentUserId: string) {
  return order.buyerId === currentUserId
    ? `/my/orders?orderId=${order.orderId}`
    : `/my/sales?scope=${order.listingScope}&orderId=${order.orderId}`;
}

function MessageContent({ message, currentUserId }: { message: Message; currentUserId: string }) {
  if (message.type === "SYSTEM") {
    return (
      <p className="italic text-slate-500">
        {message.content || "Tin nhắn đã được thu hồi"}
        {message.order && (
          <Link
            href={orderUrl(message.order, currentUserId)}
            className="ml-1.5 font-medium not-italic text-cyan-700 hover:underline"
          >
            Xem đơn
          </Link>
        )}
      </p>
    );
  }

  return (
    <>
      {message.forwardedFrom && (
        <p className="mb-1 flex items-center gap-1 text-xs font-medium opacity-75">
          <Forward className="h-3 w-3" /> Đã chuyển tiếp
        </p>
      )}
      {message.content && (
        <p className="whitespace-pre-wrap break-words">{message.content}</p>
      )}
      {message.attachments?.map((attachment) => {
        const isImage = attachment.mimeType.startsWith("image/");
        const isVideo = attachment.mimeType.startsWith("video/");

        if (isImage) {
          return (
            <a
              key={attachment.id ?? attachment.url}
              href={attachment.url}
              target="_blank"
              rel="noreferrer"
              className="mt-2 first:mt-0 block overflow-hidden rounded-xl"
            >
              <img
                src={attachment.url}
                alt={attachment.originalName}
                className="max-h-56 max-w-full object-cover"
              />
            </a>
          );
        }

        if (isVideo) {
          return (
            <div
              key={attachment.id ?? attachment.url}
              className="mt-2 max-w-full overflow-hidden rounded-xl bg-slate-950/10"
              >
                <video
                  src={attachment.url}
                controls
                playsInline
                preload="metadata"
                className="max-h-80 w-full max-w-[min(28rem,75vw)]"
                  aria-label={attachment.originalName}
                />
            </div>
          );
        }

        return (
          <a
            key={attachment.id ?? attachment.url}
            href={attachment.url}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center gap-2 rounded-lg bg-slate-950/5 px-2 py-1.5 text-xs underline"
          >
            <FileText className="h-4 w-4 shrink-0" />
            {attachment.originalName}
          </a>
        );
      })}
    </>
  );
}

interface ChatMessageBubbleProps {
  message: Message;
  mine: boolean;
  currentUserId: string;
  listing?: ListingSummary;
  showReplySource?: boolean;
  compact?: boolean;
  onReply: (message: Message) => void;
  onForward: (message: Message) => void;
  onReact: (message: Message, emoji: string) => void;
  onRecall: (message: Message) => void;
  recalling?: boolean;
}

export default function ChatMessageBubble({
  message,
  mine,
  currentUserId,
  listing,
  showReplySource = false,
  compact = false,
  onReply,
  onForward,
  onReact,
  onRecall,
  recalling = false,
}: ChatMessageBubbleProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const actionAreaRef = useRef<HTMLDivElement | null>(null);
  const popupRef = useRef<HTMLDivElement | null>(null);
  const [menuPosition, setMenuPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);

  useEffect(() => {
    if (!menuOpen && !reactionsOpen) return;

    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!(event.target instanceof Node)) return;
      if (
        actionAreaRef.current?.contains(event.target) ||
        popupRef.current?.contains(event.target)
      ) {
        return;
      }
      setMenuOpen(false);
      setReactionsOpen(false);
    };

    document.addEventListener("pointerdown", closeOnOutsidePointer);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointer);
  }, [menuOpen, reactionsOpen]);

  useLayoutEffect(() => {
    if (!menuOpen) {
      setMenuPosition(null);
      return;
    }

    const updateMenuPosition = () => {
      const anchor = actionAreaRef.current;
      if (!anchor) return;

      const anchorRect = anchor.getBoundingClientRect();
      const menuWidth = 176;
      const menuHeight = mine ? 152 : 116;
      const copyRowCenterOffset = 58;
      const gap = 4;
      const viewportPadding = 8;
      const fitsRight =
        anchorRect.right + gap + menuWidth <=
        window.innerWidth - viewportPadding;
      const left = fitsRight
        ? anchorRect.right + gap
        : Math.max(viewportPadding, anchorRect.left - menuWidth - gap);
      const preferredTop =
        anchorRect.top + anchorRect.height / 2 - copyRowCenterOffset;
      const top = Math.max(
        viewportPadding,
        Math.min(
          preferredTop,
          window.innerHeight - menuHeight - viewportPadding,
        ),
      );

      setMenuPosition((current) =>
        current?.top === top && current.left === left ? current : { top, left },
      );
    };

    updateMenuPosition();
    window.addEventListener("resize", updateMenuPosition);
    document.addEventListener("scroll", updateMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateMenuPosition);
      document.removeEventListener("scroll", updateMenuPosition, true);
    };
  }, [menuOpen, mine]);

  // Thẻ đề nghị giá thay cho bong bóng tin nhắn, không có menu thao tác.
  if (message.type === "OFFER" && message.offer) {
    return (
      <div className={mine ? "text-right" : ""}>
        <div className="inline-block">
          <OfferMessageCard
            offer={message.offer}
            senderName={message.senderName}
            mine={mine}
            listing={listing}
          />
        </div>
        <p className="mt-1 text-xs text-slate-400">{formatTime(message.createdAt)}</p>
      </div>
    );
  }

  const visualOnly =
    !message.content?.trim() &&
    !message.forwardedFrom &&
    !message.replyTo &&
    Boolean(message.attachments?.length) &&
    message.attachments!.every(
      (attachment) =>
        attachment.mimeType.startsWith("image/") ||
        attachment.mimeType.startsWith("video/"),
    );
  const paddingClass = compact ? "px-3 py-2" : "px-3.5 py-2.5";
  const recalled = message.type === "SYSTEM";
  const bubbleClass = recalled
    ? `relative inline-block max-w-full rounded-2xl border border-slate-200 bg-slate-100 text-left text-sm leading-6 text-slate-500 ${paddingClass}`
    : visualOnly
      ? "relative inline-block max-w-full text-left text-sm leading-6"
      : `relative inline-block max-w-full rounded-2xl text-left text-sm leading-6 ${paddingClass} ${showReplySource ? "z-10" : ""} ${mine ? "rounded-br-md bg-cyan-600 text-white" : "rounded-bl-md border border-slate-200 bg-slate-100 text-slate-800"}`;

  const copyMessage = () => {
    if (message.content) void navigator.clipboard?.writeText(message.content);
    setMenuOpen(false);
  };

  return (
    <div className={`group relative ${mine ? "text-right" : ""}`}>
      <ReplyMeta message={message} mine={mine} currentUserId={currentUserId} />
      {showReplySource && (
        <ReplySource
          message={message}
          mine={mine}
          currentUserId={currentUserId}
        />
      )}
      <div className={bubbleClass}>
        <MessageContent message={message} currentUserId={currentUserId} />

        {!recalled && (
          <div
            ref={actionAreaRef}
            className={`absolute top-1/2 z-20 flex -translate-y-1/2 items-center rounded-full border border-slate-200 bg-white p-0.5 text-slate-600 shadow-sm transition ${menuOpen || reactionsOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"} group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 ${mine ? "right-full mr-1" : "left-full ml-1"}`}
          >
            <button
              type="button"
              onClick={() => {
                setReactionsOpen((open) => !open);
                setMenuOpen(false);
              }}
              aria-label="Thả biểu cảm"
              className="rounded-full p-1.5 hover:bg-slate-100"
            >
              <Smile className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen((open) => !open);
                setReactionsOpen(false);
              }}
              aria-label="Tùy chọn tin nhắn"
              className="rounded-full p-1.5 hover:bg-slate-100"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
          </div>
        )}

        {!recalled &&
          menuOpen &&
          menuPosition &&
          createPortal(
            <div
              ref={popupRef}
              className="fixed z-[1000] w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left text-sm text-slate-800 shadow-xl"
              style={{ top: menuPosition.top, left: menuPosition.left }}
            >
              <button
                type="button"
                onClick={() => {
                  onReply(message);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50"
              >
                <Reply className="h-4 w-4" />
                Trả lời
              </button>
              <button
                type="button"
                onClick={copyMessage}
                disabled={!message.content}
                className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 disabled:opacity-40"
              >
                <Copy className="h-4 w-4" />
                Sao chép
              </button>
              <button
                type="button"
                onClick={() => {
                  onForward(message);
                  setMenuOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50"
              >
                <Forward className="h-4 w-4" />
                Chuyển tiếp
              </button>
              {mine && (
                <button
                  type="button"
                  disabled={recalling}
                  onClick={() => {
                    onRecall(message);
                    setMenuOpen(false);
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Thu hồi
                </button>
              )}
            </div>,
            document.body,
          )}

        {!recalled && reactionsOpen && (
          <div
            ref={popupRef}
            className={`absolute bottom-full z-30 mb-1 flex rounded-full border border-slate-200 bg-white p-1 shadow-lg ${mine ? "right-0" : "left-0"}`}
          >
            {REACTIONS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  onReact(message, emoji);
                  setReactionsOpen(false);
                }}
                className="rounded-full p-1 text-lg leading-none hover:bg-slate-100"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>

      {message.reactions?.length > 0 && (
        <div
          className={`relative z-10 -mt-1 flex flex-wrap gap-1 ${mine ? "justify-end pr-1" : "justify-start pl-1"}`}
        >
          {message.reactions.map((reaction) => (
            <button
              key={reaction.emoji}
              type="button"
              onClick={() => onReact(message, reaction.emoji)}
              className={`rounded-full border bg-white px-1.5 py-0.5 text-xs shadow-sm ${reaction.userIds.includes(currentUserId) ? "border-cyan-400 text-cyan-700" : "border-slate-200 text-slate-600"}`}
              title={`${reaction.userIds.length} người đã bày tỏ cảm xúc`}
            >
              {reaction.emoji} {reaction.userIds.length}
            </button>
          ))}
        </div>
      )}

      <div
        className={`mt-1 flex items-center gap-1 text-xs text-slate-400 ${mine ? "justify-end" : ""}`}
      >
        {formatTime(message.createdAt)}
        {mine &&
          (message.readByRecipient ? (
            <>
              <CheckCheck className="h-3.5 w-3.5 text-cyan-600" />
              <span>Đã xem</span>
            </>
          ) : (
            <>
              <Check className="h-3.5 w-3.5" />
              <span>Đã gửi</span>
            </>
          ))}
      </div>
    </div>
  );
}
