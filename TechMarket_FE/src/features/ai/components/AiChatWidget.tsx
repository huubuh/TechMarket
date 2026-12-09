import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Bot,
  X,
  Send,
  Sparkles,
  RefreshCw,
  ExternalLink,
  Cpu,
  Monitor,
  ChevronRight,
  Loader2,
  DollarSign,
  SlidersHorizontal,
  Gamepad2,
  Palette,
  Briefcase,
  Code,
} from "lucide-react";
import { aiApi, type SuggestedLink } from "../services/aiApi";

function createMessageId(offset = 0) {
  return String(new Date().getTime() + offset);
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  suggestedLinks?: SuggestedLink[];
  timestamp: Date;
}

const QUICK_PROMPTS = [
  {
    label: "🎯 PC Gaming 15 triệu",
    query: "Tư vấn cấu hình PC Gaming trong ngân sách 15 triệu",
    icon: Gamepad2,
  },
  {
    label: "🎨 PC Đồ họa 25 triệu",
    query: "Tư vấn cấu hình PC Làm đồ họa 3D Render ngân sách 25 triệu",
    icon: Palette,
  },
  {
    label: "💎 VGA dưới 6 triệu",
    query: "Tìm Card màn hình VGA dưới 6 triệu tốt nhất",
    icon: Monitor,
  },
  {
    label: "💻 Laptop Học tập 12tr",
    query: "Tư vấn Laptop học tập văn phòng ngân sách 12 triệu",
    icon: Briefcase,
  },
  {
    label: "🚀 CPU & RAM dưới 5tr",
    query: "Tư vấn nâng cấp CPU và RAM dưới 5 triệu",
    icon: Cpu,
  },
];

const NEED_OPTIONS = [
  { label: "Gaming (ESports & AAA)", value: "Gaming", icon: Gamepad2 },
  { label: "Đồ họa & Edit Video", value: "Đồ họa / Edit Video", icon: Palette },
  {
    label: "Văn phòng & Học tập",
    value: "Văn phòng / Học tập",
    icon: Briefcase,
  },
  { label: "Lập trình & Server / AI", value: "Lập trình / AI", icon: Code },
];

const BUDGET_OPTIONS = [
  { label: "< 10 Triệu", value: "dưới 10 triệu" },
  { label: "10 - 15 Triệu", value: "từ 10 đến 15 triệu" },
  { label: "15 - 25 Triệu", value: "từ 15 đến 25 triệu" },
  { label: "25 - 40 Triệu", value: "từ 25 đến 40 triệu" },
  { label: "> 40 Triệu", value: "trên 40 triệu" },
];

export default function AiChatWidget() {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [showWizard, setShowWizard] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | undefined>(
    undefined,
  );
  const [unreadCount, setUnreadCount] = useState(0);

  // Wizard state
  const [selectedNeed, setSelectedNeed] = useState("Gaming");
  const [selectedBudget, setSelectedBudget] = useState("từ 15 đến 25 triệu");
  const [selectedProduct, setSelectedProduct] = useState("Bộ PC hoàn chỉnh");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (isOpen && !showWizard) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isOpen, loading, showWizard]);

  // Focus input on open
  useEffect(() => {
    if (isOpen && !showWizard) {
      setUnreadCount(0);
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [isOpen, showWizard]);

  // Set initial welcome message
  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: "welcome-1",
          sender: "ai",
          text: "Xin chào! Tôi là **TechMarket AI - Chuyên gia Tư vấn Cấu hình theo Nhu cầu & Ngân sách** 🤖\n\nHãy cho tôi biết **Nhu cầu sử dụng** và **Ngân sách tối đa** của bạn, tôi sẽ tính toán phân bổ linh kiện và gợi ý các sản phẩm tối ưu nhất trong tầm giá!",
          suggestedLinks: [
            { label: "🎯 Thử Bộ công cụ Ngân sách", url: "#wizard" },
            { label: "Xem tất cả sản phẩm", url: "/listings" },
          ],
          timestamp: new Date(),
        },
      ]);
    }
  }, [messages.length]);

  const handleSend = async (customQuery?: string) => {
    const textToSend = customQuery || input;
    if (!textToSend.trim() || loading) return;

    setShowWizard(false);
    const userMsg: ChatMessage = {
      id: createMessageId(),
      sender: "user",
      text: textToSend.trim(),
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!customQuery) setInput("");
    setLoading(true);

    try {
      const res = await aiApi.chat(textToSend.trim(), conversationId);
      if (res.conversationId) setConversationId(res.conversationId);

      const aiMsg: ChatMessage = {
        id: createMessageId(1),
        sender: "ai",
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
          id: createMessageId(1),
          sender: "ai",
          text: "Xin lỗi, kết nối tới AI đang gặp gián đoạn. Vui lòng thử lại sau giây lát!",
          timestamp: new Date(),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleRunWizard = () => {
    const query = `Tôi có nhu cầu sử dụng: ${selectedNeed}. Ngân sách dự kiến của tôi là ${selectedBudget}. Hãy tư vấn cho tôi ${selectedProduct} tối ưu nhất kèm danh sách linh kiện trong tầm giá này.`;
    handleSend(query);
  };

  const handleReset = () => {
    setConversationId(undefined);
    setMessages([
      {
        id: createMessageId(),
        sender: "ai",
        text: "Cuộc trò chuyện đã được làm mới! Bạn muốn tư vấn cấu hình PC hay tìm linh kiện theo ngân sách nào tiếp theo?",
        suggestedLinks: [{ label: "Xem tất cả sản phẩm", url: "/listings" }],
        timestamp: new Date(),
      },
    ]);
  };

  const handleLinkClick = (url: string) => {
    if (url === "#wizard") {
      setShowWizard(true);
      return;
    }
    if (url.startsWith("http://") || url.startsWith("https://")) {
      window.open(url, "_blank");
    } else {
      navigate(url);
      setIsOpen(false);
    }
  };

  // Helper to render markdown bold and links
  const renderMessageContent = (content: string) => {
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
          className="my-1 inline-flex items-center gap-1.5 rounded-lg bg-cyan-600/10 px-2.5 py-1 text-xs font-semibold text-cyan-700 hover:bg-cyan-600 hover:text-white transition-all shadow-2xs border border-cyan-200/50"
        >
          <span>{label}</span>
          <ChevronRight className="w-3 h-3" />
        </button>,
      );

      lastIndex = linkRegex.lastIndex;
    }

    if (lastIndex < content.length) {
      parts.push(content.substring(lastIndex));
    }

    return parts.map((part, index) => {
      if (typeof part === "string") {
        const formattedLines = part.split("\n").map((line, lIdx) => {
          const boldParts = line
            .split(/(\*\*[^*]+\*\*)/g)
            .map((subStr, bIdx) => {
              if (subStr.startsWith("**") && subStr.endsWith("**")) {
                return (
                  <strong key={bIdx} className="font-semibold text-slate-900">
                    {subStr.slice(2, -2)}
                  </strong>
                );
              }
              return subStr;
            });

          return (
            <span key={lIdx}>
              {boldParts}
              {lIdx < part.split("\n").length - 1 && <br />}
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
      <div className="fixed z-50 flex items-center bottom-5 right-5">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative flex items-center justify-center transition-all duration-300 border-2 rounded-full shadow-md group h-14 w-14 bg-lavender-300 hover:shadow-lg hover:scale-105 active:scale-95 border-white/80 focus:outline-none"
            title="AI Tư vấn Nhu cầu & Ngân sách"
            aria-label="Mở Trợ lý AI Chatbot"
          >
            <Bot className="text-lavender-900 transition-transform duration-300 h-7 w-7 group-hover:rotate-12" />

            {/* Sparkle badge */}
            <span className="absolute flex items-center justify-center w-5 h-5 text-xs font-extrabold rounded-full shadow-sm -top-1 -right-1 bg-status-warning-light text-slate-950 animate-pulse">
              <Sparkles className="w-3 h-3 text-status-warning-strong fill-status-warning-strong" />
            </span>

            {/* Unread badge */}
            {unreadCount > 0 && (
              <span className="absolute flex items-center justify-center w-5 h-5 text-xs font-bold text-white rounded-full -top-1 -left-1 bg-status-danger ring-2 ring-white">
                {unreadCount}
              </span>
            )}

            {/* Pulse aura */}
            <span className="absolute inset-0 duration-1000 rounded-full pointer-events-none -z-10 bg-cyan-500/30 animate-ping" />
          </button>
        )}
      </div>

      {/* Floating Chat Window Modal */}
      {isOpen && (
        <div className="fixed bottom-5 right-5 z-50 flex h-[560px] w-[390px] max-w-[calc(100vw-2.5rem)] flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xl transition-all duration-300 animate-in fade-in slide-in-from-bottom-5">
          {/* Top Header */}
          <div className="flex items-center justify-between px-4 py-3 text-white shadow-sm bg-cyan-800">
            <div className="flex items-center gap-3">
              <div className="relative flex items-center justify-center w-10 h-10 text-white rounded-full bg-cyan-700 ring-2 ring-white/30">
                <Bot className="w-5 h-5 text-cyan-200" />
                <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-status-success-light ring-2 ring-cyan-800" />
              </div>
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-white tracking-wide">
                  TechMarket AI
                  <Sparkles className="h-3.5 w-3.5 text-status-rating fill-status-rating-fill" />
                </h3>
                <p className="text-xs font-medium text-cyan-200/90">
                  Tư vấn Nhu cầu & Ngân sách
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowWizard((w) => !w)}
                title="Bộ công cụ chọn Ngân sách"
                className={`rounded-lg p-1.5 transition-colors ${showWizard ? "bg-status-warning-light text-slate-900 font-bold" : "text-cyan-200 hover:bg-cyan-700 hover:text-white"}`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleReset}
                title="Làm mới trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="rounded-lg p-1.5 text-cyan-200 hover:bg-cyan-700 hover:text-white transition-colors"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng AI Chatbot"
                aria-label="Đóng Chatbot"
                className="rounded-lg p-1.5 text-cyan-200 hover:bg-cyan-700 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Interactive Budget Wizard Form (Drawer) */}
          {showWizard ? (
            <div className="flex flex-col justify-between flex-1 p-4 space-y-4 overflow-y-auto bg-slate-50">
              <div className="space-y-4">
                <div className="flex items-center gap-2 pb-2 border-b border-slate-200">
                  <SlidersHorizontal className="w-4 h-4 text-cyan-600" />
                  <h4 className="text-xs font-bold tracking-wider uppercase text-slate-800">
                    Bộ lọc AI theo Nhu cầu & Ngân sách
                  </h4>
                </div>

                {/* 1. Need Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    1. Nhu cầu sử dụng chính:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {NEED_OPTIONS.map((opt) => {
                      const Icon = opt.icon;
                      const active = selectedNeed === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setSelectedNeed(opt.value)}
                          className={`flex items-center gap-2 rounded-xl p-2.5 text-xs text-left transition border ${
                            active
                              ? "border-cyan-600 bg-cyan-50 text-cyan-900 font-semibold ring-1 ring-cyan-600"
                              : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          }`}
                        >
                          <Icon
                            className={`h-4 w-4 shrink-0 ${active ? "text-cyan-600" : "text-slate-400"}`}
                          />
                          <span className="truncate">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Budget Selector */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5 flex items-center justify-between">
                    <span>2. Mức ngân sách dự kiến:</span>
                    <span className="text-xs font-bold text-cyan-700">
                      {selectedBudget}
                    </span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {BUDGET_OPTIONS.map((b) => {
                      const active = selectedBudget === b.value;
                      return (
                        <button
                          key={b.value}
                          type="button"
                          onClick={() => setSelectedBudget(b.value)}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition border ${
                            active
                              ? "bg-cyan-600 text-white border-cyan-600 shadow-2xs"
                              : "bg-white text-slate-700 border-slate-200 hover:border-slate-300"
                          }`}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 3. Product Category */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    3. Sản phẩm cần tư vấn:
                  </label>
                  <select
                    value={selectedProduct}
                    onChange={(e) => setSelectedProduct(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-medium bg-white border outline-none rounded-xl border-slate-200 text-slate-800 focus:border-cyan-500"
                  >
                    <option value="Bộ PC hoàn chỉnh">
                      Bộ PC nguyên dàn hoàn chỉnh
                    </option>
                    <option value="Card màn hình VGA">Card màn hình VGA</option>
                    <option value="CPU / Vi xử lý">CPU / Vi xử lý</option>
                    <option value="RAM & SSD">Bộ nhớ RAM & SSD</option>
                    <option value="Màn hình máy tính">
                      Màn hình máy tính Gaming/Đồ họa
                    </option>
                    <option value="Laptop">Laptop Gaming / Văn phòng</option>
                  </select>
                </div>
              </div>

              {/* Submit Wizard */}
              <div className="flex gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setShowWizard(false)}
                  className="w-1/3 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Quay lại
                </button>
                <button
                  type="button"
                  onClick={handleRunWizard}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:bg-cyan-700"
                >
                  <Sparkles className="w-4 h-4 text-status-rating fill-status-rating-fill" />
                  <span>AI Gợi Ý Ngay</span>
                </button>
              </div>
            </div>
          ) : (
            <>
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
              <div className="flex flex-col flex-1 gap-3 p-4 overflow-y-auto bg-slate-50/40">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex gap-2.5 ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
                  >
                    {msg.sender === "ai" && (
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-cyan-600 text-white shadow-xs">
                        <Bot className="w-4 h-4" />
                      </div>
                    )}

                    <div
                      className={`max-w-[85%] ${msg.sender === "user" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          msg.sender === "user"
                            ? "bg-cyan-600 text-white rounded-tr-xs"
                            : "bg-white text-slate-800 border border-slate-200/70 rounded-tl-xs"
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
                              className="flex items-center gap-1 rounded-lg border border-cyan-200 bg-cyan-50 px-2.5 py-1 text-xs font-semibold text-cyan-700 hover:bg-cyan-600 hover:text-white transition-all shadow-2xs"
                            >
                              <span>{link.label}</span>
                              <ExternalLink className="w-3 h-3" />
                            </button>
                          ))}
                        </div>
                      )}

                      <span
                        className={`mt-1 block text-xs text-slate-400 ${msg.sender === "user" ? "text-right" : "text-left"}`}
                      >
                        {msg.timestamp.toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                ))}

                {loading && (
                  <div className="flex items-center gap-2.5 text-xs text-slate-500">
                    <div className="flex items-center justify-center text-white rounded-full shadow-xs h-7 w-7 bg-cyan-600">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-xs border border-slate-200 bg-white px-3.5 py-2.5 shadow-xs">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-600" />
                      <span className="font-medium text-slate-600">
                        AI đang tính toán phân bổ ngân sách...
                      </span>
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
                className="flex items-center gap-2 p-3 bg-white border-t shadow-xs border-slate-100"
              >
                <button
                  type="button"
                  onClick={() => setShowWizard(true)}
                  title="Mở bộ chọn Nhu cầu & Ngân sách"
                  className="flex items-center justify-center transition-colors border h-9 w-9 shrink-0 rounded-xl bg-status-warning-soft text-status-warning border-status-warning-border hover:bg-status-warning-soft-strong"
                >
                  <DollarSign className="w-4 h-4" />
                </button>

                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Nhập câu hỏi (VD: Build PC 15tr chơi Game, VGA dưới 6tr...)"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-cyan-500 focus:bg-white focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-slate-400"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Gửi câu hỏi"
                  className="flex items-center justify-center text-white transition-all shadow-sm h-9 w-9 shrink-0 rounded-xl bg-cyan-600 hover:bg-cyan-700 disabled:opacity-40"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
}
