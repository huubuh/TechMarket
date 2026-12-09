import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface ListingSelectOption {
  value: string;
  label: string;
}

interface ListingSelectFieldProps {
  value: string;
  options: ListingSelectOption[];
  onValueChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  id?: string;
  ariaLabel: string;
  className?: string;
  disabled?: boolean;
}

export default function ListingSelectField({
  value,
  options,
  onValueChange,
  placeholder,
  required = false,
  id,
  ariaLabel,
  className = "mt-1.5 h-11 w-full bg-slate-50 focus:bg-white",
  disabled = false,
}: ListingSelectFieldProps) {
  return (
    <Select
      value={value}
      required={required}
      onValueChange={(nextValue) => { if (nextValue) onValueChange(nextValue); }}
      disabled={disabled}
    >
      <SelectTrigger id={id} aria-label={ariaLabel} className={className} disabled={disabled}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
