import { useState } from 'react';
import { Loader2, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useConfirm } from '@/components/ui/useConfirm';
import UserAddressFormDialog from './UserAddressFormDialog';
import { useUserAddresses } from '../hooks/useUserAddresses';
import { formatUserAddress, type UserAddress } from '../services/userAddressService';

export default function AddressBook() {
  const { addresses, canAdd, isLoading, isError, create, update, remove, setDefault } = useUserAddresses();
  const confirm = useConfirm();
  const [editing, setEditing] = useState<UserAddress | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const busy = remove.isPending || setDefault.isPending;

  const openForm = (address: UserAddress | null) => {
    setEditing(address);
    setFormOpen(true);
  };

  const run = async (action: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Thao tác thất bại.');
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-slate-700">Sổ địa chỉ</span>
        {canAdd && (
          <Button type="button" variant="outline" size="sm" onClick={() => openForm(null)}>
            <Plus className="h-4 w-4" /> Thêm địa chỉ
          </Button>
        )}
      </div>

      {isLoading ? (
        <p className="flex items-center gap-2 text-xs text-slate-500">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải địa chỉ...
        </p>
      ) : isError ? (
        <p className="text-xs text-status-danger-strong">Không tải được sổ địa chỉ.</p>
      ) : addresses.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 p-3 text-xs text-slate-500">
          Chưa có địa chỉ. Thêm địa chỉ để đặt hàng và đăng tin.
        </p>
      ) : (
        <ul className="space-y-2">
          {addresses.map((address) => (
            <li key={address.id} className="flex items-start gap-3 rounded-lg border border-slate-200 bg-white p-3">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cyan-600" />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-slate-800">{formatUserAddress(address)}</p>
                {address.defaultAddress ? (
                  <span className="mt-1 inline-block rounded bg-cyan-50 px-1.5 py-0.5 text-[11px] font-semibold text-cyan-700">
                    Mặc định
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void run(() => setDefault.mutateAsync(address.id))}
                    className="mt-1 text-xs font-medium text-cyan-700 hover:underline disabled:opacity-50"
                  >
                    Đặt làm mặc định
                  </button>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button type="button" variant="ghost" size="icon" aria-label="Sửa địa chỉ" onClick={() => openForm(address)}>
                  <Pencil className="h-4 w-4" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Xóa địa chỉ"
                  disabled={busy}
                  onClick={async () => {
                    const ok = await confirm({
                      title: 'Xóa địa chỉ này?',
                      description: formatUserAddress(address),
                      confirmText: 'Xóa',
                      danger: true,
                    });
                    if (ok) void run(() => remove.mutateAsync(address.id));
                  }}
                >
                  <Trash2 className="h-4 w-4 text-status-danger" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {!canAdd && <p className="text-xs text-slate-500">Đã đạt tối đa 5 địa chỉ.</p>}
      {actionError && <p role="alert" className="text-xs text-status-danger-strong">{actionError}</p>}

      <UserAddressFormDialog
        open={formOpen}
        initial={editing}
        submitting={create.isPending || update.isPending}
        onClose={() => setFormOpen(false)}
        onSubmit={(payload) => (editing
          ? update.mutateAsync({ id: editing.id, payload })
          : create.mutateAsync(payload))}
      />
    </div>
  );
}
