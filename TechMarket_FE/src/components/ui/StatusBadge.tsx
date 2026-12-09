import type { ReactNode } from "react";

// Quy ước màu trạng thái
export type StatusTone = "success" | "warning" | "danger" | "neutral";

const TONE_CLASSES: Record<StatusTone, string> = {
  success: "bg-status-success-soft text-status-success-strong",
  warning: "bg-status-warning-soft text-status-warning-strong",
  danger: "bg-status-danger-soft text-status-danger-strong",
  neutral: "bg-slate-100 text-slate-600",
};

export default function StatusBadge({
  tone,
  children,
}: {
  tone: StatusTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex w-fit items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${TONE_CLASSES[tone]}`}
    >
      {children}
    </span>
  );
}
