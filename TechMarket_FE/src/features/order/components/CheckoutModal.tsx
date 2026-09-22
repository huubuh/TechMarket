import { useState, useEffect, type FormEvent } from 'react';
import { ShoppingBag, X, MapPin, Truck, Store, AlertCircle } from 'lucide-react';
import { useAuth } from '@/app/hooks';
import { getProvinces, type Province } from '@/services/addressLocationApi';
import { orderApi, type OrderItemData } from '../orderApi';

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
  onClose: () => void;
  onSuccess: (order: OrderItemData) => void;
}

function formatPrice(amount: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(amount) || 0) + ' ₫';
}

export default function CheckoutModal({ listing, onClose, onSuccess }: CheckoutModalProps) {
  const { user } = useAuth();
  const [quantity, setQuantity] = useState(1);
  const [receiverName, setReceiverName] = useState(user?.fullName || '');
  const [receiverPhone, setReceiverPhone] = useState(user?.phone || '');
  const [shippingAddress, setShippingAddress] = useState(user?.address || '');
  const [shippingCity, setShippingCity] = useState(user?.city || '');
  const [shippingMethod, setShippingMethod] = useState<'COD' | 'IN_PERSON'>('COD');
  const [buyerNote, setBuyerNote] = useState('');

  const [provinces, setProvinces] = useState<Province[]>([]);
  const [loadingProvinces, setLoadingProvinces] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const maxQuantity = listing.quantity && listing.quantity > 0 ? listing.quantity : 1;
  const totalPrice = listing.price * quantity;

  useEffect(() => {
    let active = true;
    setLoadingProvinces(true);
    getProvinces()
      .then((data) => {
        if (active) setProvinces(data);
      })
      .catch(() => {
        // Fallback static option if network fails
      })
      .finally(() => {
        if (active) setLoadingProvinces(false);
      });
    return () => {
      active = false;
    };
  }, []);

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

    setSubmitting(true);
    setError(null);

    try {
      const response = await orderApi.createOrder({
        listingId: listing.id,
        quantity,
        receiverName: receiverName.trim(),
        receiverPhone: receiverPhone.trim(),
        shippingAddress: shippingMethod === 'IN_PERSON' ? 'Nhận hàng trực tiếp tại shop' : shippingAddress.trim(),
        shippingCity: shippingCity || 'Toàn quốc',
        shippingMethod,
        paymentMethod: 'COD',
        buyerNote: buyerNote.trim(),
      });

      if (response.success && response.data) {
        onSuccess(response.data);
      } else {
        throw new Error(response.message || 'Tạo đơn hàng thất bại.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi xảy ra khi tạo đơn hàng.');
    } finally {
      setSubmitting(false);
    }
  };

  const primaryImage = listing.images?.find((img) => img.isPrimary)?.url || listing.images?.[0]?.url;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-modal-title"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl transition-all"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-6 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-100 text-cyan-700">
              <ShoppingBag className="h-5 w-5" />
            </div>
            <div>
              <h2 id="checkout-modal-title" className="text-base font-semibold text-slate-900">
                Xác nhận đặt hàng
              </h2>
              <p className="text-xs text-slate-500">Shop: {listing.seller.fullName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 max-h-[80vh] overflow-y-auto space-y-5">
          {error && (
            <div className="flex items-start gap-2 rounded-xl bg-rose-50 p-3 text-xs text-rose-700 border border-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Summary */}
          <div className="flex items-center gap-4 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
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
              <p className="text-xs font-semibold text-rose-600 mt-0.5">{formatPrice(listing.price)}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs text-slate-500">Số lượng mua:</span>
                <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q: number) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    className="px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    -
                  </button>
                  <span className="px-2 text-xs font-semibold text-slate-800">{quantity}</span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q: number) => Math.min(maxQuantity, q + 1))}
                    disabled={quantity >= maxQuantity}
                    className="px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-30"
                  >
                    +
                  </button>
                </div>
                <span className="text-[11px] text-slate-400">(Còn {maxQuantity} SP)</span>
              </div>
            </div>
          </div>

          {/* Shipping Method selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Hình thức nhận hàng</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setShippingMethod('COD')}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                  shippingMethod === 'COD'
                    ? 'border-cyan-600 bg-cyan-50/50 text-cyan-900 ring-1 ring-cyan-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Truck className={`h-5 w-5 ${shippingMethod === 'COD' ? 'text-cyan-600' : 'text-slate-400'}`} />
                <div>
                  <p className="text-xs font-semibold">Giao hàng (COD)</p>
                  <p className="text-[11px] text-slate-500">Thanh toán khi nhận</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setShippingMethod('IN_PERSON')}
                className={`flex items-center gap-2.5 rounded-xl border p-3 text-left transition ${
                  shippingMethod === 'IN_PERSON'
                    ? 'border-cyan-600 bg-cyan-50/50 text-cyan-900 ring-1 ring-cyan-600'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <Store className={`h-5 w-5 ${shippingMethod === 'IN_PERSON' ? 'text-cyan-600' : 'text-slate-400'}`} />
                <div>
                  <p className="text-xs font-semibold">Nhận tại shop</p>
                  <p className="text-[11px] text-slate-500">Xem & test trực tiếp</p>
                </div>
              </button>
            </div>
          </div>

          {/* Receiver Details */}
          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-cyan-600" /> Thông tin nhận hàng
            </h4>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600">Họ và tên</label>
                <input
                  type="text"
                  required
                  value={receiverName}
                  onChange={(e) => setReceiverName(e.target.value)}
                  placeholder="Ví dụ: Nguyễn Văn A"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600">Số điện thoại</label>
                <input
                  type="tel"
                  required
                  value={receiverPhone}
                  onChange={(e) => setReceiverPhone(e.target.value)}
                  placeholder="0912345678"
                  className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
                />
              </div>
            </div>

            {shippingMethod === 'COD' && (
              <>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">Tỉnh / Thành phố</label>
                  <select
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    disabled={loadingProvinces}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
                  >
                    <option value="">-- Chọn Tỉnh / Thành phố --</option>
                    {provinces.map((p: Province) => (
                      <option key={p.code} value={p.name}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600">Địa chỉ chi tiết (Số nhà, Đường, Phường/Xã)</label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Số 12, ngõ 34 Phố ABC, Phường X..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-[11px] font-medium text-slate-600">Ghi chú cho người bán (Không bắt buộc)</label>
              <textarea
                rows={2}
                value={buyerNote}
                onChange={(e) => setBuyerNote(e.target.value)}
                placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs font-normal outline-none focus:border-cyan-500 focus:bg-white"
              />
            </div>
          </div>

          {/* Pricing Total */}
          <div className="flex items-center justify-between rounded-xl bg-cyan-50/70 p-4 border border-cyan-100">
            <div>
              <span className="text-xs text-slate-600">Tổng tiền thanh toán:</span>
              <p className="text-xs text-slate-400">Thanh toán khi nhận hàng (COD)</p>
            </div>
            <span className="text-lg font-bold text-rose-600">{formatPrice(totalPrice)}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-xl bg-cyan-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-cyan-700 disabled:opacity-50"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận đặt hàng'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
