import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, CheckCheck, Circle, Loader2, MessageCircle, Send, Tag } from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { useAuth, useSearchParams } from '@/app/hooks';
import { chatApi } from '@/features/chat/chatApi';

interface Conversation {
  id: string;
  type: string;
  partner?: {
    id: string;
    fullName: string;
    avatarUrl?: string;
    isOnline: boolean;
  };
  listing?: {
    id: string;
    title: string;
    price: number;
    primaryImageUrl?: string;
  };
  lastMessage?: {
    content: string;
    createdAt: string;
  };
  unreadCount: number;
  lastMessageAt: string;
}

interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  content: string;
  type: string;
  createdAt: string;
}

function formatPrice(price: number) {
  return `${new Intl.NumberFormat('vi-VN').format(Number(price) || 0)} ₫`;
}

function formatTime(value?: string) {
  if (!value) return '';
  return new Date(value).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function Avatar({ name, image, small = false }: { name?: string; image?: string; small?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl bg-cyan-50 font-semibold text-cyan-700 ${small ? 'h-8 w-8 text-xs' : 'h-10 w-10 text-sm'}`}>
      {image ? <img src={image} alt="" className="h-full w-full object-cover" /> : name?.charAt(0).toUpperCase() || 'U'}
    </span>
  );
}

export default function ChatPage() {
  const searchParams = useSearchParams();
  const sellerId = searchParams.get('sellerId');
  const listingId = searchParams.get('listingId');
  const { user, isAuthenticated } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const fetchMessages = useCallback(async (conversationId: string) => {
    setLoadingMessages(true);
    setError(null);
    try {
      const response = await chatApi.getMessages<{ content: Message[] }>(conversationId);
      setMessages([...(response.data?.content ?? [])].reverse());
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải tin nhắn.');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const initChat = useCallback(async () => {
    setLoadingConversations(true);
    setError(null);
    try {
      let createdConversation: Conversation | null = null;
      if (sellerId) {
        const created = await chatApi.createConversation<Conversation>(sellerId, listingId);
        createdConversation = created.data ?? null;
      }

      const response = await chatApi.getConversations<Conversation[]>();
      const items = response.data ?? [];
      setConversations(items);
      setActiveConversation((current) => current ?? createdConversation ?? items[0] ?? null);
      if (createdConversation) setMobileView('chat');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Không thể tải cuộc trò chuyện.');
    } finally {
      setLoadingConversations(false);
    }
  }, [listingId, sellerId]);

  useEffect(() => {
    if (isAuthenticated) void initChat();
  }, [initChat, isAuthenticated]);

  useEffect(() => {
    if (!activeConversation) return;
    void fetchMessages(activeConversation.id);

    const wsUrl = import.meta.env.VITE_WS_URL || 'http://localhost:8080/api/ws-chat';
    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/conversation.${activeConversation.id}`, (messageOutput) => {
          const nextMessage = JSON.parse(messageOutput.body) as Message;
          setMessages((current) => current.some((message) => message.id === nextMessage.id) ? current : [...current, nextMessage]);
        });
      },
      onStompError: () => setError('Kết nối tin nhắn đang gián đoạn. Hệ thống sẽ tự kết nối lại.'),
    });
    client.activate();
    return () => {
      void client.deactivate();
    };
  }, [activeConversation, fetchMessages]);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const selectConversation = (conversation: Conversation) => {
    setActiveConversation(conversation);
    setMobileView('chat');
  };

  const handleSendMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const content = inputMessage.trim();
    if (!content || !activeConversation || sending) return;

    setSending(true);
    setInputMessage('');
    setError(null);
    try {
      await chatApi.sendMessage<Message>({ conversationId: activeConversation.id, content, type: 'TEXT' });
    } catch (requestError) {
      setInputMessage(content);
      setError(requestError instanceof Error ? requestError.message : 'Không thể gửi tin nhắn.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      {error && (
        <div role="alert" className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="shrink-0 font-medium">Đóng</button>
        </div>
      )}

      <div className="grid h-[calc(100vh-13rem)] min-h-[520px] overflow-hidden rounded-2xl border border-slate-200 bg-white md:grid-cols-[320px_minmax(0,1fr)]">
        <aside className={`${mobileView === 'chat' ? 'hidden' : 'flex'} min-h-0 flex-col border-slate-200 md:flex md:border-r`}>
          <div className="flex h-14 items-center gap-2 border-b border-slate-100 px-4">
            <MessageCircle className="h-4 w-4 text-cyan-600" />
            <h2 className="text-sm font-semibold text-slate-900">Cuộc trò chuyện</h2>
          </div>
          <div className="min-h-0 flex-1 divide-y divide-slate-100 overflow-y-auto">
            {loadingConversations ? (
              <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải...</div>
            ) : conversations.length === 0 ? (
              <p className="p-8 text-center text-sm leading-6 text-slate-500">Chưa có cuộc trò chuyện nào.</p>
            ) : conversations.map((conversation) => {
              const selected = activeConversation?.id === conversation.id;
              return (
                <button key={conversation.id} type="button" onClick={() => selectConversation(conversation)} className={`flex w-full gap-3 p-4 text-left transition hover:bg-slate-50 ${selected ? 'bg-cyan-50/70' : ''}`}>
                  <div className="relative">
                    <Avatar name={conversation.partner?.fullName} image={conversation.partner?.avatarUrl} />
                    {conversation.partner?.isOnline && <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-medium text-slate-900">{conversation.partner?.fullName || 'Người dùng'}</span>
                      <span className="shrink-0 text-[10px] text-slate-400">{formatTime(conversation.lastMessageAt)}</span>
                    </div>
                    {conversation.listing && <p className="mt-1 flex items-center gap-1 truncate text-xs text-cyan-700"><Tag className="h-3 w-3 shrink-0" />{conversation.listing.title}</p>}
                    <div className="mt-1 flex items-center justify-between gap-2">
                      <p className="truncate text-xs text-slate-500">{conversation.lastMessage?.content || 'Chưa có tin nhắn'}</p>
                      {conversation.unreadCount > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cyan-600 px-1 text-[10px] font-semibold text-white">{conversation.unreadCount}</span>}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        <section className={`${mobileView === 'list' ? 'hidden' : 'flex'} min-h-0 flex-col md:flex`}>
          {activeConversation ? (
            <>
              <div className="flex h-14 items-center gap-3 border-b border-slate-100 px-3 sm:px-4">
                <button type="button" onClick={() => setMobileView('list')} aria-label="Về danh sách trò chuyện" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-50 md:hidden"><ArrowLeft className="h-5 w-5" /></button>
                <Avatar name={activeConversation.partner?.fullName} image={activeConversation.partner?.avatarUrl} small />
                <div className="min-w-0">
                  <h2 className="flex items-center gap-2 truncate text-sm font-semibold text-slate-900">
                    {activeConversation.partner?.fullName || 'Đang trao đổi'}
                    {activeConversation.partner?.isOnline && <span className="flex items-center gap-1 text-[10px] font-normal text-emerald-600"><Circle className="h-2 w-2 fill-emerald-500" /> Trực tuyến</span>}
                  </h2>
                  {activeConversation.listing && <p className="truncate text-xs text-slate-500">{activeConversation.listing.title} · {formatPrice(activeConversation.listing.price)}</p>}
                </div>
              </div>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto bg-slate-50/60 p-4">
                {loadingMessages ? (
                  <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tải tin nhắn...</div>
                ) : messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-slate-500">Hãy gửi lời chào để bắt đầu trao đổi.</p>
                ) : messages.map((message) => {
                  const isMine = message.senderId === user?.id;
                  return (
                    <div key={message.id} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                      {!isMine && <Avatar name={message.senderName} image={message.senderAvatarUrl} small />}
                      <div className={`max-w-[78%] ${isMine ? 'text-right' : ''}`}>
                        <div className={`inline-block rounded-2xl px-3.5 py-2.5 text-left text-sm leading-6 ${isMine ? 'rounded-br-md bg-cyan-600 text-white' : 'rounded-bl-md border border-slate-200 bg-white text-slate-800'}`}>
                          {message.content}
                        </div>
                        <div className={`mt-1 flex items-center gap-1 text-[10px] text-slate-400 ${isMine ? 'justify-end' : ''}`}>
                          {formatTime(message.createdAt)} {isMine && <CheckCheck className="h-3 w-3 text-cyan-600" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              <form onSubmit={handleSendMessage} className="flex items-end gap-2 border-t border-slate-100 bg-white p-3">
                <label htmlFor="chat-message" className="sr-only">Nội dung tin nhắn</label>
                <textarea id="chat-message" rows={1} value={inputMessage} onChange={(event) => setInputMessage(event.target.value)} onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault();
                    event.currentTarget.form?.requestSubmit();
                  }
                }} placeholder="Nhập tin nhắn..." className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-cyan-400 focus:bg-white" />
                <button type="submit" disabled={!inputMessage.trim() || sending} className="flex h-11 items-center gap-1.5 rounded-xl bg-cyan-600 px-4 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-40"><Send className="h-4 w-4" /><span className="hidden sm:inline">Gửi</span></button>
              </form>
            </>
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center text-slate-500">
              <MessageCircle className="h-10 w-10 text-slate-300" />
              <p className="text-sm">Chọn một cuộc trò chuyện để bắt đầu.</p>
              <button type="button" onClick={() => setMobileView('list')} className="text-sm font-medium text-cyan-700 md:hidden">Xem danh sách</button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
