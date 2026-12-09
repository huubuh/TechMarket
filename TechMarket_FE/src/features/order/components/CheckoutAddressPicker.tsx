import { Loader2, Plus } from 'lucide-react';

import { Button } from '@/components/ui/antd';
import { formatUserAddress, type UserAddress } from '@/features/address/services/userAddressService';

interface CheckoutAddressPickerProps {
  addresses: UserAddress[];
  selectedId?: string;
  isLoading: boolean;
  canAdd: boolean;
  onSelect: (id: string) => void;
  onAdd: () => void;
}

export default function CheckoutAddressPicker({ addresses, selectedId, isLoading, canAdd, onSelect, onAdd }: CheckoutAddressPickerProps) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-700">Địa chỉ nhận hàng</p>
        {canAdd && (
          <Button htmlType="button" type="link" size="small" onClick={onAdd} className="!p-0 !text-xs">
            <Plus className="h-3.5 w-3.5" /> Thêm địa chỉ
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải địa chỉ...
        </p>
      ) : addresses.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
          Chưa có địa chỉ. Bấm "Thêm địa chỉ" để tiếp tục đặt hàng.
        </p>
      ) : (
        <div className="space-y-2" role="radiogroup" aria-label="Chọn địa chỉ nhận hàng">
          {addresses.map((address) => {
            const active = address.id === selectedId;
            return (
              <label
                key={address.id}
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-sm ${active ? 'border-cyan-600 bg-cyan-50/50' : 'border-slate-200 hover:border-slate-300'}`}
              >
                <input
                  type="radio"
                  name="checkout-address"
                  checked={active}
                  onChange={() => onSelect(address.id)}
                  className="h-4 w-4 shrink-0 accent-cyan-600"
                />
                <span className="min-w-0 flex-1 leading-snug text-slate-800">{formatUserAddress(address)}</span>
                {address.defaultAddress && (
                  <span className="shrink-0 rounded bg-cyan-100 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-700">Mặc định</span>
                )}
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
