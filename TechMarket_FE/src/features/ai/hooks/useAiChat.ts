import { useEffect, useRef, useState } from "react";
import { useAuthStore } from "@/features/auth/authStore";
import { aiApi, type AiConversationSummary, type BuildCard } from "../services/aiApi";

export interface AiChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  build?: BuildCard;
  quickReplies?: string[];
}

const ERROR_REPLY = "Kết nối tới trợ lý đang gián đoạn. Bạn thử lại sau ít phút nhé.";
// Nhớ hội thoại của khách trong tab để mở lại sau khi đăng nhập.
const GUEST_CONVERSATION_KEY = "ai-guest-conversation";

function readGuestConversation() {
  try {
    return sessionStorage.getItem(GUEST_CONVERSATION_KEY);
  } catch {
    return null;
  }
}

function writeGuestConversation(id: string | null) {
  try {
    if (id) sessionStorage.setItem(GUEST_CONVERSATION_KEY, id);
    else sessionStorage.removeItem(GUEST_CONVERSATION_KEY);
  } catch {
    // Trình duyệt chặn lưu trữ thì bỏ qua.
  }
}

// Hội thoại với trợ lý: gửi câu hỏi, nhận câu trả lời và nhớ mã hội thoại giữa các lượt.
export function useAiChat() {
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<AiConversationSummary[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const busy = useRef(false);
  const conversationId = useRef<string | undefined>(undefined);
  // Tăng mỗi lần bắt đầu hội thoại mới để bỏ câu trả lời về muộn của hội thoại cũ.
  const session = useRef(0);
  // Tăng mỗi lần tải lịch sử để chỉ nhận kết quả của lần tải mới nhất.
  const historyRequest = useRef(0);

  /** Trả về true khi trợ lý đã trả lời vào hội thoại đang mở. */
  const send = async (text: string, viewedListingId?: string) => {
    const content = text.trim();
    if (!content || busy.current) return false;
    busy.current = true;
    const current = session.current;
    setMessages((previous) => [...previous, { id: crypto.randomUUID(), sender: "user", text: content }]);
    setLoading(true);
    let reply: AiChatMessage;
    try {
      const response = await aiApi.chat(content, conversationId.current, viewedListingId);
      if (session.current !== current) return false;
      conversationId.current = response.conversationId;
      if (!useAuthStore.getState().user) writeGuestConversation(response.conversationId);
      reply = {
        id: crypto.randomUUID(),
        sender: "ai",
        text: response.reply,
        build: response.build ?? undefined,
        quickReplies: response.quickReplies,
      };
    } catch {
      if (session.current !== current) return false;
      reply = { id: crypto.randomUUID(), sender: "ai", text: ERROR_REPLY };
    }
    setMessages((previous) => [...previous, reply]);
    setLoading(false);
    busy.current = false;
    return true;
  };

  const reset = () => {
    setDeletingId(null);
    session.current += 1;
    conversationId.current = undefined;
    writeGuestConversation(null);
    setMessages([]);
    setLoading(false);
    busy.current = false;
  };

  // Xóa nội dung và hủy hiệu lực phản hồi cũ khi đổi tài khoản hoặc đăng xuất.
  useEffect(() => useAuthStore.subscribe((state, previous) => {
    if (state.user?.id !== previous.user?.id) {
      session.current += 1;
      historyRequest.current += 1;
      conversationId.current = undefined;
      busy.current = false;
      setMessages([]);
      setLoading(false);
      setHistory([]);
      setHistoryError("");
      setHistoryLoading(false);
      setDeletingId(null);
    }
  }), []);

  const fetchHistory = async () => {
    if (busy.current) return;
    const request = ++historyRequest.current;
    setHistoryLoading(true);
    setHistoryError("");
    try {
      const items = await aiApi.history();
      if (request === historyRequest.current) setHistory(items);
    } catch {
      if (request === historyRequest.current) setHistoryError("Chưa tải được lịch sử. Bạn thử lại nhé.");
    } finally {
      if (request === historyRequest.current) setHistoryLoading(false);
    }
  };

  const openConversation = async (id: string) => {
    if (busy.current) return false;
    busy.current = true;
    const current = ++session.current;
    setLoading(true);
    setHistoryError("");
    try {
      const detail = await aiApi.conversation(id);
      if (current !== session.current) return false;
      conversationId.current = detail.id;
      setMessages(detail.messages.map((message) => ({
        id: crypto.randomUUID(), sender: message.role === "user" ? "user" : "ai",
        text: message.content, build: message.build, quickReplies: message.quickReplies,
      })));
      return true;
    } catch {
      if (current === session.current) setHistoryError("Không mở được cuộc trò chuyện. Bạn thử tải lại lịch sử nhé.");
      return false;
    } finally {
      if (current === session.current) {
        busy.current = false;
        setLoading(false);
      }
    }
  };

  // Đăng nhập xong thì mở lại hội thoại lúc còn là khách.
  const userId = useAuthStore((state) => state.user?.id);
  useEffect(() => {
    const guestConversation = readGuestConversation();
    if (!userId || !guestConversation) return;
    writeGuestConversation(null);
    void openConversation(guestConversation).then((opened) => {
      if (!opened) setHistoryError("");
    });
  }, [userId]);

  const deleteConversation = async (id: string) => {
    if (busy.current || historyLoading) return false;
    busy.current = true;
    const current = session.current;
    setDeletingId(id);
    setHistoryError("");
    try {
      await aiApi.deleteConversation(id);
      if (current !== session.current) return false;
      setHistory((items) => items.filter((item) => item.id !== id));
      setDeletingId(null);
      if (conversationId.current === id) reset();
      return true;
    } catch {
      if (current === session.current) setHistoryError("Chưa xóa được cuộc trò chuyện. Bạn thử lại nhé.");
      return false;
    } finally {
      if (current === session.current) {
        busy.current = false;
        setDeletingId(null);
      }
    }
  };

  return { messages, loading, send, reset, history, historyLoading, historyError, fetchHistory, openConversation,
    deletingId, deleteConversation };
}
