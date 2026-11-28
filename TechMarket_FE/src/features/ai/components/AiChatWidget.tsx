import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { skipToken, useQuery } from "@tanstack/react-query";
import {
  History,
  Mic,
  Send,
  Sparkles,
  Square,
  SquarePen,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/features/auth/authStore";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import { cn } from "@/lib/utils";
import { useAiChat } from "../hooks/useAiChat";
import { useSpeechInput } from "../hooks/useSpeechInput";
import AiChatMessages from "./AiChatMessages";
import AiChatHistory from "./AiChatHistory";
import AiStarterSuggestions from "./AiStarterSuggestions";
import AiViewedWelcome from "./AiViewedWelcome";

const ICON_BUTTON =
  "shrink-0 rounded-lg p-2 text-black transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30 disabled:opacity-50";

// Trợ lý build cấu hình: nút mở ở góc phải và khung chat nổi.
export default function AiChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [unread, setUnread] = useState(0);
  const [showHistory, setShowHistory] = useState(false);
  const openRef = useRef(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const chat = useAiChat();
  const speech = useSpeechInput(setInput);
  const { cancel: cancelSpeech } = speech;

  const { pathname } = useLocation();
  const viewedListingId = pathname.match(/^\/listings\/([0-9a-f-]{36})$/i)?.[1];
  // Lấy tin đang xem từ dữ liệu trang chi tiết đã tải, không gọi thêm API.
  const { data: viewedListing } = useQuery<{
    title?: string;
    category?: { slug?: string };
  }>({
    queryKey: listingQueryKeys.detail(viewedListingId ?? ""),
    queryFn: skipToken,
  });
  const viewed =
    viewedListingId && viewedListing?.title && viewedListing.category?.slug
      ? {
          title: viewedListing.title,
          categorySlug: viewedListing.category.slug,
        }
      : undefined;

  const user = useAuthStore((state) => state.user);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const openPanel = useCallback(() => {
    openRef.current = true;
    setOpen(true);
    setUnread(0);
  }, []);

  useEffect(() => {
    const onExternalOpen = (event: Event) => {
      const detail = (event as CustomEvent<{ prompt?: string }>).detail;
      openPanel();
      if (detail?.prompt) {
        setInput(detail.prompt);
      }
    };
    window.addEventListener("techmarket:open-ai-assistant", onExternalOpen);
    return () => window.removeEventListener("techmarket:open-ai-assistant", onExternalOpen);
  }, [openPanel]);

  const closePanel = useCallback(() => {
    openRef.current = false;
    setOpen(false);
    cancelSpeech();
    requestAnimationFrame(() => triggerRef.current?.focus());
  }, [cancelSpeech]);

  useEffect(() => {
    if (!open) return;
    // Chỉ đóng khi đang thao tác trong khung trợ lý
    const onEscape = (event: KeyboardEvent) => {
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        (showHistory && user)
      )
        return;
      if (panelRef.current?.contains(document.activeElement)) closePanel();
    };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open, closePanel, showHistory, user]);

  const send = (text: string) => {
    setShowHistory(false);
    void chat.send(text, viewedListingId).then((answered) => {
      if (answered && !openRef.current) setUnread((count) => count + 1);
    });
  };

  const submit = () => {
    if (!input.trim() || chat.loading || (showHistory && user)) return;
    speech.cancel();
    send(input);
    setInput("");
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openPanel}
        aria-label="Mở Mortal"
        aria-expanded={open}
        aria-controls="techmarket-ai-panel"
        className={cn(
          "tm-ai-trigger fixed bottom-4 right-4 z-50 flex h-12 items-center gap-2 rounded-full bg-ai-button pl-4 pr-5 text-sm font-semibold text-ai-accent shadow-sm transition-colors hover:bg-ai-button-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ai-accent/30",
          open && "invisible pointer-events-none",
        )}
      >
        <Sparkles className="w-4 h-4 text-ai-accent" />
        Mortal
        {unread > 0 && (
          <span className="absolute flex items-center justify-center h-5 px-1 text-xs font-bold text-white rounded-full -right-1 -top-1 min-w-5 bg-status-danger ring-2 ring-white">
            {unread}
          </span>
        )}
      </button>
      {open && (
        <button
          type="button"
          aria-label="Đóng khung trợ lý"
          tabIndex={-1}
          onClick={closePanel}
          className="fixed inset-0 z-50 bg-slate-900/30 xl:hidden"
        />
      )}
      <section
        ref={panelRef}
        id="techmarket-ai-panel"
        data-open={open}
        inert={!open}
        aria-hidden={!open}
        aria-label="Trợ lý build cấu hình"
        className={cn(
          "tm-ai-panel fixed inset-y-0 right-0 z-50 flex h-dvh w-full min-w-0 flex-col overflow-hidden border-l border-ai-border bg-ai-surface shadow-xl transition-transform duration-300 ease-out sm:w-96",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        <header className="flex items-center w-full min-w-0 gap-2 px-6 py-4 min-h-20 shrink-0 bg-ai-surface">
          <span className="flex items-center justify-center w-5 h-5 shrink-0 text-ai-accent">
            <Sparkles className="w-5 h-5" />
          </span>
          <div className="flex-1 min-w-0">
            <p
              className="text-lg font-semibold truncate text-ai-accent"
              title="Mortal"
            >
              Mortal
            </p>
          </div>
          {user && (
            <button
              type="button"
              aria-label="Lịch sử trò chuyện"
              aria-haspopup="dialog"
              title="Lịch sử trò chuyện"
              className={ICON_BUTTON}
              disabled={chat.loading}
              onClick={() => {
                setShowHistory(true);
                void chat.fetchHistory();
              }}
            >
              <History className="w-4 h-4" strokeWidth={2.5} />
            </button>
          )}
          {(chat.messages.length > 0 || showHistory) && (
            <button
              type="button"
              onClick={() => {
                chat.reset();
                setShowHistory(false);
              }}
              aria-label="Cuộc trò chuyện mới"
              title="Cuộc trò chuyện mới"
              className={ICON_BUTTON}
            >
              <SquarePen className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={closePanel}
            aria-label="Đóng"
            title="Đóng"
            className={ICON_BUTTON}
          >
            <X className="w-4 h-4" strokeWidth={2.5} />
          </button>
        </header>

        {chat.messages.length === 0 ? (
          <div className="flex-1 min-h-0" />
        ) : (
          <AiChatMessages
            messages={chat.messages}
            loading={chat.loading}
            onSend={send}
            active={open}
          />
        )}

        {chat.messages.length === 0 &&
          (viewed ? (
            <AiViewedWelcome categorySlug={viewed.categorySlug} onSend={send} />
          ) : (
            <AiStarterSuggestions onSend={send} />
          ))}

        {speech.error && (
          <p
            role="status"
            className="mx-6 mt-3 text-xs shrink-0 text-slate-500"
          >
            {speech.error}
          </p>
        )}

        <form
          onSubmit={(event) => {
            event.preventDefault();
            submit();
          }}
          className={cn(
            "mx-5 mb-[max(1.25rem,env(safe-area-inset-bottom))] mt-3 flex shrink-0 items-end gap-2 rounded-3xl border border-slate-200 bg-slate-100 p-2 transition-colors focus-within:border-ai-accent/40",
            speech.listening &&
              "border-ai-accent focus-within:border-ai-accent",
          )}
        >
          <Textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === "Enter" &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault();
                submit();
              }
            }}
            rows={1}
            maxLength={1000}
            disabled={showHistory && Boolean(user)}
            aria-label="Câu hỏi cho trợ lý"
            placeholder={
              speech.listening ? "Đang nghe, bạn nói đi…" : "Hỏi Mortal…"
            }
            className="field-sizing-content max-h-32 min-h-10 min-w-0 flex-1 resize-none rounded-2xl border-0 bg-transparent px-3 py-2.5 shadow-none focus-visible:ring-0"
          />
          {speech.supported && (
            <button
              type="button"
              onClick={() => speech.toggle(input)}
              disabled={showHistory && Boolean(user)}
              aria-label={speech.listening ? "Dừng nghe" : "Nói thay vì gõ"}
              aria-pressed={speech.listening}
              title={speech.listening ? "Dừng nghe" : "Nói thay vì gõ"}
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ai-accent/30 disabled:opacity-50",
                speech.listening &&
                  "bg-ai-accent text-white ring-4 ring-ai-accent/20 hover:bg-ai-accent/90",
              )}
            >
              {speech.listening ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Mic className="w-4 h-4" />
              )}
            </button>
          )}
          <Button
            type="submit"
            size="icon"
            disabled={
              !input.trim() || chat.loading || (showHistory && Boolean(user))
            }
            aria-label="Gửi"
            className="w-10 h-10 rounded-full shrink-0 bg-ai-accent hover:bg-ai-accent/90 focus-visible:ring-ai-accent/30 disabled:bg-ai-accent/10 disabled:text-ai-accent/40 disabled:opacity-100"
          >
            <Send />
          </Button>
        </form>
      </section>
      <AiChatHistory
        open={open && showHistory && Boolean(user)}
        chat={chat}
        onClose={() => setShowHistory(false)}
        onNew={() => {
          chat.reset();
          setShowHistory(false);
          setInput("");
        }}
      />
    </>
  );
}
