import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import type { Dispatch, FormEventHandler, RefObject, SetStateAction } from 'react';
import { ArrowLeft, Circle, Image as ImageIcon, Loader2, Menu, MessageCircle, Tag } from 'lucide-react';
import Link from '@/components/ui/Link';
import ChatAvatar from '@/features/chat/components/ChatAvatar';
import ChatMessageBubble from '@/features/chat/components/ChatMessageBubble';
import ChatComposer from '@/features/chat/components/ChatComposer';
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
              <LoadingState label="Đang tải tin nhắn..." />
            ) : messages.length === 0 ? (
              <EmptyState>Hãy gửi lời chào để bắt đầu trao đổi.</EmptyState>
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

          <ChatComposer
            input={input}
            onInputChange={onInputChange}
            onSend={onSend}
            sending={sending}
            uploads={uploads}
            uploading={uploading}
            onUpload={onUpload}
            onRemoveUpload={onRemoveUpload}
            fileInputRef={fileInputRef}
            replyTo={replyTo}
            onCancelReply={() => onReplyChange(null)}
          />
        </>
      ) : (
        <EmptyState className="h-full p-8" icon={<MessageCircle className="h-10 w-10" />}>
          Chọn một cuộc trò chuyện để bắt đầu.
        </EmptyState>
      )}
    </section>
  );
}
