import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface FilterChipProps {
  label: string;
  // Giá trị đang lọc, hiện sau tên chip khi có.
  value?: string;
  // Tô chip khi đang lọc dù không ghi giá trị lên chip.
  active?: boolean;
  // Số mục đang chọn, hiện thay cho giá trị khi chọn nhiều.
  badge?: number;
  title: string;
  // Bảng chọn rộng hơn cho nội dung lớn như biểu đồ.
  wide?: boolean;
  onClear?: () => void;
  // Truyền hàm để nội dung tự đóng bảng chọn khi cần.
  children: ReactNode | ((close: () => void) => ReactNode);
}

// Nút lọc dạng chip, bấm vào mở bảng chọn.
export function FilterChip({ label, value, active, badge, title, wide, onClear, children }: FilterChipProps) {
  const [open, setOpen] = useState(false);
  const highlighted = Boolean(value || active || badge);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="ghost"
          type="button"
          className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition ${
            highlighted
              ? "bg-sage-200 text-sage-900 ring-1 ring-sage-300 hover:bg-sage-300 hover:text-sage-900"
              : "bg-white text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
          }`}
        >
          <span>{value ? `${label}: ${value}` : label}</span>
          {badge ? (
            <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-sage-900 px-1 text-xs font-semibold text-white">
              {badge}
            </span>
          ) : null}
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </PopoverTrigger>
      {/* Không tự focus vào nội dung để thanh kéo hay ô nhập không bật nhãn khi vừa mở. */}
      <PopoverContent
        className={`${wide ? "w-[22rem]" : "w-72"} rounded-xl p-4`}
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        {(title || onClear) && <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{title}</h3>
          {onClear && (
            <Button variant="ghost"
              type="button"
              onClick={onClear}
              className="h-auto p-0 text-xs font-semibold text-slate-600 underline-offset-2 hover:text-slate-900 hover:underline"
            >
              Xóa
            </Button>
          )}
        </div>}
        {typeof children === "function" ? children(() => setOpen(false)) : children}
      </PopoverContent>
    </Popover>
  );
}
