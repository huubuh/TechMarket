import type { FocusEventHandler, FormEventHandler, RefObject } from 'react';
import { Loader2, Paperclip, Send, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import PendingAttachments from '@/features/chat/components/PendingAttachments';
import type { ChatAttachmentUpload, Message } from '@/features/chat/types';
import { cn } from '@/lib/utils';

interface ChatComposerProps {
  input: string;
  onInputChange: (value: string) => void;
  onSend: FormEventHandler<HTMLFormElement>;
  sending: boolean;
  uploads: ChatAttachmentUpload[];
  uploading: boolean;
  onUpload: (file: File) => void;
  onRemoveUpload: (token: string) => void;
  fileInputRef: RefObject<HTMLInputElement | null>;
  replyTo: Message | null;
  onCancelReply: () => void;
  onFocus?: FocusEventHandler<HTMLTextAreaElement>;
  compact?: boolean;
}

export default function ChatComposer({
  input, onInputChange, onSend, sending, uploads, uploading, onUpload,
  onRemoveUpload, fileInputRef, replyTo, onCancelReply, onFocus, compact = false,
}: ChatComposerProps) {
  const canSend = !sending && Boolean(input.trim() || uploads.length);

  return (
    <>
      {replyTo && (
        <div className="flex items-center gap-3 border-t border-slate-100 bg-cyan-50 px-3 py-2 text-xs">
          <div className="min-w-0 flex-1 border-l-2 border-cyan-500 pl-2">
            <p className="font-semibold text-cyan-800">Đang trả lời tin nhắn</p>
            <p className="truncate text-slate-600">{replyTo.content || '[Tệp đính kèm]'}</p>
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={onCancelReply} aria-label="Hủy trả lời" className="h-7 w-7 rounded-full">
            <X />
          </Button>
        </div>
      )}
      <PendingAttachments uploads={uploads} onRemove={onRemoveUpload} />
      <form
        onSubmit={(event) => {
          if (!canSend) {
            event.preventDefault();
            return;
          }
          onSend(event);
        }}
        className={cn('flex items-end gap-2 border-t border-slate-100 bg-white p-3', compact && 'rounded-b-2xl')}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*,application/pdf,text/plain,application/zip,.docx,.xlsx"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void onUpload(file);
            event.currentTarget.value = '';
          }}
        />
        <Button type="button" variant="ghost" size="icon" onClick={() => fileInputRef.current?.click()}
          disabled={uploading || uploads.length >= 5} aria-label="Đính kèm ảnh, video hoặc tệp">
          {uploading ? <Loader2 className="animate-spin" /> : <Paperclip />}
        </Button>
        <Textarea
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          onFocus={onFocus}
          rows={1}
          aria-label="Tin nhắn"
          placeholder="Nhập tin nhắn..."
          className={cn('min-w-0 flex-1 resize-none rounded-xl bg-slate-50', compact ? 'min-h-9 py-2' : 'min-h-11 py-2.5')}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (canSend) event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <Button type="submit" disabled={!canSend} aria-label="Gửi" size={compact ? 'icon' : 'default'}
          className={cn('shrink-0 rounded-xl', !compact && 'h-11')}>
          <Send />
          {!compact && <span className="hidden sm:inline">Gửi</span>}
        </Button>
      </form>
    </>
  );
}
