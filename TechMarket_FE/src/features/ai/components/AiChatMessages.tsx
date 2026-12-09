import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import type { AiChatMessage } from "../hooks/useAiChat";
import type { BuildCard } from "../services/aiApi";
import AiBuildCard from "./AiBuildCard";
import AiMessageText from "./AiMessageText";
import { AI_CHIP } from "../config/chip";

// Câu hỏi tiếp gợi ý sẵn cho cấu hình vừa nhận; thẻ gợi ý món nhận chip từ backend.
function followUpPrompts(build: BuildCard): string[] {
  if (build.total === null) return [];
  const prompts: string[] = [];
  const priciest = [...build.items].sort(
    (a, b) => b.listing.price - a.listing.price,
  )[0];
  if (priciest) prompts.push(`Đổi ${priciest.categoryLabel} rẻ hơn`);
  const lowerBudget = Math.floor((build.budget * 0.85) / 500_000) * 500_000;
  if (lowerBudget > 0) {
    prompts.push(
      `Giảm ngân sách còn ${(lowerBudget / 1_000_000).toLocaleString("vi-VN")} triệu`,
    );
  }
  prompts.push("Vì sao chọn cấu hình này?");
  return prompts;
}

interface AiChatMessagesProps {
  messages: AiChatMessage[];
  loading: boolean;
  onSend: (text: string) => void;
  active: boolean;
}

// Danh sách tin nhắn: câu của người dùng dạng bong bóng, câu trả lời của trợ lý kèm thẻ cấu hình.
export default function AiChatMessages({
  messages,
  loading,
  onSend,
  active,
}: AiChatMessagesProps) {
  const lastRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const lastMessage = messages[messages.length - 1];

  // Câu trả lời mới được đưa lên đầu khung để đọc từ trên xuống; lúc đang chờ thì kéo xuống cuối.
  useEffect(() => {
    if (!active) return;
    if (!loading && lastMessage?.sender === "ai") {
      lastRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    } else {
      endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }, [lastMessage, loading, active]);

  return (
    <div
      className="flex flex-col flex-1 min-h-0 gap-5 px-6 py-6 overflow-y-auto overscroll-contain"
      role="log"
      aria-live="polite"
    >
      {messages.map((message) => {
        const isLast = message === lastMessage;
        const prompts = message.quickReplies?.length
          ? message.quickReplies
          : message.build
            ? followUpPrompts(message.build)
            : [];
        if (message.sender === "user") {
          return (
            <div
              key={message.id}
              ref={isLast ? lastRef : undefined}
              className="flex justify-end"
            >
              <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-br-md bg-ai-accent/10 px-3.5 py-2 text-sm leading-6 text-black">
                {message.text}
              </p>
            </div>
          );
        }
        return (
          <div
            key={message.id}
            ref={isLast ? lastRef : undefined}
            className="space-y-3"
          >
            <AssistantLabel />
            <div className="text-sm leading-6 break-words text-slate-800">
              <AiMessageText text={message.text} />
            </div>

            {message.build && <AiBuildCard build={message.build} />}

            {isLast && !loading && prompts.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {prompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSend(prompt)}
                    className={AI_CHIP}
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {loading && (
        <div className="space-y-2" role="status">
          <AssistantLabel />
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              {[0, 1, 2].map((index) => (
                <span
                  key={index}
                  className="h-1.5 w-1.5 animate-bounce rounded-full bg-slate-400"
                  style={{ animationDelay: `${index * 120}ms` }}
                />
              ))}
            </span>
            <WaitingText />
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}

// Đổi lời nhắn theo thời gian chờ để người dùng biết trợ lý vẫn đang làm.
const WAITING_STEPS: Array<[number, string]> = [
  [0, "Mortal đang đọc yêu cầu…"],
  [3, "Đang tìm tin phù hợp trên sàn…"],
  [7, "Đang chọn món và kiểm tra tương thích…"],
  [15, "Vẫn đang xử lý, bạn chờ thêm chút nhé…"],
];

function WaitingText() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = window.setInterval(
      () => setSeconds((value) => value + 1),
      1000,
    );
    return () => window.clearInterval(timer);
  }, []);
  const text = WAITING_STEPS.filter(([from]) => seconds >= from).at(-1)?.[1];
  return <>{text}</>;
}

function AssistantLabel() {
  return (
    <p className="flex items-center gap-1.5 text-xs font-medium text-ai-accent">
      <span className="flex items-center justify-center w-5 h-5 text-ai-accent">
        <Sparkles className="w-3 h-3" />
      </span>
      Mortal
    </p>
  );
}
