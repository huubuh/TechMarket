import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import EditProfileModal from '@/features/auth/components/EditProfileModal';
import { useAuthStore } from '@/features/auth/authStore';
import { addressQueryKeys } from '@/features/address/queryKeys';
import UserAddressFormDialog from '@/features/address/components/UserAddressFormDialog';
import { userAddressService, formatUserAddress, type UserAddress, type UserAddressPayload } from '@/features/address/services/userAddressService';
import { orderApi, type OrderItemData } from '@/features/order/services/orderApi';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { formatPrice } from '@/lib/format';

export default function OrderBuyerInfoEditor({ order }: { order: OrderItemData }) {
  const [editing, setEditing] = useState(false);
  return editing ? <OrderInfoForm order={order} onClose={() => setEditing(false)} /> : (
    <Button type="button" size="sm" variant="outline" onClick={() => setEditing(true)}>
      <Pencil className="h-4 w-4" />
      {order.shippingMethod === 'DELIVERY' ? 'Sửa địa chỉ và ghi chú' : 'Sửa ghi chú'}
    </Button>
  );
}

function OrderInfoForm({ order, onClose }: { order: OrderItemData; onClose: () => void }) {
  const userId = useAuthStore((state) => state.user?.id);
  const queryClient = useQueryClient();
  const [addressId, setAddressId] = useState('');
  const [note, setNote] = useState(order.buyerNote ?? '');
  const [addressForm, setAddressForm] = useState<{ initial: UserAddress | null } | null>(null);
  const [addressBookModalOpen, setAddressBookModalOpen] = useState(false);
  const delivery = order.shippingMethod === 'DELIVERY';
  const addresses = useQuery({
    queryKey: addressQueryKeys.mine(userId ?? 'anonymous'),
    enabled: delivery,
    queryFn: async () => {
      const response = await userAddressService.list();
      if (!response.success || !response.data) throw new Error(response.message || 'Không tải được địa chỉ.');
      return response.data;
    },
  });
  const quote = useQuery({
    queryKey: [...orderQueryKeys.all, order.id, 'address-quote', addressId, order.updatedAt],
    enabled: Boolean(addressId),
    retry: false,
    queryFn: async () => {
      const response = await orderApi.quoteOrderAddress(order.id, addressId);
      if (!response.success || !response.data) throw new Error(response.message || 'Không tính được phí vận chuyển.');
      return response.data;
    },
  });
  const saveAddress = useMutation({
    mutationFn: async (payload: UserAddressPayload) => {
      const initial = addressForm?.initial;
      const response = initial ? await userAddressService.update(initial.id, payload) : await userAddressService.create(payload);
      if (!response.success || !response.data) throw new Error(response.message || 'Không lưu được địa chỉ.');
      return response.data;
    },
    onSuccess: async (address) => {
      setAddressId(address.id);
      await queryClient.invalidateQueries({ queryKey: addressQueryKeys.mine(userId ?? 'anonymous') });
      await queryClient.invalidateQueries({ queryKey: [...orderQueryKeys.all, order.id, 'address-quote'] });
    },
  });
  const save = useMutation({
    mutationFn: async () => {
      const response = await orderApi.updateOrderInfo(order.id, {
        buyerNote: note.trim(),
        ...(addressId ? { addressId, expectedShippingFee: quote.data!.shippingFee } : {}),
      });
      if (!response.success) throw new Error(response.message || 'Không lưu được thông tin.');
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: orderQueryKeys.all });
      onClose();
    },
  });
  const shippingFee = addressId && quote.data ? quote.data.shippingFee : order.shippingFee;
  const changed = Boolean(addressId) || note.trim() !== (order.buyerNote ?? '');
  const waitingForQuote = Boolean(addressId) && (!quote.data || quote.isFetching || quote.isError);

  return (
    <form className="space-y-3 rounded-[12px] border border-slate-200 bg-white p-4"
      onSubmit={(event) => { event.preventDefault(); if (changed && !waitingForQuote && !save.isPending) save.mutate(); }}>
      <p className="text-sm font-semibold text-slate-900">Sửa thông tin đơn hàng</p>
      {delivery && (
        <div className="space-y-2">
          <label htmlFor={`order-address-${order.id}`} className="block text-xs font-medium text-slate-700">Địa chỉ nhận hàng</label>
          <select id={`order-address-${order.id}`} value={addressId} disabled={save.isPending || addresses.isPending || addresses.isError}
            onChange={(event) => { setAddressId(event.target.value); save.reset(); }}
            className="w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800">
            <option value="">Giữ địa chỉ hiện tại</option>
            {(addresses.data ?? []).map((address) => <option key={address.id} value={address.id}>{formatUserAddress(address)}</option>)}
          </select>
          {addresses.isPending && <p className="text-xs text-slate-500">Đang tải địa chỉ...</p>}
          {addresses.isError && <p role="alert" className="text-xs text-status-danger-strong">{addresses.error.message}</p>}
          <div className="flex flex-wrap gap-2">
            {(addresses.data?.length ?? 5) < 5 && <Button type="button" size="sm" variant="outline" disabled={save.isPending}
              onClick={() => setAddressForm({ initial: null })}>Thêm địa chỉ</Button>}
            {addresses.data?.some((address) => address.id === addressId || (!addressId && address.addressDetail === order.shippingAddress && address.ward === order.shippingWard && address.city === order.shippingCity)) && (
              <Button type="button" size="sm" variant="outline" disabled={save.isPending} onClick={() => setAddressForm({
                initial: addresses.data!.find((address) => address.id === addressId || (!addressId && address.addressDetail === order.shippingAddress && address.ward === order.shippingWard && address.city === order.shippingCity))!,
              })}>Sửa địa chỉ đã chọn</Button>
            )}
          </div>
          <p className="text-xs text-slate-500">
            Địa chỉ được lưu vào sổ địa chỉ. Chỉ cập nhật đơn khi bấm Lưu thay đổi.{' '}
            <button
              type="button"
              onClick={() => setAddressBookModalOpen(true)}
              className="underline"
            >
              Mở sổ địa chỉ
            </button>
          </p>
          {order.paymentMethod === 'VNPAY' && <p className="text-xs text-slate-500">Đơn VNPay chỉ đổi địa chỉ khi phí giao hàng không đổi để giữ đúng số tiền thanh toán.</p>}
          {addressId && quote.isFetching && <p className="text-xs text-slate-500">Đang tính lại phí vận chuyển...</p>}
          {addressId && quote.isError && <p role="alert" className="text-xs text-status-danger-strong">{quote.error.message}</p>}
          {addressId && quote.isError && <Button type="button" size="sm" variant="outline" onClick={() => void quote.refetch()}>Tính lại phí</Button>}
          {addressId && quote.isSuccess && (
            <div aria-live="polite" className="space-y-1 text-xs text-slate-600">
              <p>Phí vận chuyển: {formatPrice(shippingFee)}</p>
              <p className="font-semibold text-slate-900">Tổng mới: {formatPrice(order.totalAmount - order.shippingFee + shippingFee)}</p>
            </div>
          )}
        </div>
      )}
      <label className="block text-xs font-medium text-slate-700">
        Ghi chú cho người bán
        <textarea value={note} onChange={(event) => { setNote(event.target.value); save.reset(); }} maxLength={1000}
          disabled={save.isPending} rows={3} className="mt-2 block w-full resize-y rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal text-slate-800" />
      </label>
      {save.isError && <p role="alert" className="text-xs text-status-danger-strong">{save.error.message}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="outline" disabled={save.isPending} onClick={onClose}>Hủy</Button>
        <Button type="submit" size="sm" disabled={!changed || waitingForQuote || save.isPending}>
          {save.isPending && <Loader2 className="h-4 w-4 animate-spin" />} Lưu thay đổi
        </Button>
      </div>
      {addressForm && <UserAddressFormDialog open initial={addressForm.initial} submitting={saveAddress.isPending}
        onClose={() => setAddressForm(null)} onSubmit={(payload) => saveAddress.mutateAsync(payload)} />}
      <EditProfileModal
        open={addressBookModalOpen}
        initialTab="address"
        onClose={() => setAddressBookModalOpen(false)}
      />
    </form>
  );
}
