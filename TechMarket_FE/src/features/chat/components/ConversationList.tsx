import type { RefObject } from 'react';
import { Loader2, Search, Tag } from 'lucide-react';
import ChatAvatar from '@/features/chat/components/ChatAvatar';
import type { Conversation } from '@/features/chat/types';
import { formatTime } from '@/features/chat/utils/chatFormatters';

interface ConversationListProps {
  conversations: Conversation[];
  activeConversationId?: string;
  mobileView: 'list' | 'chat';
  keyword: string;
  onKeywordChange: (value: string) => void;
  loading: boolean;
  loadingMore: boolean;
  listRef: RefObject<HTMLDivElement | null>;
  onLoadMore: () => void;
  onSelect: (conversation: Conversation) => void;
}

export default function ConversationList({
  conversations,
  activeConversationId,
  mobileView,
  keyword,
  onKeywordChange,
  loading,
  loadingMore,
  listRef,
  onLoadMore,
  onSelect,
}: ConversationListProps) {
  return (
    <aside
      className={`${mobileView === 'chat' ? 'hidden' : 'flex'} min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm md:flex`}
    >
      <div className="border-b border-slate-100 p-4">
        <h1 className="text-lg font-semibold text-slate-900">Tin nhắn</h1>
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="Nhập từ khóa để tìm kiếm"
            className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 focus:bg-white"
          />
        </div>
      </div>

      <div
        ref={listRef}
        className="min-h-0 flex-1 overflow-y-auto"
        onScroll={(event) => {
          const container = event.currentTarget;
          if (container.scrollHeight - container.scrollTop - container.clientHeight < 120) {
            onLoadMore();
          }
        }}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Đang tải...
          </div>
        ) : conversations.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">Chưa có cuộc trò chuyện nào.</p>
        ) : (
          conversations.map((conversation) => {
            const selected = activeConversationId === conversation.id;
            return (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onSelect(conversation)}
                className={`flex w-full gap-3 border-b border-slate-100 p-4 text-left transition hover:bg-slate-50 ${selected ? 'bg-cyan-50/70' : ''}`}
              >
                <div className="relative">
                  <ChatAvatar name={conversation.partner?.fullName} image={conversation.partner?.avatarUrl} />
                  {conversation.partner?.online && (
                    <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-status-success-light" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-sm font-medium text-slate-900">
                      {conversation.partner?.fullName || 'Người dùng'}
                    </span>
                    <span className="shrink-0 text-xs text-slate-400">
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
                      {conversation.lastMessage?.preview || 'Chưa có tin nhắn'}
                    </p>
                    {conversation.unreadCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-600 px-1 text-xs font-semibold text-white">
                        {conversation.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        )}
        {loadingMore && (
          <div className="flex justify-center p-3 text-slate-500" role="status">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="sr-only">Đang tải thêm hội thoại</span>
          </div>
        )}
      </div>
    </aside>
  );
}
