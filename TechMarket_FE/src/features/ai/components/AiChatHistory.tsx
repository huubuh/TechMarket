import { useEffect, useRef, useState } from "react";
import { ChevronRight, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useAiChat } from "../hooks/useAiChat";

interface Props {
  open: boolean;
  chat: ReturnType<typeof useAiChat>;
  onClose: () => void;
  onNew: () => void;
}

// Dialog native tạo lớp phủ riêng và giữ bàn phím bên trong khi đang mở.
export default function AiChatHistory({ open, chat, onClose, onNew }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const confirmRef = useRef<HTMLDialogElement>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const busy = chat.loading || chat.historyLoading || Boolean(chat.deletingId);
  const pending = chat.history.find((item) => item.id === pendingId);
  const confirmOpen = open && Boolean(pending);
  const close = () => { setPendingId(null); onClose(); };
  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  useEffect(() => {
    const dialog = confirmRef.current;
    if (confirmOpen && !dialog?.open) dialog?.showModal();
    if (!confirmOpen && dialog?.open) dialog.close();
  }, [confirmOpen]);

  return (
    <>
    <dialog ref={ref} aria-labelledby="ai-history-title"
      onCancel={(event) => { event.preventDefault(); close(); }}
      onPointerDown={(event) => {
        if (event.target !== event.currentTarget) return;
        const bounds = event.currentTarget.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom) close();
      }}
      className="tm-ai-history-dialog fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-none flex-col border-l border-ai-border bg-ai-surface p-0 text-slate-900 shadow-xl open:flex sm:w-96">
      <header className="flex min-h-20 w-full min-w-0 shrink-0 items-center justify-between border-b border-ai-border bg-ai-surface px-6 py-4">
        <h2 id="ai-history-title" className="text-base font-semibold">Lịch sử trò chuyện</h2>
        <button type="button" onClick={close} aria-label="Đóng lịch sử"
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30">
          <X className="h-5 w-5" />
        </button>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">
        <button type="button" disabled={Boolean(chat.deletingId)} onClick={() => { setPendingId(null); onNew(); }}
          className="mb-4 flex w-full items-center justify-between rounded-xl px-3 py-4 text-left text-sm font-semibold hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30">
          Bắt đầu cuộc trò chuyện mới <Plus className="h-5 w-5" />
        </button>
        {chat.historyLoading && <p role="status" className="text-sm text-slate-500">Đang tải lịch sử…</p>}
        {chat.historyError && <div role="alert" className="space-y-3 text-sm text-slate-600">
          <p>{chat.historyError}</p>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void chat.fetchHistory()}>Thử lại</Button>
        </div>}
        {!chat.historyLoading && !chat.historyError && chat.history.length === 0 &&
          <p className="px-3 text-sm text-slate-500">Bạn chưa có cuộc trò chuyện nào được lưu.</p>}
        {chat.history.map((item) => (
          <div key={item.id} className="group rounded-xl hover:bg-slate-100">
          <div className="flex items-center">
          <button type="button" disabled={busy}
            className="flex min-w-0 flex-1 items-center gap-3 rounded-xl px-3 py-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/30 disabled:opacity-50"
            onClick={() => void chat.openConversation(item.id).then((opened) => { if (opened) close(); })}>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{item.title || "Cuộc trò chuyện"}</span>
              {item.updatedAt && <span className="mt-1 block text-xs text-slate-500">
                {new Date(item.updatedAt).toLocaleString("vi-VN")}
              </span>}
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
          </button>
          <button type="button" disabled={busy} aria-label={`Xóa cuộc trò chuyện ${item.title || "không tên"}`}
            title="Xóa cuộc trò chuyện" onClick={() => setPendingId(item.id)}
            className="mr-2 shrink-0 rounded-lg p-2 text-slate-500 transition-opacity hover:bg-white hover:text-status-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-danger disabled:opacity-40 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100">
            <Trash2 className="h-4 w-4" />
          </button>
          </div>
          </div>
        ))}
        {chat.loading && <p role="status" className="px-3 py-3 text-sm text-slate-500">Đang mở cuộc trò chuyện…</p>}
      </div>
    </dialog>
    <dialog ref={confirmRef} aria-labelledby="ai-delete-title"
      onCancel={(event) => { event.preventDefault(); if (!busy) setPendingId(null); }}
      className="tm-ai-delete-dialog fixed inset-0 m-auto w-[calc(100%-2rem)] max-w-64 rounded-2xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
      <h2 id="ai-delete-title" className="text-sm font-medium">Xóa cuộc trò chuyện này?</h2>
      {chat.historyError && <p role="alert" className="mt-3 text-sm text-status-danger">{chat.historyError}</p>}
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={() => setPendingId(null)}>Hủy</Button>
        <Button variant="destructive" size="sm" disabled={busy || !pending}
          onClick={() => {
            if (pending) void chat.deleteConversation(pending.id).then((deleted) => { if (deleted) setPendingId(null); });
          }}>
          {chat.deletingId ? "Đang xóa…" : "Xóa"}
        </Button>
      </div>
    </dialog>
    </>
  );
}
