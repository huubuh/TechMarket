import { useEffect, useState } from 'react';

import AddressDialog from './AddressDialog';
import { useAddressProvinces } from '../hooks/useAddressProvinces';
import { useProvinceDetails } from '../hooks/useProvinceDetails';
import { findLocationByName } from '../utils/addressUtils';
import type { UserAddress, UserAddressPayload } from '../services/userAddressService';

interface UserAddressFormDialogProps {
  open: boolean;
  initial?: UserAddress | null;
  submitting: boolean;
  onClose: () => void;
  onSubmit: (payload: UserAddressPayload) => Promise<unknown>;
}

export default function UserAddressFormDialog({ open, initial, submitting, onClose, onSubmit }: UserAddressFormDialogProps) {
  const [provinceCode, setProvinceCode] = useState<number | null>(null);
  const [wardCode, setWardCode] = useState<number | null>(null);
  const [addressDetail, setAddressDetail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const provincesQuery = useAddressProvinces(open);
  const provinceQuery = useProvinceDetails(provinceCode, open);
  const provinces = provincesQuery.provinces;
  const wards = provinceQuery.wards;

  useEffect(() => {
    if (!open) return;
    setAddressDetail(initial?.addressDetail ?? '');
    setProvinceCode(null);
    setWardCode(null);
    setError(null);
  }, [open, initial]);

  useEffect(() => {
    if (!open || !initial || provinces.length === 0) return;
    setProvinceCode((current) => current ?? findLocationByName(provinces, initial.city)?.code ?? null);
  }, [open, initial, provinces]);

  useEffect(() => {
    if (!open || !initial || wards.length === 0) return;
    setWardCode((current) => current ?? findLocationByName(wards, initial.ward)?.code ?? null);
  }, [open, initial, wards]);

  const handleSubmit = async () => {
    const city = provinces.find((item) => item.code === provinceCode)?.name;
    const ward = wards.find((item) => item.code === wardCode)?.name;
    if (!city || !ward || !addressDetail.trim()) {
      setError('Vui lòng chọn tỉnh/thành, phường/xã và nhập địa chỉ cụ thể.');
      return;
    }
    setError(null);
    try {
      await onSubmit({ addressDetail: addressDetail.trim(), ward, city });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được địa chỉ.');
    }
  };

  return (
    <AddressDialog
      open={open}
      onClose={onClose}
      onSubmit={() => void handleSubmit()}
      onRetry={() => {
        if (provincesQuery.isError) void provincesQuery.refetch();
        else void provinceQuery.refetch();
      }}
      onProvinceChange={(value) => {
        setProvinceCode(value ? Number(value) : null);
        setWardCode(null);
      }}
      onWardChange={(value) => setWardCode(value ? Number(value) : null)}
      provinces={provinces}
      wards={wards}
      selectedProvinceCode={provinceCode}
      selectedWardCode={wardCode}
      address={addressDetail}
      setAddress={setAddressDetail}
      loading={provincesQuery.isLoading || (provinceCode !== null && provinceQuery.isLoading)}
      error={provincesQuery.isError || provinceQuery.isError ? 'Không tải được danh sách địa chỉ.' : null}
      submitError={error}
      submitting={submitting}
    />
  );
}
