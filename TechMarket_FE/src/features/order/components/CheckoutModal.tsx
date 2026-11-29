import { useState, type FormEvent, type ReactNode } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ShoppingBag, Truck, Store, AlertCircle, Banknote, CreditCard } from 'lucide-react';

import { useAuthStore } from '@/features/auth/authStore';
import { useMyProfile } from '@/features/auth/hooks/useMyProfile';
import EditProfileModal from '@/features/auth/components/EditProfileModal';
import {
  orderApi,
  type CreateOrderPayload,
  type OrderItemData,
  type PaymentMethod,
  type ShippingMethod,
} from '../services/orderApi';
import { useUserAddresses } from '@/features/address/hooks/useUserAddresses';
import UserAddressFormDialog from '@/features/address/components/UserAddressFormDialog';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import { orderQueryKeys } from '@/features/order/queryKeys';
import CheckoutAddressPicker from '@/features/order/components/CheckoutAddressPicker';
import CheckoutPriceSummary from '@/features/order/components/CheckoutPriceSummary';
import { useShippingQuote } from '@/features/order/hooks/useShippingQuote';
import { formatPrice } from '@/lib/format';
import { Button, Input, Modal } from '@/components/ui/antd';

interface CheckoutModalProps {
  listing: {
    id: string;
    title: string;
    price: number;
    quantity?: number;
    images?: Array<{ url: string; isPrimary?: boolean }>;
    /** Khu vực của tin; tin cá nhân lấy theo địa chỉ người bán. */
    city?: string | null;
    listingScope?: 'PERSONAL' | 'SHOP';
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

const SECTION_TITLE = 'mb-2 block text-xs font-semibold text-slate-700';

function ChoiceButton({ active, icon: Icon, label, onClick }: {
  active: boolean;
  icon: typeof Truck;
  label: ReactNode;
  onClick: () => void;
}) {
  return (
    <Button
      htmlType="button"
      block
      onClick={onClick}
      className={`!h-11 !justify-center !gap-2 !px-3 !text-sm !font-medium ${active
        ? '!border-cyan-600 !bg-cyan-50/50 !text-cyan-900 ring-1 ring-cyan-600'
        : '!border-slate-200 !bg-white !text-slate-700 hover:!border-slate-300'}`}
    >
      <Icon className={`h-4 w-4 ${active ? 'text-cyan-600' : 'text-slate-400'}`} />
      <span>{label}</span>
    </Button>
  );
}

export default function CheckoutModal({ listing, offer, onClose, onSuccess }: CheckoutModalProps) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { profile, hasContactInfo, isLoading: loadingProfile } = useMyProfile();
  const contactMissing = !loadingProfile && !hasContactInfo;
  const phoneMissing = !loadingProfile && !profile?.phone?.trim();
  const addressBook = useUserAddresses();
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const selectedAddress = addressBook.addresses.find((address) => address.id === selectedAddressId)
    ?? addressBook.defaultAddress;
  const [quantity, setQuantity] = useState(1);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [buyerNote, setBuyerNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Giữ mã yêu cầu để không tạo đơn trùng.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const delivery = shippingMethod === 'DELIVERY';
  // Cảnh báo khi người bán ở khác tỉnh.
  const personalMeetup = !delivery && listing.listingScope === 'PERSONAL';
  const buyerCity = selectedAddress?.city ?? profile?.city ?? '';
  const differentArea = Boolean(listing.city && buyerCity && !listing.city.includes(buyerCity));
  const maxQuantity = listing.quantity && listing.quantity > 0 ? listing.quantity : 1;
  const unitPrice = offer ? offer.price : listing.price;
  const subtotal = unitPrice * quantity;

  const buildPayload = (): CreateOrderPayload => ({
    listingId: listing.id,
    quantity,
    addressId: delivery ? selectedAddress?.id : undefined,
    shippingMethod,
    paymentMethod,
    buyerNote: buyerNote.trim(),
    offerId: offer?.id,
  });

  const quote = useShippingQuote(buildPayload(), delivery && !contactMissing && Boolean(selectedAddress));
  const shippingFee = delivery ? quote.shippingFee : 0;

  const createOrderMutation = useMutation({
    mutationFn: (payload: CreateOrderPayload) => orderApi.createOrder(payload, idempotencyKey),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.detail(listing.id) }),
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.lists }),
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.bought(user?.id ?? 'anonymous') }),
      ]);
    },
  });
  const [redirecting, setRedirecting] = useState(false);
  const submitting = createOrderMutation.isPending || redirecting;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (delivery && !selectedAddress) {
      setError('Vui lòng chọn địa chỉ nhận hàng.');
      return;
    }
    if (delivery && shippingFee === null) {
      setError('Chưa tính được phí vận chuyển, vui lòng thử lại.');
      return;
    }

    setError(null);
    try {
      const response = await createOrderMutation.mutateAsync(buildPayload());
      if (!response.success || !response.data) throw new Error(response.message || 'Tạo đơn hàng thất bại.');
      const order = response.data;
      if (paymentMethod !== 'VNPAY') {
        onSuccess(order);
        return;
      }
      setRedirecting(true);
      try {
        const payment = await orderApi.createVnPayUrl(order.id);
        if (!payment.success || !payment.data) throw new Error(payment.message);
        window.location.assign(payment.data.paymentUrl);
      } catch {
        // Đơn đã tạo, có thể thanh toán lại sau.
        setRedirecting(false);
        onSuccess(order);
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
          {phoneMissing && (
            <div className="flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3 text-xs text-status-danger-strong">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-status-danger" />
              <span>
                Cần có số điện thoại trong hồ sơ để đặt mua.{' '}
                <button
                  type="button"
                  onClick={() => setEditProfileOpen(true)}
                  className="font-semibold text-inherit underline"
                >
                  Cập nhật hồ sơ
                </button>
              </span>
            </div>
          )}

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
            <p className={SECTION_TITLE}>Hình thức nhận hàng</p>
            <div className="grid grid-cols-2 gap-3">
              <ChoiceButton active={delivery} icon={Truck} label="Giao hàng" onClick={() => setShippingMethod('DELIVERY')} />
              <ChoiceButton active={!delivery} icon={Store} label="Nhận trực tiếp" onClick={() => setShippingMethod('IN_PERSON')} />
            </div>
            {personalMeetup && (
              <div className="mt-3 space-y-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-600">
                {listing.city && <p>Người bán ở <span className="font-medium text-slate-800">{listing.city}</span>.</p>}
                <p>Sau khi xác nhận đơn, người bán sẽ hẹn địa điểm và giờ gặp. Bạn có thể nhắn tin để thống nhất trước.</p>
              </div>
            )}
            {personalMeetup && differentArea && (
              <p role="alert" className="mt-2 flex items-start gap-1.5 text-sm text-status-warning-strong">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                Bạn đang ở {buyerCity}, khác khu vực với người bán. Cân nhắc chọn Giao hàng.
              </p>
            )}
          </div>

          {(delivery || addressBook.addresses.length === 0) && (
            <CheckoutAddressPicker
              addresses={addressBook.addresses}
              selectedId={selectedAddress?.id}
              isLoading={addressBook.isLoading}
              canAdd={addressBook.canAdd}
              onSelect={setSelectedAddressId}
              onAdd={() => setAddressFormOpen(true)}
            />
          )}

          <div>
            <p className={SECTION_TITLE}>Ghi chú</p>
            <Input.TextArea
              rows={2}
              value={buyerNote}
              onChange={(e) => setBuyerNote(e.target.value)}
              placeholder="Ví dụ: Giao giờ hành chính, gọi trước khi giao..."
            />
          </div>

          <div>
            <p className={SECTION_TITLE}>Thanh toán</p>
            <div className="grid grid-cols-2 gap-3">
              <ChoiceButton active={paymentMethod === 'COD'} icon={Banknote} label="Khi nhận hàng" onClick={() => setPaymentMethod('COD')} />
              <ChoiceButton active={paymentMethod === 'VNPAY'} icon={CreditCard} label="VNPay" onClick={() => setPaymentMethod('VNPAY')} />
            </div>
          </div>

          <CheckoutPriceSummary
            subtotal={subtotal}
            delivery={delivery}
            shippingFee={shippingFee}
            isCalculating={quote.isCalculating}
            quoteError={quote.error}
          />

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Button
              htmlType="button"
              onClick={onClose}
            >
              Hủy
            </Button>
            <Button type="primary" htmlType="submit" loading={submitting} disabled={contactMissing}>
              {redirecting
                ? 'Đang chuyển sang VNPay...'
                : submitting ? 'Đang xử lý...' : 'Đặt hàng'}
            </Button>
          </div>
        </form>

        <UserAddressFormDialog
          open={addressFormOpen}
          submitting={addressBook.create.isPending}
          onClose={() => setAddressFormOpen(false)}
          onSubmit={async (payload) => {
            const created = await addressBook.create.mutateAsync(payload);
            setSelectedAddressId(created.id);
          }}
        />
        <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
    </Modal>
  );
}
