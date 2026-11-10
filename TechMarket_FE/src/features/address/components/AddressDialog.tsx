import { Button as AntButton, Input as AntInput, Modal } from '@/components/ui/antd';
import SearchableSelect from '@/components/ui/SearchableSelect';
import type { Province, Ward } from '@/features/address';

interface AddressDialogProps {
  open: boolean;
  onClose: () => void;
  /** Xử lý khi bấm XONG; nếu không truyền thì chỉ đóng hộp thoại. */
  onSubmit?: () => void;
  onRetry: () => void;
  onProvinceChange: (value: string) => void;
  onWardChange: (value: string) => void;
  provinces: Province[];
  wards: Ward[];
  selectedProvinceCode: number | null;
  selectedWardCode: number | null;
  /** Bỏ trống thì không có ô địa chỉ cụ thể (khu vực tin đăng không ghi số nhà). */
  address?: string;
  setAddress?: (value: string) => void;
  loading: boolean;
  error: string | null;
  submitError?: string | null;
  submitting?: boolean;
}

export default function AddressDialog({
  open,
  onClose,
  onSubmit,
  onRetry,
  onProvinceChange,
  onWardChange,
  provinces,
  wards,
  selectedProvinceCode,
  selectedWardCode,
  address,
  setAddress,
  loading,
  error,
  submitError,
  submitting = false,
}: AddressDialogProps) {
  if (!open) return null;

  return (
    <Modal
      open
      title="Địa chỉ"
      onCancel={onClose}
      footer={null}
      width={448}
      centered
      styles={{ body: { padding: 0, maxHeight: '75vh', overflowY: 'auto' } }}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          // Bấm XONG chỉ lưu địa chỉ, không gửi cả biểu mẫu bên ngoài.
          event.stopPropagation();
          (onSubmit ?? onClose)();
        }}
        className="max-h-[75vh] overflow-y-auto"
      >
        <div className="space-y-2.5 p-4 sm:p-5">
          {error && (
            <div className="flex items-center justify-between gap-3 rounded-lg border border-status-danger-border bg-status-danger-soft px-3 py-2.5 text-xs text-status-danger-strong">
              <span>{error}</span>
              <AntButton
                htmlType="button"
                type="link"
                size="small"
                onClick={onRetry}
                className="!h-auto !shrink-0 !p-0 !font-semibold"
              >
                Thử lại
              </AntButton>
            </div>
          )}

          <SearchableSelect
            required
            ariaLabel="Tỉnh / thành phố"
            value={selectedProvinceCode === null ? '' : String(selectedProvinceCode)}
            onChange={onProvinceChange}
            disabled={loading || provinces.length === 0}
            placeholder={loading && provinces.length === 0 ? 'Đang tải...' : 'Chọn tỉnh / thành phố'}
            searchPlaceholder="Tìm tỉnh/thành phố..."
            options={provinces.map((province) => ({ value: String(province.code), label: province.name }))}
            inputClassName="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 pr-10 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          />

          <SearchableSelect
            required
            ariaLabel="Phường / xã"
            disabled={loading || selectedProvinceCode === null || wards.length === 0}
            value={selectedWardCode === null ? '' : String(selectedWardCode)}
            onChange={onWardChange}
            placeholder={loading && selectedProvinceCode !== null && wards.length === 0 ? 'Đang tải...' : 'Chọn phường / xã'}
            searchPlaceholder="Tìm phường/xã..."
            options={wards.map((ward) => ({ value: String(ward.code), label: ward.name }))}
            inputClassName="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 pr-10 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
          />

          {setAddress && (
            <AntInput
              type="text"
              required
              maxLength={255}
              aria-label="Địa chỉ cụ thể"
              placeholder="Địa chỉ cụ thể"
              value={address}
              onChange={(event) => setAddress(event.target.value)}
            />
          )}

          {submitError && (
            <p role="alert" className="text-xs text-status-danger-strong">{submitError}</p>
          )}
        </div>

        <div className="border-t border-slate-100 p-4 sm:p-5">
          <AntButton type="primary" htmlType="submit" block loading={submitting} className="!h-12">
            XONG
          </AntButton>
        </div>
      </form>
    </Modal>
  );
}
