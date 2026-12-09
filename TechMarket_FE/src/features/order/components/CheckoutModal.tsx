import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, MapPin, Truck, Store, AlertCircle } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { orderApi, type CreateOrderPayload, type OrderItemData } from '../services/orderApi';
import { useAddressProvinces } from '@/features/address';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { Button, Input, Modal } from '@/components/ui/antd';

interface CheckoutModalProps {
  listing: {
    id: string;
    title: string;
    price: number;
    quantity?: number;
    images?: Array<{ url: string; isPrimary?: boolean }>;
    seller: {
      id: string;
      fullName: string;
    };
  };
  /** Mua theo đề nghị đã chốt: giá thỏa thuận, một món. */
  offer?: { id: string; price: number };
  onClose: () => void;
  onSuccess: (order: OrderItemData) => void;
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount) || 0) + ' ₫';
}

export default function CheckoutModal({ listing, offer, onClose, onSuccess }: CheckoutModalProps) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { provinceOptions: provinces, isLoading: loadingProvinces } = useAddressProvinces();
  const [quantity, setQuantity] = useState(1);
  const [receiverName, setReceiverName] = useState(user?.fullName || '');
  const [receiverPhone, setReceiverPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [shippingCity, setShippingCity] = useState(user?.city || '');
  const [shippingMethod, setShippingMethod] = useState<'COD' | 'IN_PERSON'>('COD');
  const [buyerNote, setBuyerNote] = useState('');


  const createOrderMutation = useMutation({
    mutationFn: (payload: CreateOrderPayload) => orderApi.createOrder(payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.detail(listing.id) }),
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.bought(user?.id ?? 'anonymous') }),
      ]);
    },
  });
  const submitting = createOrderMutation.isPending;
  const [error, setError] = useState<string | null>(null);

  const maxQuantity = listing.quantity && listing.quantity > 0 ? listing.quantity : 1;
  const unitPrice = offer ? offer.price : listing.price;
  const totalPrice = unitPrice * quantity;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!receiverName.trim()) {
      setError('Vui lòng nhập tên người nhận.');
      return;
    }
    if (!receiverPhone.trim()) {
      setError('Vui lòng nhập số điện thoại người nhận.');
      return;
    }
    if (shippingMethod === 'COD' && (!shippingAddress.trim() || !shippingCity.trim())) {
      setError('Vui lòng nhập đầy đủ địa chỉ giao hàng và tỉnh/thành phố.');
      return;
    }

    setError(null);

    try {
      const response = await createOrderMutation.mutateAsync({
        listingId: listing.id,
        quantity,
        receiverName: receiverName.trim(),
        receiverPhone: receiverPhone.trim(),
        shippingAddress: shippingMethod === 'IN_PERSON' ? 'Nhận hàng trực tiếp tại shop' : shippingAddress.trim(),
        shippingCity: shippingCity || 'Toàn quốc',
        shippingMethod,
        paymentMethod: 'COD',
        buyerNote: buyerNote.trim(),
        offerId: offer?.id,
      });

      if (response.success && response.data) {
        onSuccess(response.data);
      } else {
        throw new Error(response.message || 'Tạo đơn hàng thất bại.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo đơn hàng.');
    }
  };

  const primaryImage = listing.images?.find((img) => img.isPrimary)?.url || listing.images?.[0]?.url;

  return (
    <Modal
      open
      centered
      onCancel={onClose}
      footer={null}
      width={512}
      title={(
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Xác nhận đặt hàng
            </h2>
            <p className="text-xs font-normal text-slate-500">
              Shop: {listing.seller.fullName}
            </p>
          </div>
        </div>
      )}
      styles={{ body: { padding: 0 } }}
    >
        <form onSubmit={handleSubmit} className="max-h-[80vh] space-y-5 overflow-y-auto p-6">
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-status-danger-soft p-3 text-xs text-status-danger-strong border border-status-danger-border">
              <AlertCircle className="h-4 w-4 shrink-0 text-status-danger mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Summary */}
          <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
              {primaryImage ? (
                <img src={primaryImage} alt="" className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center bg-slate-100 text-xs text-slate-400">
                  Không ảnh
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-slate-800">{listing.title}</h3>
              <p className="tm-price mt-0.5 text-xs font-semibold">{formatPrice(unitPrice)}</p>
              {offer ? (
                <p className="mt-2 text-xs text-status-success">Giá đã thỏa thuận · 1 sản phẩm</p>
              ) : (
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-xs text-slate-500">Số lượng mua:</span>
                  <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                    <Button
                      htmlType="button"
                      type="text"
                      aria-label="Giảm số lượng"
                      onClick={() => setQuantity((q: number) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="!h-auto !px-2 !py-0.5 !text-xs !font-medium"
                    >
                      -
                    </Button>
                    <span className="px-2 text-xs font-semibold text-slate-800">{quantity}</span>
                    <Button
                      htmlType="button"
                      type="text"
                      aria-label="Tăng số lượng"
                      onClick={() => setQuantity((q: number) => Math.min(maxQuantity, q + 1))}
                      disabled={quantity >= maxQuantity}
                      className="!h-auto !px-2 !py-0.5 !text-xs !font-medium"
                    >
                      +
                    </Button>
                  </div>
                  <span className="text-xs text-slate-400">(Còn {maxQuantity} SP)</span>
                </div>
              )}
            </div>
          </div>

          {/* Shipping Method selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Hình thức nhận hàng</label>
            <div className="grid grid-cols-2 gap-3">
              <Button
                htmlType="button"
                block
                onClick={() => setShippingMethod('COD')}
                className={`!h-auto !justify-start !whitespace-normal !p-3 !text-left ${
                  shippingMethod === 'COD'
                    ? '!border-cyan-600 !bg-cyan-50/50 !text-cyan-900 ring-1 ring-cyan-600'
                    : '!border-slate-200 !bg-white !text-slate-700 hover:!border-slate-300'
                }`}
              >
                <Truck className={`h-5 w-5 ${shippingMethod === 'COD' ? 'text-cyan-600' : 'text-slate-400'}`} />
                <div>
                  <p className="text-xs font-semibold">Giao hàng (COD)</p>
                  <p className="text-xs text-slate-500">Thanh toán khi nhận</p>
                </div>
              </Button>

              <Button
                htmlType="button"
                block
                onClick={() => setShippingMethod('IN_PERSON')}
                className={`!h-auto !justify-start !whitespace-normal !p-3 !text-left ${
                  shippingMethod === 'IN_PERSON'
                    ? '!border-cyan-600 !bg-cyan-50/50 !text-cyan-900 ring-1 ring-cyan-600'
                    : '!border-slate-200 !bg-white !text-slate-700 hover:!border-slate-300'
                }`}
              >
                <Store className={`h-5 w-5 ${shippingMethod === 'IN_PERSON' ? 'text-cyan-600' : 'text-slate-400'}`} />
                <div>
                  <p className="text-xs font-semibold">Nhận tại shop</p>
                  <p className="text-xs text-slate-500">Xem & test trực tiếp</p>
                </div>
              </Button>
            </div>
          </div>

          {/* Receiver Details */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cyan-600" /> Thông tin nhận hàng
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">Họ và tên</label>
                <Input
                  type="text"
                  required
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600">Số điện thoại</label>
                <Input
                  type="tel"
                  required
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="0912345678"
                  className="mt-1"
                />
              </div>
            </div>

            {shippingMethod === 'COD' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-slate-600">Tỉnh / Thành phố</label>
                  <SearchableSelect
                    ariaLabel="Tỉnh / Thành phố nhận hàng"
                    value={shippingCity}
                    onChange={setShippingCity}
                    disabled={loadingProvinces}
                    placeholder="-- Chọn Tỉnh / Thành phố --"
                    searchPlaceholder="Nhập tên tỉnh/thành phố..."
                    options={provinces.map((province) => ({ value: province.name, label: province.name }))}
                    inputClassName="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 pr-8 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-600">Địa chỉ chi tiết (Số nhà, Đường, Phường/Xã)</label>
                  <Input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Số 12, ngõ 34 Phố ABC, Phường X..."
                    className="mt-1"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-600">Ghi chú cho người bán (Không bắt buộc)</label>
              <Input.TextArea
                rows={2}
                value={buyerNote}
                onChange={(e) => setBuyerNote(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                className="mt-1"
              />
            </div>
          </div>

          {/* Pricing Total */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <div>
              <span className="text-xs text-slate-600">Tổng tiền thanh toán:</span>
              <p className="text-xs text-slate-400">Thanh toán khi nhận hàng (COD)</p>
            </div>
            <span className="tm-price text-lg font-bold">{formatPrice(totalPrice)}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              htmlType="button"
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="primary" htmlType="submit" loading={submitting}>
              {submitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
            </Button>
          </div>
        </form>
    </Modal>
  );
}
