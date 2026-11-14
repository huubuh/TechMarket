import type { Dispatch, FormEventHandler, RefObject, SetStateAction } from 'react';
import { ArrowLeft, Circle, Image as ImageIcon, Loader2, Menu, MessageCircle, Paperclip, Send, Tag, X } from 'lucide-react';
import Link from '@/components/ui/Link';
import ChatAvatar from '@/features/chat/components/ChatAvatar';
import ChatMessageBubble from '@/features/chat/components/ChatMessageBubble';
import PendingAttachments from '@/features/chat/components/PendingAttachments';
import TypingIndicator from '@/features/chat/components/TypingIndicator';
import type { ChatAttachmentUpload, Conversation, Message } from '@/features/chat/types';
import { formatLastSeen } from '@/features/chat/utils/chatFormatters';
import { formatPrice } from '@/lib/format';

interface ChatPanelProps {
  conversation: Conversation | null;
  messages: Message[];
  currentUserId?: string;
  mobileView: 'list' | 'chat';
  typing: boolean;
  loadingMessages: boolean;
  loadingOlderMessages: boolean;
  hasOlderMessages: boolean;
  messagesContainerRef: RefObject<HTMLDivElement | null>;
  onMessagesScroll: () => void;
  onBackToList: () => void;
  onToggleDetails: () => void;
  replyTo: Message | null;
  onReplyChange: Dispatch<SetStateAction<Message | null>>;
  uploads: ChatAttachmentUpload[];
  onRemoveUpload: (token: string) => void;
  onSend: FormEventHandler<HTMLFormElement>;
  fileInputRef: RefObject<HTMLInputElement | null>;
  uploading: boolean;
  onUpload: (file: File) => void;
  input: string;
  onInputChange: (value: string) => void;
  sending: boolean;
  onForward: (message: Message) => void;
  onReaction: (message: Message, emoji: string) => void;
  onRecall: (message: Message) => void;
  recallingMessageId: string | null;
}

export default function ChatPanel({
  conversation,
  messages,
  currentUserId,
  mobileView,
  typing,
  loadingMessages,
  loadingOlderMessages,
  hasOlderMessages,
  messagesContainerRef,
  onMessagesScroll,
  onBackToList,
  onToggleDetails,
  replyTo,
  onReplyChange,
  uploads,
  onRemoveUpload,
  onSend,
  fileInputRef,
  uploading,
  onUpload,
  input,
  onInputChange,
  sending,
  onForward,
  onReaction,
  onRecall,
  recallingMessageId,
}: ChatPanelProps) {
  const partner = conversation?.partner;
  const listing = conversation?.listing;

  return (
    <section
      className={`${mobileView === 'list' ? 'hidden' : 'flex'} min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:flex`}
    >
      {conversation ? (
        <>
          <div className="flex h-16 items-center gap-3 border-b border-slate-100 px-4">
            <button
              type="button"
              onClick={onBackToList}
              aria-label="Mở danh sách hội thoại"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 md:hidden"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div className="relative">
              <ChatAvatar name={partner?.fullName} image={partner?.avatarUrl} small />
              {partner?.online && (
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-status-success-light" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-sm font-semibold text-slate-900">
                {partner?.fullName || 'Đang trao đổi'}
              </h2>
              <p className={`flex items-center gap-1 text-xs ${typing ? 'font-medium text-cyan-600' : 'text-slate-500'}`}>
                <Circle className={`h-2 w-2 ${partner?.online ? 'fill-status-success-light text-status-success' : 'text-slate-300'}`} />
                {typing ? 'Đang nhập...' : partner?.online ? 'Đang hoạt động' : formatLastSeen(partner?.lastSeenAt)}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDetails}
              aria-label="Thông tin hội thoại"
              className="hidden rounded-lg bg-white p-2 text-slate-700 transition hover:text-slate-950 md:inline-flex"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          {listing && (
            <Link href={`/listings/${listing.id}`} className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-2.5">
              <div className="h-10 w-10 overflow-hidden rounded-lg bg-white">
                {listing.primaryImageUrl ? (
                  <img src={listing.primaryImageUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <ImageIcon className="m-2 h-6 w-6 text-slate-300" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-slate-800">{listing.title}</p>
                <p className="tm-price text-xs font-semibold">{formatPrice(listing.price)}</p>
              </div>
              <Tag className="h-4 w-4 text-slate-400" />
            </Link>
          )}

          <div
            ref={messagesContainerRef}
            onScroll={onMessagesScroll}
            className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/70 p-4"
          >
            {!loadingMessages && loadingOlderMessages && (
              <div className="flex justify-center text-slate-500" role="status">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="sr-only">Đang tải tin nhắn cũ</span>
              </div>
            )}
            {!loadingMessages && hasOlderMessages && !loadingOlderMessages && (
              <p className="text-center text-xs text-slate-400">Kéo lên để xem tin nhắn cũ</p>
            )}
            {loadingMessages ? (
              <div className="flex items-center justify-center py-12 text-sm text-slate-500">
                <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Đang tải tin nhắn...
              </div>
            ) : messages.length === 0 ? (
              <p className="py-12 text-center text-sm text-slate-500">Hãy gửi lời chào để bắt đầu trao đổi.</p>
            ) : (
              messages.map((message) => {
                const mine = message.senderId === currentUserId;
                return (
                  <div key={message.id} className={`flex items-start gap-2 ${mine ? 'justify-end' : ''}`}>
                    {!mine && (
                      <span className="mt-1">
                        <ChatAvatar name={message.senderName} image={message.senderAvatarUrl} small />
                      </span>
                    )}
                    <div className="max-w-[78%]">
                      <ChatMessageBubble
                        message={message}
                        mine={mine}
                        currentUserId={currentUserId || ''}
                        listing={listing}
                        showReplySource={Boolean(message.replyTo)}
                        onReply={onReplyChange}
                        onForward={onForward}
                        onReact={(item, emoji) => { void onReaction(item, emoji); }}
                        onRecall={onRecall}
                        recalling={recallingMessageId === message.id}
                      />
                    </div>
                  </div>
                );
              })
            )}
            {typing && <TypingIndicator name={partner?.fullName} avatar={partner?.avatarUrl} />}
          </div>

          {replyTo && (
            <div className="flex items-center gap-3 border-t border-slate-100 bg-cyan-50/60 px-4 py-2 text-xs">
              <div className="min-w-0 flex-1 border-l-2 border-cyan-500 pl-2">
                <p className="font-semibold text-cyan-800">Đang trả lời tin nhắn</p>
                <p className="truncate text-slate-600">{replyTo.content || '[Tệp đính kèm]'}</p>
              </div>
              <button
                type="button"
                onClick={() => onReplyChange(null)}
                aria-label="Hủy trả lời"
                className="rounded-full p-1 text-slate-500 hover:bg-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
          <PendingAttachments uploads={uploads} onRemove={onRemoveUpload} />
          <form onSubmit={onSend} className="flex items-end gap-2 border-t border-slate-100 bg-white p-3">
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
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading || uploads.length >= 5}
              aria-label="Đính kèm ảnh, video hoặc tệp"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Paperclip className="h-4 w-4" />}
            </button>
            <textarea
              value={input}
              onChange={(event) => onInputChange(event.target.value)}
              rows={1}
              placeholder="Nhập tin nhắn..."
              className="min-h-11 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-cyan-400 focus:bg-white"
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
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
  );
}
