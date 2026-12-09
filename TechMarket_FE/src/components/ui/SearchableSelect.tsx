import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Command } from "cmdk";
import { ChevronDown } from "lucide-react";
import {
  Popover,
  PopoverAnchor,
  PopoverContent,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export interface SearchableSelectOption {
  value: string;
  label: string;
}

interface SearchableSelectProps {
  value: string;
  options: SearchableSelectOption[];
  onChange: (value: string) => void;
  placeholder: string;
  ariaLabel?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  inputClassName?: string;
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLocaleLowerCase()
    .trim();
}

export default function SearchableSelect({
  value,
  options,
  onChange,
  placeholder,
  ariaLabel,
  searchPlaceholder = "Nhập để tìm...",
  emptyMessage = "Không tìm thấy kết quả.",
  disabled = false,
  required = false,
  className = "",
  inputClassName = "",
}: SearchableSelectProps) {
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const selectedOption = options.find((option) => option.value === value);
  const normalizedQuery = normalizeSearch(query);
  const filteredOptions = useMemo(() => {
    if (!normalizedQuery) return options;
    return options.filter((option) =>
      normalizeSearch(`${option.label} ${option.value}`).includes(
        normalizedQuery,
      ),
    );
  }, [normalizedQuery, options]);

  useEffect(() => {
    inputRef.current?.setCustomValidity(
      required && !value ? "Vui lòng chọn một mục trong danh sách." : "",
    );
  }, [required, value]);

  const selectOption = (option: SearchableSelectOption) => {
    onChange(option.value);
    setQuery("");
    setOpen(false);
    inputRef.current?.setCustomValidity("");
  };

  const displayedValue = open ? query : (selectedOption?.label ?? "");

  return (
    <Popover
      open={open && !disabled}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (!nextOpen) setQuery("");
      }}
    >
      <Command shouldFilter={false}>
        <div className={cn("relative", className)}>
          <PopoverAnchor asChild>
            <Command.Input
              ref={inputRef}
              aria-label={ariaLabel}
              aria-autocomplete="list"
              aria-haspopup="listbox"
              aria-expanded={open}
              aria-controls={`${id}-options`}
              autoComplete="off"
              required={required && !value}
              disabled={disabled}
              value={displayedValue}
              placeholder={open ? searchPlaceholder : placeholder}
              onFocus={() => {
                setOpen(true);
                setQuery("");
              }}
              onClick={() => setOpen(true)}
              onValueChange={(nextQuery) => {
                setQuery(nextQuery);
                if (
                  value &&
                  normalizeSearch(nextQuery) !==
                    normalizeSearch(selectedOption?.label ?? "")
                ) {
                  onChange("");
                }
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown") setOpen(true);
              }}
              className={cn(
                "flex h-10 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:border-cyan-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600/15 disabled:cursor-not-allowed disabled:opacity-50",
                inputClassName,
              )}
            />
          </PopoverAnchor>
          <ChevronDown
            aria-hidden="true"
            className={`pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </div>
        <PopoverContent
          align="start"
          className="z-[1100] w-[var(--radix-popover-trigger-width)] p-0"
          onOpenAutoFocus={(event) => event.preventDefault()}
        >
          <Command.List
            id={`${id}-options`}
            className="p-1 overflow-y-auto max-h-60"
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option) => (
                <Command.Item
                  key={option.value}
                  value={option.value}
                  onSelect={() => selectOption(option)}
                  className="px-3 py-2 text-sm rounded-md cursor-pointer text-slate-700 aria-selected:bg-cyan-50 aria-selected:text-cyan-800"
                >
                  {option.label}
                </Command.Item>
              ))
            ) : (
              <Command.Empty className="px-3 py-2 text-sm text-slate-500">
                {emptyMessage}
              </Command.Empty>
            )}
          </Command.List>
        </PopoverContent>
      </Command>
    </Popover>
  );
}
