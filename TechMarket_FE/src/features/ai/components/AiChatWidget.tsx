import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bot,
  X,
  Send,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Cpu,
  Monitor,
  HardDrive,
  Store,
  MapPin,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { aiApi, type SuggestedLink } from '../aiApi';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  suggestedLinks?: SuggestedLink[];
  timestamp: Date;
}

const QUICK_PROMPTS = [
  { label: 'Tìm CPU Intel / AMD', query: 'Tôi muốn tìm CPU cho máy tính', icon: Cpu },
  { label: 'Tìm Card VGA Gaming', query: 'Tư vấn Card màn hình VGA RTX', icon: Monitor },
  { label: 'Tìm RAM & SSD NVMe', query: 'Cần nâng cấp RAM và SSD', icon: HardDrive },
  { label: 'Hướng dẫn Đăng tin bán', query: 'Làm thế nào để bán đồ trên TechMarket?', icon: Store },
  { label: 'Bản đồ Shop gần đây', query: 'Tìm địa chỉ cửa hàng trên bản đồ', icon: MapPin },
];

export default function AiChatWidget() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(undefined);
  const [unreadCount, setUnreadCount] = useState(0);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, loading]);

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen]);

  // Set initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome-1',
          sender: 'ai',
          text: 'Xin chào! Tôi là **Trợ lý AI TechMarket** 🤖\nTôi có thể giúp bạn tìm kiếm linh kiện PC (CPU, VGA, RAM, SSD...) hoặc hướng dẫn sử dụng sàn mua bán. Hãy đặt câu hỏi cho tôi nhé!',
          suggestedLinks: [
            { label: 'Xem tất cả sản phẩm', url: '/listings' },
            { label: 'Đăng ký mở Cửa hàng', url: '/seller/register' },
          ],
          timestamp: new Date(),
        },
      ]);
    }
  }, [messages.length]);

  const handleSend = async (customQuery?: string) => {
    const textToSend = customQuery || input;
    if (!textToSend.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customQuery) setInput('');
    setLoading(true);

    try {
      const res = await aiApi.chat(textToSend.trim(), conversationId);
      if (res.conversationId) setConversationId(res.conversationId);

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: res.reply,
        suggestedLinks: res.suggestedLinks,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, aiMsg]);
      if (!isOpen) {
        setUnreadCount((c) => c + 1);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'Xin lỗi, kết nối tới AI đang gặp gián đoạn. Vui lòng thử lại sau giây lát!',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setConversationId(undefined);
    setMessages([
      {
        id: Date.now().toString(),
        sender: 'ai',
        text: 'Cuộc trò chuyện đã được làm mới! Bạn cần hỗ trợ gì tiếp theo?',
        suggestedLinks: [{ label: 'Xem tất cả sản phẩm', url: '/listings' }],
        timestamp: new Date(),
      },
    ]);
  };

  const handleLinkClick = (url: string) => {
    if (url.startsWith('http://') || url.startsWith('https://')) {
      window.open(url, '_blank');
    } else {
      navigate(url);
      setIsOpen(false);
    }
  };

  // Helper to render markdown bold and links
  const renderMessageContent = (content: string) => {
    // Regex for markdown links [label](url)
    const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g;
    const parts: (string | React.ReactNode)[] = [];
    let lastIndex = 0;
    let match;

    while ((match = linkRegex.exec(content)) !== null) {
      if (match.index > lastIndex) {
        parts.push(content.substring(lastIndex, match.index));
      }

      const label = match[1];
      const url = match[2];

      parts.push(
        <button
          key={`${match.index}-${url}`}
          type="button"
          onClick={() => handleLinkClick(url)}
          className="my-1 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600/10 px-2.5 py-1 text-xs font-semibold text-cyan-700 hover:bg-cyan-600 hover:text-white transition-all shadow-sm border border-cyan-200/50"
        >
          <span>{label}</span>
          <ChevronRight className="h-3 w-3" />
        </button>
      );

      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    // Process line breaks and bold formatting in text strings
    return parts.map((part, index) => {
      if (typeof part === 'string') {
        const formattedLines = part.split('\n').map((line, lIdx) => {
          // Process **bold**
          const boldParts = line.split(/(\*\*[^*]+\*\*)/g).map((subStr, bIdx) => {
            if (subStr.startsWith('**') && subStr.endsWith('**')) {
              return <strong key={bIdx} className="font-semibold text-slate-900">{subStr.slice(2, -2)}</strong>;
            }
            return subStr;
          });

          return (
            <span key={lIdx}>
              {boldParts}
              {lIdx < part.split('\n').length - 1 && <br />}
            </span>
          );
        });
        return <span key={index}>{formattedLines}</span>;
      }
      return part;
    });
  };

  return (
    <>
      {/* Floating Chatbot Launch Button */}
      <div className="fixed bottom-5 right-5 z-50 flex items-center">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-xl hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 border-2 border-white/80 focus:outline-none"
            title="Hỏi Trợ lý AI TechMarket"
            aria-label="Mở Trợ lý AI Chatbot"
          >
            <Bot className="h-7 w-7 text-white transition-transform duration-300 group-hover:rotate-12" />
            
            {/* Sparkle badge */}
            <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-amber-400 text-slate-950 font-extrabold text-[10px] shadow-sm animate-pulse">
              <Sparkles className="h-3 w-3 text-amber-950 fill-amber-950" />
            </span>

            {/* Unread badge */}
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-white font-bold text-xs ring-2 ring-white">
                {unreadCount}
              </span>
            )}

            {/* Pulse aura */}
            <span className="absolute inset-0 -z-10 rounded-full bg-cyan-500/30 animate-ping duration-1000 pointer-events-none" />
          </button>
        )}
      </div>

      {/* Floating Chat Window Modal */}
      {isOpen && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[540px] w-[380px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
          {/* Top Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-cyan-700 via-cyan-800 to-blue-800 px-4 py-3 text-white shadow-sm">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/10 ring-2 ring-white/20 backdrop-blur-md">
                <Bot className="h-5 w-5 text-cyan-200" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-cyan-800" />
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-white tracking-wide">
                  TechMarket AI
                  <Sparkles className="h-3.5 w-3.5 text-amber-300 fill-amber-300" />
                </h3>
                <p className="text-[11px] text-cyan-200/90 font-medium">
                  Hỗ trợ tìm kiếm & tư vấn 24/7
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="rounded-lg p-1.5 text-cyan-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <RefreshCw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng AI Chatbot"
                aria-label="Đóng Chatbot"
                className="rounded-lg p-1.5 text-cyan-200 hover:bg-white/10 hover:text-white transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Quick Prompts Bar */}
          <div className="flex gap-1.5 overflow-x-auto border-b border-slate-100 bg-slate-50/80 px-3 py-2 scrollbar-none">
            {QUICK_PROMPTS.map((prompt, idx) => {
              const Icon = prompt.icon;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(prompt.query)}
                  className="flex shrink-0 items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-2xs hover:border-cyan-400 hover:bg-cyan-50/60 hover:text-cyan-700 transition-all"
                >
                  <Icon className="h-3.5 w-3.5 text-cyan-600" />
                  <span>{prompt.label}</span>
                </button>
              );
            })}
          </div>

          {/* Messages Container */}
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto bg-slate-50/40 p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'ai' && (
                  <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-white shadow-xs">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div className={`max-w-[85%] ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white rounded-tr-xs'
                        : 'bg-white text-slate-800 border border-slate-200/70 rounded-tl-xs'
                    }`}
                  >
                    {renderMessageContent(msg.text)}
                  </div>

                  {/* Suggested Links Chips */}
                  {msg.suggestedLinks && msg.suggestedLinks.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {msg.suggestedLinks.map((link, lIdx) => (
                        <button
                          key={lIdx}
                          type="button"
                          onClick={() => handleLinkClick(link.url)}
                          className="flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-[11px] font-semibold text-cyan-700 hover:bg-cyan-600 hover:text-white transition-all shadow-2xs"
                        >
                          <span>{link.label}</span>
                          <ExternalLink className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}

                  <span className={`mt-1 block text-[10px] text-slate-400 ${msg.sender === 'user' ? 'text-right' : 'text-left'}`}>
                    {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-center gap-2.5 text-xs text-slate-500">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-cyan-600 text-white shadow-xs">
                  <Bot className="h-4 w-4" />
                </div>
                <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-xs border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600" />
                  <span className="font-medium text-slate-600">TechMarket AI đang suy nghĩ...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="flex items-center gap-2 border-t border-slate-100 bg-white p-3 shadow-xs"
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi (VD: Cần tìm CPU i7, VGA RTX 4060...)"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-cyan-500 focus:bg-white focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={!input.trim() || loading}
              aria-label="Gửi câu hỏi"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-sm hover:from-cyan-700 hover:to-blue-700 disabled:opacity-40 transition-all"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
