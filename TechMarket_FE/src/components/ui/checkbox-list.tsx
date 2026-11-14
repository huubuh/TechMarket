import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

export interface CheckboxListOption {
  value: string;
  label: string;
}

interface CheckboxListProps {
  ariaLabel: string;
  options: CheckboxListOption[];
  value: string[];
  onChange: (value: string[]) => void;
  // Số kết quả theo từng giá trị (khóa viết thường cũng được) và tổng khi chưa chọn gì.
  // Không truyền thì nút chỉ ghi "Áp dụng".
  counts?: Partial<Record<string, number>>;
  total?: number;
  // Có nút "Xem N sản phẩm" thì chỉ áp dụng khi bấm nút, không thì áp dụng ngay khi tick.
  withApplyButton?: boolean;
}

// Danh sách ô tick chọn nhiều giá trị, dùng trong bảng lọc.
export function CheckboxList({
  ariaLabel,
  options,
  value,
  onChange,
  counts,
  total = 0,
  withApplyButton = false,
}: CheckboxListProps) {
  const idPrefix = useId();
  // Các giá trị đang tick, chưa áp dụng.
  const [draft, setDraft] = useState<string[] | null>(null);
  const current = draft ?? value;
  const countOf = (option: string) => counts?.[option] ?? counts?.[option.toLowerCase()] ?? 0;
  const resultCount = current.length ? current.reduce((sum, option) => sum + countOf(option), 0) : total;
  const noResult = Boolean(counts) && resultCount === 0;

  const toggle = (option: string, checked: boolean) => {
    const next = options
      .map((item) => item.value)
      .filter((item) => (item === option ? checked : current.includes(item)));
    if (withApplyButton) setDraft(next);
    else onChange(next);
  };

  return (
    <div>
      <div role="group" aria-label={ariaLabel} className="max-h-72 space-y-1 overflow-y-auto">
        {options.map((option) => {
          const id = `${idPrefix}-${option.value}`;
          return (
            <label
              key={option.value}
              htmlFor={id}
              className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <Checkbox
                id={id}
                checked={current.includes(option.value)}
                onCheckedChange={(checked) => toggle(option.value, checked === true)}
              />
              {option.label}
            </label>
          );
        })}
      </div>

      {withApplyButton && (
        <Button
          type="button"
          className="mt-4 w-full"
          disabled={noResult}
          onClick={() => {
            setDraft(null);
            onChange(current);
          }}
        >
          {!counts ? "Áp dụng" : noResult ? "Không có sản phẩm" : `Xem ${resultCount} sản phẩm`}
        </Button>
      )}
    </div>
  );
}
