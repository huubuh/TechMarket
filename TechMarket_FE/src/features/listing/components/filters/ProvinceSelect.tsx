import { MapPin } from 'lucide-react';
import SearchableSelect from '@/components/ui/SearchableSelect';
import type { ProvinceOption } from '@/features/address';

interface ProvinceSelectProps {
  value: string;
  onChange: (value: string) => void;
  provinceOptions: ProvinceOption[];
  loading: boolean;
  error: boolean;
}

// Ô chọn tỉnh thành có tìm kiếm.
export default function ProvinceSelect({ value, onChange, provinceOptions, loading, error }: ProvinceSelectProps) {
  return (
    <div className="relative">
      <MapPin className="pointer-events-none absolute left-2.5 top-1/2 z-10 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <SearchableSelect
        ariaLabel="Khu vực, tỉnh thành"
        disabled={loading || error}
        value={value}
        onChange={onChange}
        placeholder="Tất cả tỉnh thành"
        searchPlaceholder="Tìm tỉnh/thành phố..."
        options={[
          { value: '', label: 'Tất cả tỉnh thành' },
          ...provinceOptions.map((province) => ({ value: province.code, label: province.name })),
        ]}
        inputClassName="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-8 text-sm font-medium text-slate-800 outline-none transition focus:border-cyan-400 focus:bg-white"
      />
      {error && (
        <p className="mt-1 text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</p>
      )}
    </div>
  );
}
