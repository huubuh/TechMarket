import { useEffect, useRef, useState } from 'react';
import { ChevronDown, MapPin } from 'lucide-react';
import { Button } from '@/components/ui/button';
import AddressDialog from '@/features/address/components/AddressDialog';
import { useAddressProvinces } from '../hooks/useAddressProvinces';
import { useProvinceDetails } from '../hooks/useProvinceDetails';
import { findLocationByName, joinAddressParts } from '../utils/addressUtils';

interface AddressPickerFieldProps {
  /** Khu vực dạng "phường/xã, tỉnh/thành"; không có số nhà vì địa chỉ tin đăng hiển thị công khai. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

function splitParts(value: string) {
  return value.split(',').map((part) => part.trim()).filter(Boolean);
}

/** Ô khu vực bấm để mở hộp thoại chọn tỉnh/thành, phường/xã như trang hồ sơ. */
export default function AddressPickerField({ value, onChange, disabled = false }: AddressPickerFieldProps) {
  const [open, setOpen] = useState(false);
  const [provinceCode, setProvinceCode] = useState<number | null>(null);
  const [wardCode, setWardCode] = useState<number | null>(null);
  // Các phần chưa khớp được tên địa phương khi mở hộp thoại; phần cuối có thể là phường/xã.
  const pendingParts = useRef<string[] | null>(null);

  const provincesQuery = useAddressProvinces(open);
  const provinceQuery = useProvinceDetails(provinceCode, open);
  const provinces = provincesQuery.provinces;
  const wards = provinceQuery.wards;
  const provinceName = provinces.find((item) => item.code === provinceCode)?.name;

  const openDialog = () => {
    pendingParts.current = splitParts(value);
    setProvinceCode(null);
    setWardCode(null);
    setOpen(true);
  };

  // Điền lại lựa chọn từ khu vực đang có: phần cuối là tỉnh/thành.
  useEffect(() => {
    const parts = pendingParts.current;
    if (!open || !parts || provinces.length === 0 || provinceCode !== null) return;
    const province = parts.length > 0 ? findLocationByName(provinces, parts[parts.length - 1]) : undefined;
    pendingParts.current = province ? parts.slice(0, -1) : null;
    if (province) setProvinceCode(province.code);
  }, [open, provinces, provinceCode]);

  // Sau khi tải phường/xã của tỉnh: phần kế cuối là phường/xã.
  useEffect(() => {
    const parts = pendingParts.current;
    if (!open || !parts || provinceCode === null || provinceQuery.isLoading) return;
    pendingParts.current = null;
    const ward = parts.length > 0 ? findLocationByName(wards, parts[parts.length - 1]) : undefined;
    setWardCode(ward?.code ?? null);
  }, [open, provinceCode, wards, provinceQuery.isLoading]);

  const handleProvinceChange = (code: string) => {
    const next = code ? Number(code) : null;
    pendingParts.current = null;
    setProvinceCode(next);
    setWardCode(null);
    onChange(joinAddressParts(provinces.find((item) => item.code === next)?.name));
  };

  const handleWardChange = (code: string) => {
    const next = code ? Number(code) : null;
    setWardCode(next);
    onChange(joinAddressParts(wards.find((item) => item.code === next)?.name, provinceName));
  };

  const optionsError = provincesQuery.isError || provinceQuery.isError
    ? 'Không tải được danh sách địa chỉ.'
    : null;

  return (
    <>
      <Button
        type="button"
        variant="outline"
        disabled={disabled}
        onClick={openDialog}
        aria-label="Mở chọn khu vực"
        className="mt-1.5 h-auto min-h-11 w-full justify-between rounded-lg px-3 py-2 text-left font-normal"
      >
        <span className="flex min-w-0 items-center gap-2">
          <MapPin className="shrink-0 text-cyan-600" />
          <span className={`truncate ${value ? 'text-slate-900' : 'text-slate-400'}`}>
            {value || 'Chọn tỉnh/thành, phường/xã'}
          </span>
        </span>
        <ChevronDown className="shrink-0 text-cyan-700" />
      </Button>
      <AddressDialog
        open={open}
        onClose={() => setOpen(false)}
        onRetry={() => {
          if (provincesQuery.isError) void provincesQuery.refetch();
          else void provinceQuery.refetch();
        }}
        onProvinceChange={handleProvinceChange}
        onWardChange={handleWardChange}
        provinces={provinces}
        wards={wards}
        selectedProvinceCode={provinceCode}
        selectedWardCode={wardCode}
        loading={provincesQuery.isLoading || (provinceCode !== null && provinceQuery.isLoading)}
        error={optionsError}
      />
    </>
  );
}
