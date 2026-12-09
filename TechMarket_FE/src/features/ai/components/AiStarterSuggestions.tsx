import { useState } from "react";

const ROWS = [
  [
    "Build PC chơi game",
    "Build PC văn phòng",
    "Build PC đồ họa",
    "Build PC lập trình",
    "Laptop sinh viên",
    "Laptop gaming",
  ],
  [
    "Bộ gear gaming",
    "Bàn phím cơ",
    "Chuột gaming",
    "Tai nghe gaming",
    "Màn hình gaming",
    "Loa máy tính",
    "Webcam",
  ],
];

export default function AiStarterSuggestions({
  onSend,
}: {
  onSend: (text: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  return (
    <div className="tm-ai-suggestions shrink-0 pb-2 pt-4" data-paused={paused}>
      <div className="space-y-2">
        {ROWS.map((row, index) => (
          <div
            key={index}
            className="tm-ai-suggestion-viewport overflow-x-auto"
            onTouchStart={() => setPaused(true)}
          >
            <div className="tm-ai-suggestion-track flex w-max" data-row={index}>
              {[false, true].map((copy) => (
                <div
                  key={String(copy)}
                  aria-hidden={copy || undefined}
                  className="tm-ai-suggestion-group flex shrink-0 gap-2 pr-2"
                >
                  {row.map((label) => (
                    <button
                      key={label}
                      type="button"
                      tabIndex={copy ? -1 : 0}
                      onClick={() => onSend(label)}
                      className="shrink-0 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-normal text-slate-700 transition-colors hover:border-ai-accent/40 hover:bg-ai-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ai-accent"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
