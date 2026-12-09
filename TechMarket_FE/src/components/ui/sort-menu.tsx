import { ArrowUpDown, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface SortMenuProps {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}

// Nút sắp xếp gọn, bấm vào chọn một kiểu sắp xếp.
export function SortMenu({ options, value, onChange }: SortMenuProps) {
  const current = options.find((option) => option.value === value) ?? options[0];
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost"
          type="button"
          aria-label={`Sắp xếp: ${current.label}`}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-sm font-medium text-slate-800 ring-1 ring-slate-200 hover:bg-slate-50"
        >
          <ArrowUpDown className="h-3.5 w-3.5 text-slate-500" />
          <span>Sắp xếp <span className="font-semibold">{current.label}</span></span>
          <ChevronDown className="h-3.5 w-3.5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48 p-1.5">
        <DropdownMenuRadioGroup value={current.value} onValueChange={onChange}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
