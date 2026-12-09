import { Input } from "@/components/ui/input";
import { PACKAGE_PRESETS, type PackageSizeInput } from "@/features/listing/config/listingFormConfig";

interface ListingPackageFieldsProps {
  value: PackageSizeInput;
  onChange: (value: PackageSizeInput) => void;
  disabled?: boolean;
  inputClass: string;
}

const labelClass = "block text-sm font-medium text-slate-700";
const SIZE_FIELDS = [
  { key: "lengthCm", label: "Dài" },
  { key: "widthCm", label: "Rộng" },
  { key: "heightCm", label: "Cao" },
] as const;

export default function ListingPackageFields({ value, onChange, disabled, inputClass }: ListingPackageFieldsProps) {
  const update = (key: keyof PackageSizeInput, next: string) => onChange({ ...value, [key]: next });
  const isPreset = (size: PackageSizeInput) =>
    (Object.keys(size) as (keyof PackageSizeInput)[]).every((key) => Number(size[key]) === Number(value[key]));

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">
        Ước tính cả bao bì để tính phí ship.
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PACKAGE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            disabled={disabled}
            onClick={() => onChange(preset.size)}
            aria-pressed={isPreset(preset.size)}
            className={`rounded-lg border px-3 py-2 text-left transition disabled:opacity-50 ${
              isPreset(preset.size)
                ? "border-cyan-600 bg-cyan-50"
                : "border-slate-200 hover:border-slate-300 hover:bg-slate-50"
            }`}
          >
            <span className="block text-sm font-medium text-slate-900">{preset.label}</span>
            <span className="block text-xs text-slate-500">{preset.hint}</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <label className={labelClass}>
          Nặng (kg) <span className="text-status-danger">*</span>
          <Input required disabled={disabled} type="number" min="0.01" max="50" step="0.01" inputMode="decimal"
            value={value.weightKg} onChange={(event) => update("weightKg", event.target.value)}
            placeholder="1.5" className={inputClass} />
        </label>
        {SIZE_FIELDS.map((field) => (
          <label key={field.key} className={labelClass}>
            {field.label} (cm) <span className="text-status-danger">*</span>
            <Input required disabled={disabled} type="number" min="1" max="200" step="1" inputMode="numeric"
              value={value[field.key]} onChange={(event) => update(field.key, event.target.value)}
              className={inputClass} />
          </label>
        ))}
      </div>
    </div>
  );
}
