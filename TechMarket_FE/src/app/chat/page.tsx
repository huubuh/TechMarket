'use client';

import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  MessageSquare,
  Send,
  Loader2,
  CheckCheck,
  Tag,
  Circle,
} from 'lucide-react';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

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

function ChatContent() {
  const searchParams = useSearchParams();
  const sellerId = searchParams.get('sellerId');
  const listingId = searchParams.get('listingId');

  const { user, isAuthenticated } = useAuthStore();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');

  const [loadingConvs, setLoadingConvs] = useState(true);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [sending, setSending] = useState(false);

  const stompClientRef = useRef<Client | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      initChat();
    }
  }, [isAuthenticated, sellerId, listingId]);

  useEffect(() => {
    if (!activeConv) return;

    fetchMessages(activeConv.id);

    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:8080/api/ws-chat';
    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/conversation.${activeConv.id}`, (messageOutput) => {
          const newMsg: Message = JSON.parse(messageOutput.body);
          setMessages((prev) => [...prev, newMsg]);
          scrollToBottom();
        });
      },
    });

    client.activate();
    stompClientRef.current = client;

    return () => {
      if (client.active) {
        client.deactivate();
      }
    };
  }, [activeConv]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initChat = async () => {
    setLoadingConvs(true);
    try {
      if (sellerId) {
        const queryParams = new URLSearchParams();
        queryParams.append('partnerId', sellerId);
        if (listingId) queryParams.append('listingId', listingId);

        const createRes = await fetchApi<Conversation>(`/chat/conversations?${queryParams.toString()}`, {
          method: 'POST',
        });
        if (createRes.success && createRes.data) {
          setActiveConv(createRes.data);
        }
      }

      const convsRes = await fetchApi<Conversation[]>('/chat/conversations');
      if (convsRes.success && convsRes.data) {
        setConversations(convsRes.data);
        if (!activeConv && convsRes.data.length > 0) {
          setActiveConv(convsRes.data[0]);
        }
      }
    } catch {
      // Fallback
    } finally {
      setLoadingConvs(false);
    }
  };

  const fetchMessages = async (convId: string) => {
    setLoadingMsgs(true);
    try {
      const res = await fetchApi<{ content: Message[] }>(`/chat/conversations/${convId}/messages?size=50`);
      if (res.success && res.data) {
        setMessages([...res.data.content].reverse());
      }
    } catch {
      // Ignore
    } finally {
      setLoadingMsgs(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim() || !activeConv || sending) return;

    setSending(true);
    const content = inputMessage.trim();
    setInputMessage('');

    try {
      await fetchApi<Message>('/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          conversationId: activeConv.id,
          content,
          type: 'TEXT',
        }),
      });
    } catch {
      // Ignore
    } finally {
      setSending(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  return (
    <div className="h-full rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-2xl">
      {/* Conversations Sidebar */}
      <div className="md:col-span-4 border-r border-slate-800 flex flex-col h-full bg-slate-950/40">
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <h1 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-cyan-400" />
            <span>Tin nhắn đàm phán</span>
          </h1>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
          {loadingConvs ? (
            <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> Đang tải cuộc trò chuyện...
            </div>
          ) : conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">Chưa có cuộc trò chuyện nào.</div>
          ) : (
            conversations.map((conv) => {
              const isSelected = activeConv?.id === conv.id;
              return (
                <button
                  key={conv.id}
                  onClick={() => setActiveConv(conv)}
                  className={`w-full p-4 text-left flex gap-3 hover:bg-slate-800/60 transition ${
                    isSelected ? 'bg-slate-800/90 border-l-4 border-cyan-400' : ''
                  }`}
                >
                  <div className="relative shrink-0">
                    <div className="w-10 h-10 rounded-full bg-cyan-600/30 border border-cyan-500 flex items-center justify-center font-bold text-cyan-300">
                      {conv.partner?.fullName ? conv.partner.fullName.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-slate-900" />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex justify-between items-center">
                      <span className="text-xs font-bold text-white truncate">{conv.partner?.fullName || 'Người bán'}</span>
                      <span className="text-[10px] text-slate-500">
                        {conv.lastMessageAt ? new Date(conv.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                      </span>
                    </div>

                    {conv.listing && (
                      <div className="text-[11px] text-cyan-400 truncate flex items-center gap-1 font-medium">
                        <Tag className="w-3 h-3 shrink-0" />
                        <span className="truncate">{conv.listing.title}</span>
                      </div>
                    )}

                    <p className="text-xs text-slate-400 truncate">{conv.lastMessage?.content || 'Hình ảnh hoặc nội dung'}</p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Chat Main Window */}
      <div className="md:col-span-8 flex flex-col h-full bg-slate-900">
        {activeConv ? (
          <>
            <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-cyan-600/30 border border-cyan-500 flex items-center justify-center font-bold text-cyan-300">
                  {activeConv.partner?.fullName ? activeConv.partner.fullName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div>
                  <h2 className="text-xs font-bold text-white flex items-center gap-2">
                    <span>{activeConv.partner?.fullName || 'Đang trao đổi'}</span>
                    <span className="flex items-center gap-1 text-[10px] text-emerald-400 font-normal">
                      <Circle className="w-2 h-2 fill-emerald-400" /> Trực tuyến
                    </span>
                  </h2>
                  {activeConv.listing && (
                    <p className="text-[11px] text-cyan-400 font-medium">{activeConv.listing.title} &bull; {formatPrice(activeConv.listing.price)}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex-1 p-4 overflow-y-auto space-y-4">
              {loadingMsgs ? (
                <div className="flex items-center justify-center py-12 text-xs text-slate-400 gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> Đang tải lịch sử tin nhắn...
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-500">Bắt đầu trò chuyện để đàm phán giá cả & giao dịch linh kiện.</div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.senderId === user?.id;
                  return (
                    <div key={msg.id} className={`flex gap-3 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}>
                      {!isMe && (
                        <div className="w-8 h-8 rounded-full bg-cyan-600/30 border border-cyan-500 flex items-center justify-center text-xs font-bold text-cyan-300 shrink-0">
                          {msg.senderName ? msg.senderName.charAt(0).toUpperCase() : 'U'}
                        </div>
                      )}
                      <div className={`max-w-[75%] space-y-1 ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                            isMe
                              ? 'bg-cyan-600 text-white rounded-br-none shadow-md'
                              : 'bg-slate-800 text-slate-200 border border-slate-700 rounded-bl-none'
                          }`}
                        >
                          {msg.content}
                        </div>
                        <div className={`text-[9px] text-slate-500 flex items-center gap-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <span>{new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                          {isMe && <CheckCheck className="w-3 h-3 text-cyan-400" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-800 bg-slate-950/60 flex items-center gap-2">
              <input
                type="text"
                placeholder="Nhập tin nhắn trao đổi linh kiện, bớt giá..."
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                className="flex-1 px-4 py-2.5 bg-slate-800 border border-slate-700 rounded-xl text-xs text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || sending}
                className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-cyan-600/30 transition disabled:opacity-50 flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Gửi</span>
              </button>
            </form>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-slate-500 space-y-3">
            <MessageSquare className="w-12 h-12 text-slate-700" />
            <p className="text-xs">Chọn một cuộc trò chuyện để bắt đầu trao đổi tin nhắn.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ChatPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 h-[calc(100vh-5rem)]">
      <Suspense
        fallback={
          <div className="flex items-center justify-center h-full text-slate-400 text-xs gap-2">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" /> Đang tải giao diện trò chuyện...
          </div>
        }
      >
        <ChatContent />
      </Suspense>
    </div>
  );
}
