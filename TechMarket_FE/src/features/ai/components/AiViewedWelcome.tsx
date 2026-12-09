import { AI_CHIP } from "../config/chip";

// Linh kiện ghép được vào cấu hình máy.
const PC_PARTS = new Set(["cpu", "mainboard", "ram", "vga", "storage", "psu", "case-vo-may-tinh", "tan-nhiet-cpu"]);

// Câu gửi phải trùng câu trợ lý nhận biết ở backend.
function prompts(categorySlug: string): string[] {
  const computer = categorySlug.startsWith("laptop") || categorySlug.startsWith("pc-")
    || categorySlug === "macbook" || categorySlug === "mini-pc";
  const list = [
    computer ? "Máy này có hợp với mình không?" : "Món này có hợp với mình không?",
    "Giá này có hợp lý không?",
    "Xem lựa chọn khác cùng tầm giá",
  ];
  if (PC_PARTS.has(categorySlug)) list.push("Build máy quanh món này");
  return list;
}

interface AiViewedWelcomeProps {
  categorySlug: string;
  onSend: (text: string) => void;
}

// Mở trợ lý ở trang chi tiết tin: gợi ý câu hỏi về chính món đang xem.
export default function AiViewedWelcome({ categorySlug, onSend }: AiViewedWelcomeProps) {
  return (
    <div className="shrink-0 px-6 pb-2 pt-4">
      <div className="flex flex-wrap gap-1.5">
        {prompts(categorySlug).map((prompt) => (
          <button key={prompt} type="button" onClick={() => onSend(prompt)} className={AI_CHIP}>
            {prompt}
          </button>
        ))}
      </div>
    </div>
  );
}
