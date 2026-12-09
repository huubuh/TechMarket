import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  CheckCircle2,
  Cpu,
  CreditCard,
  ImageIcon,
  Loader2,
  Minus,
  Plus,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  UserRound,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import { Input, Modal, message } from '@/components/ui/antd';
import { useMyProfile } from '@/features/auth/hooks/useMyProfile';
import EditProfileModal from '@/features/auth/components/EditProfileModal';
import { useUserAddresses } from '@/features/address/hooks/useUserAddresses';
import UserAddressFormDialog from '@/features/address/components/UserAddressFormDialog';
import CheckoutAddressPicker from '@/features/order/components/CheckoutAddressPicker';
import {
  orderApi,
  type PaymentMethod,
  type ShippingMethod,
} from '@/features/order/services/orderApi';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import { formatPrice } from '@/lib/format';
import { cartApi } from '../services/cartApi';
import { useCart, useCartMutations } from '../hooks/useCart';
import type { CartItemDto, CartSellerGroup } from '../types';

export default function CartPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scope = useActiveIdentityStore((state) => state.scope);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const isShopMode = scope === 'SHOP';

  const cartQuery = useCart();
  const mutations = useCartMutations();
  const cart = cartQuery.data;

  const { profile, hasContactInfo, isLoading: loadingProfile } = useMyProfile();
  const phoneMissing = !loadingProfile && !profile?.phone?.trim();
  const addressBook = useUserAddresses();

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [initializedSelection, setInitializedSelection] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);
  const [addressFormOpen, setAddressFormOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [shippingMethod, setShippingMethod] = useState<ShippingMethod>('DELIVERY');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [buyerNote, setBuyerNote] = useState('');
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [redirectingVnPay, setRedirectingVnPay] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  const allItems = useMemo(
    () => (cart?.groups ?? []).flatMap((group) => group.items),
    [cart?.groups],
  );
  const availableItems = useMemo(
    () => allItems.filter((item) => item.available),
    [allItems],
  );

  // Mặc định chọn tất cả sản phẩm khả dụng khi tải giỏ lần đầu, đồng thời bỏ ID không còn tồn tại.
  useEffect(() => {
    if (!cart) return;
    const validIds = new Set(availableItems.map((item) => item.id));
    if (!initializedSelection) {
      setSelectedIds(availableItems.map((item) => item.id));
      setInitializedSelection(true);
      return;
    }
    setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [availableItems, cart, initializedSelection]);

  const selectedAddress =
    addressBook.addresses.find((addr) => addr.id === selectedAddressId) ??
    addressBook.defaultAddress;
  const delivery = shippingMethod === 'DELIVERY';

  const selectedItemObjects = useMemo(() => {
    const idSet = new Set(selectedIds);
    return availableItems.filter((item) => idSet.has(item.id));
  }, [availableItems, selectedIds]);

  const selectedSubtotal = useMemo(
    () => selectedItemObjects.reduce((sum, item) => sum + Number(item.subtotal || 0), 0),
    [selectedItemObjects],
  );
  const selectedTotalQty = useMemo(
    () => selectedItemObjects.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItemObjects],
  );

  const canQuoteShipping =
    selectedIds.length > 0 &&
    !phoneMissing &&
    (!delivery || Boolean(selectedAddress?.id));

  const quoteQuery = useQuery({
    queryKey: ['cart-quote', [...selectedIds].sort().join(','), shippingMethod, selectedAddress?.id ?? 'none'],
    enabled: canQuoteShipping && delivery,
    staleTime: 15_000,
    retry: false,
    queryFn: async () => {
      const response = await cartApi.quoteShipping({
        cartItemIds: selectedIds,
        addressId: selectedAddress?.id,
        shippingMethod,
      });
      return response.data;
    },
  });

  const shippingFee = delivery ? Number(quoteQuery.data?.totalShippingFee ?? 0) : 0;
  const grandTotal = selectedSubtotal + shippingFee;

  const allSelected =
    availableItems.length > 0 && selectedIds.length === availableItems.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(availableItems.map((item) => item.id));
    }
  };

  const toggleGroup = (group: CartSellerGroup) => {
    const groupAvailIds = group.items.filter((i) => i.available).map((i) => i.id);
    if (groupAvailIds.length === 0) return;
    const allGroupSelected = groupAvailIds.every((id) => selectedIds.includes(id));
    if (allGroupSelected) {
      setSelectedIds((prev) => prev.filter((id) => !groupAvailIds.includes(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...groupAvailIds])));
    }
  };

  const toggleItem = (item: CartItemDto) => {
    if (!item.available) return;
    setSelectedIds((prev) =>
      prev.includes(item.id) ? prev.filter((id) => id !== item.id) : [...prev, item.id],
    );
  };

  const handleQuantityChange = async (item: CartItemDto, nextQty: number) => {
    if (nextQty < 1 || nextQty > item.availableStock || mutations.updateQuantity.isPending) return;
    try {
      await mutations.updateQuantity.mutateAsync({ itemId: item.id, quantity: nextQty });
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Không thể cập nhật số lượng.');
    }
  };

  const handleRemoveItem = async (itemId: string) => {
    try {
      await mutations.removeItem.mutateAsync(itemId);
      setSelectedIds((prev) => prev.filter((id) => id !== itemId));
      message.success('Đã xóa sản phẩm khỏi giỏ hàng.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Không thể xóa sản phẩm.');
    }
  };

  const handleRemoveUnavailable = async () => {
    try {
      await mutations.removeUnavailable.mutateAsync();
      message.success('Đã dọn các sản phẩm không còn khả dụng.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Không thể xóa sản phẩm không khả dụng.');
    }
  };

  const handleClearCart = async () => {
    try {
      await mutations.clearCart.mutateAsync();
      setSelectedIds([]);
      setClearConfirmOpen(false);
      message.success('Đã làm trống giỏ hàng.');
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Không thể làm trống giỏ hàng.');
    }
  };

  const handleCheckout = async () => {
    setCheckoutError(null);
    if (isShopMode) {
      setCheckoutError('Vui lòng chuyển sang Tài khoản Cá nhân để đặt mua hàng.');
      return;
    }
    if (selectedIds.length === 0) {
      setCheckoutError('Vui lòng chọn ít nhất một sản phẩm trong giỏ.');
      return;
    }
    if (phoneMissing || !hasContactInfo) {
      setCheckoutError('Cần cập nhật số điện thoại và địa chỉ trong hồ sơ trước khi đặt hàng.');
      return;
    }
    if (delivery && !selectedAddress?.id) {
      setCheckoutError('Vui lòng chọn hoặc thêm địa chỉ giao hàng.');
      return;
    }

    try {
      const response = await mutations.checkout.mutateAsync({
        payload: {
          cartItemIds: selectedIds,
          addressId: delivery ? selectedAddress?.id : undefined,
          shippingMethod,
          paymentMethod,
          buyerNote: buyerNote.trim() || undefined,
        },
        idempotencyKey,
      });

      const result = response.data;
      setIdempotencyKey(crypto.randomUUID());
      setSelectedIds([]);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.lists }),
      ]);

      if (paymentMethod === 'VNPAY' && result.orders.length === 1) {
        setRedirectingVnPay(true);
        try {
          const paymentRes = await orderApi.createVnPayUrl(result.orders[0].id);
          window.location.href = paymentRes.data.paymentUrl;
          return;
        } catch (payErr) {
          setRedirectingVnPay(false);
          message.warning(
            payErr instanceof Error
              ? `${payErr.message}. Bạn có thể thanh toán lại trong Đơn mua.`
              : 'Đã tạo đơn nhưng chưa mở được cổng VNPay. Hãy thanh toán trong Đơn mua.',
          );
          navigate('/my/orders');
          return;
        }
      }

      if (paymentMethod === 'VNPAY' && result.orders.length > 1) {
        message.success(
          `Đã tạo ${result.orderCount} đơn hàng! Vui lòng thanh toán VNPay cho từng đơn tại mục Đơn mua.`,
        );
      } else {
        message.success(`Đặt hàng thành công ${result.orderCount} đơn hàng!`);
      }
      navigate('/my/orders');
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Đặt hàng thất bại. Vui lòng thử lại.');
    }
  };

  const submitting = mutations.checkout.isPending || redirectingVnPay;

  return (
    <main className="min-h-screen bg-slate-50 py-6 text-slate-900">
      <div className="marketplace-container space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-slate-900">
              <ShoppingCart className="h-6 w-6 text-slate-800" aria-hidden="true" />
              Giỏ hàng của bạn
              {cart && cart.totalQuantity > 0 && (
                <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {cart.totalQuantity} sản phẩm
                </span>
              )}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Gom linh kiện từ nhiều cửa hàng hoặc từ cấu hình PC Builder để kiểm tra tồn kho và đặt mua nhanh.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/pc-builder"
              className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-100/70 px-3.5 py-2 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
            >
              <Cpu className="h-4 w-4" aria-hidden="true" />
              Mở Tự Build PC
            </Link>
            {allItems.length > 0 && (
              <button
                type="button"
                onClick={() => setClearConfirmOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Xóa tất cả
              </button>
            )}
          </div>
        </div>

        {/* Shop mode notice */}
        {isShopMode && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lavender-200 bg-lavender-100/60 px-4 py-3 text-sm text-lavender-900">
            <span className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Bạn đang ở chế độ Cửa hàng. Chuyển sang Tài khoản Cá nhân để đặt mua đơn hàng.
            </span>
            <button
              type="button"
              onClick={() => setScope('PERSONAL')}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              Chuyển sang Cá nhân
            </button>
          </div>
        )}

        {/* Loading / Error / Empty states */}
        {cartQuery.isPending ? (
          <div className="flex min-h-64 items-center justify-center rounded-2xl border border-slate-200 bg-white">
            <span className="inline-flex items-center gap-2 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" />
              Đang tải giỏ hàng...
            </span>
          </div>
        ) : cartQuery.isError ? (
          <div className="rounded-2xl border border-status-danger-border bg-white p-8 text-center">
            <p className="text-sm font-medium text-status-danger-strong">
              Không thể tải giỏ hàng lúc này. Vui lòng thử lại.
            </p>
            <button
              type="button"
              onClick={() => void cartQuery.refetch()}
              className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Thử lại
            </button>
          </div>
        ) : allItems.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
              <ShoppingCart className="h-7 w-7" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-slate-900">Giỏ hàng đang trống</h2>
            <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
              Bạn có thể thêm từng linh kiện trên sàn hoặc chọn cả bộ máy trong mục Tự Build PC / Trợ lý AI.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/listings"
                className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Khám phá linh kiện
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/pc-builder"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Cpu className="h-4 w-4" aria-hidden="true" />
                Tự Build PC
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
            {/* Left: Grouped Cart Items */}
            <div className="space-y-4">
              {/* Select all toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-3.5">
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-slate-800">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    disabled={availableItems.length === 0}
                    onChange={toggleSelectAll}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                  />
                  Chọn tất cả ({availableItems.length} sản phẩm khả dụng)
                </label>

                {(cart?.unavailableItems ?? 0) > 0 && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveUnavailable()}
                    disabled={mutations.removeUnavailable.isPending}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Xóa {cart?.unavailableItems} sản phẩm hết hàng / ngưng bán
                  </button>
                )}
              </div>

              {/* Seller Groups */}
              {(cart?.groups ?? []).map((group) => {
                const groupAvail = group.items.filter((i) => i.available);
                const groupSelected =
                  groupAvail.length > 0 &&
                  groupAvail.every((i) => selectedIds.includes(i.id));
                const isShop = group.listingScope === 'SHOP';

                return (
                  <section
                    key={group.groupKey}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
                  >
                    {/* Group Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={groupSelected}
                          disabled={groupAvail.length === 0}
                          onChange={() => toggleGroup(group)}
                          aria-label={`Chọn tất cả sản phẩm từ ${group.displayName}`}
                          className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                        />
                        <Link
                          href={group.profileUrl}
                          className="flex min-w-0 items-center gap-2 hover:underline"
                        >
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isShop
                                ? 'bg-lavender-100 text-lavender-900'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            {isShop ? (
                              <Store className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <UserRound className="h-3 w-3" aria-hidden="true" />
                            )}
                            {isShop ? 'Cửa hàng' : 'Cá nhân'}
                          </span>
                          <span className="truncate text-sm font-bold text-slate-900">
                            {group.displayName}
                          </span>
                        </Link>
                      </div>
                      <span className="text-xs font-medium text-slate-500">
                        {group.items.length} sản phẩm
                      </span>
                    </div>

                    {/* Items */}
                    <div className="divide-y divide-slate-100">
                      {group.items.map((item) => {
                        const checked = selectedIds.includes(item.id);
                        const itemShipFee = delivery
                          ? quoteQuery.data?.shippingFeeByItemId?.[item.id]
                          : undefined;

                        return (
                          <div
                            key={item.id}
                            className={`flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:px-5 ${
                              !item.available ? 'bg-slate-50/60 opacity-75' : ''
                            }`}
                          >
                            <div className="flex min-w-0 flex-1 items-start gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={!item.available}
                                onChange={() => toggleItem(item)}
                                aria-label={`Chọn ${item.title}`}
                                className="mt-1 h-4 w-4 shrink-0 rounded border-slate-300 text-slate-900 focus:ring-slate-900"
                              />
                              <Link
                                href={`/listings/${item.listingId}`}
                                className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                              >
                                {item.primaryImageUrl ? (
                                  <img
                                    src={item.primaryImageUrl}
                                    alt={item.title}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  <div className="flex h-full w-full items-center justify-center text-slate-300">
                                    <ImageIcon className="h-6 w-6" />
                                  </div>
                                )}
                              </Link>
                              <div className="min-w-0 flex-1">
                                <Link
                                  href={`/listings/${item.listingId}`}
                                  className="line-clamp-2 text-sm font-semibold text-slate-900 hover:underline"
                                >
                                  {item.title}
                                </Link>
                                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                                  {item.categoryName && <span>{item.categoryName}</span>}
                                  {item.itemCondition && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{conditionLabel(item.itemCondition)}</span>
                                    </>
                                  )}
                                  {item.available && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>Còn {item.availableStock}</span>
                                    </>
                                  )}
                                </div>
                                {!item.available && item.unavailableReason && (
                                  <p className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-800">
                                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                    {item.unavailableReason}
                                  </p>
                                )}
                                {checked && itemShipFee !== undefined && (
                                  <p className="mt-1 text-[11px] text-slate-500">
                                    Phí vận chuyển dự kiến: {formatPrice(itemShipFee)}
                                  </p>
                                )}
                              </div>
                            </div>

                            {/* Price & Qty Controls */}
                            <div className="flex items-center justify-between gap-4 sm:flex-col sm:items-end sm:justify-center">
                              <div className="text-left sm:text-right">
                                <p className="text-sm font-bold text-slate-900 tabular-nums">
                                  {formatPrice(item.subtotal)}
                                </p>
                                {item.quantity > 1 && (
                                  <p className="text-[11px] text-slate-400 tabular-nums">
                                    {formatPrice(item.price)} / món
                                  </p>
                                )}
                              </div>

                              <div className="flex items-center gap-2">
                                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
                                  <button
                                    type="button"
                                    disabled={!item.available || item.quantity <= 1 || mutations.updateQuantity.isPending}
                                    onClick={() => void handleQuantityChange(item, item.quantity - 1)}
                                    aria-label="Giảm số lượng"
                                    className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="min-w-8 text-center text-xs font-semibold tabular-nums text-slate-900">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={!item.available || item.quantity >= item.availableStock || mutations.updateQuantity.isPending}
                                    onClick={() => void handleQuantityChange(item, item.quantity + 1)}
                                    aria-label="Tăng số lượng"
                                    className="flex h-8 w-8 items-center justify-center text-slate-600 transition hover:bg-slate-50 disabled:opacity-40"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => void handleRemoveItem(item.id)}
                                  disabled={mutations.removeItem.isPending}
                                  aria-label={`Xóa ${item.title}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>

            {/* Right: Sticky Checkout Panel */}
            <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
              <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900">Thanh toán giỏ hàng</h2>

                {phoneMissing && (
                  <div className="flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3 text-xs text-status-danger-strong">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>
                      Cần có số điện thoại trong hồ sơ để đặt mua.{' '}
                      <button
                        type="button"
                        onClick={() => setEditProfileOpen(true)}
                        className="font-semibold underline"
                      >
                        Cập nhật hồ sơ
                      </button>
                    </span>
                  </div>
                )}

                {checkoutError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3 text-xs text-status-danger-strong"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                {/* Shipping Method */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    Hình thức nhận hàng
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setShippingMethod('DELIVERY')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        delivery
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Truck className="h-4 w-4" aria-hidden="true" />
                      Giao tận nơi
                    </button>
                    <button
                      type="button"
                      onClick={() => setShippingMethod('IN_PERSON')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        !delivery
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Store className="h-4 w-4" aria-hidden="true" />
                      Gặp trực tiếp
                    </button>
                  </div>
                </div>

                {/* Delivery Address Picker */}
                {delivery && (
                  <CheckoutAddressPicker
                    addresses={addressBook.addresses}
                    selectedId={selectedAddress?.id}
                    isLoading={addressBook.isLoading}
                    canAdd={addressBook.canAdd}
                    onSelect={setSelectedAddressId}
                    onAdd={() => setAddressFormOpen(true)}
                  />
                )}

                {/* Payment Method */}
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-slate-700">
                    Phương thức thanh toán
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('COD')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        paymentMethod === 'COD'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Banknote className="h-4 w-4" aria-hidden="true" />
                      COD
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentMethod('VNPAY')}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                        paymentMethod === 'VNPAY'
                          ? 'border-slate-900 bg-slate-900 text-white'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <CreditCard className="h-4 w-4" aria-hidden="true" />
                      VNPay
                    </button>
                  </div>
                  {paymentMethod === 'VNPAY' && selectedIds.length > 1 && (
                    <p className="text-[11px] leading-4 text-slate-500">
                      Khi đặt nhiều sản phẩm bằng VNPay, hệ thống sẽ tạo các đơn chờ thanh toán để bạn thanh toán từng đơn trong mục Đơn mua.
                    </p>
                  )}
                </div>

                {/* Note */}
                <div className="space-y-1.5">
                  <label htmlFor="cart-buyer-note" className="block text-xs font-semibold text-slate-700">
                    Ghi chú chung cho người bán (tùy chọn)
                  </label>
                  <Input.TextArea
                    id="cart-buyer-note"
                    rows={2}
                    maxLength={500}
                    value={buyerNote}
                    onChange={(event) => setBuyerNote(event.target.value)}
                    placeholder="VD: Giao giờ hành chính, gọi trước 15 phút..."
                  />
                </div>

                {/* Totals */}
                <div className="space-y-2 border-t border-slate-100 pt-4 text-sm">
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Tạm tính ({selectedTotalQty} sản phẩm)</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {formatPrice(selectedSubtotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-slate-600">
                    <span>Phí vận chuyển</span>
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {!delivery
                        ? 'Miễn phí'
                        : quoteQuery.isFetching
                          ? 'Đang tính...'
                          : quoteQuery.isError
                            ? 'Tính khi đặt'
                            : formatPrice(shippingFee)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-slate-100 pt-3">
                    <span className="font-semibold text-slate-900">Tổng thanh toán</span>
                    <span className="text-xl font-bold text-slate-900 tabular-nums">
                      {formatPrice(grandTotal)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={
                    selectedIds.length === 0 ||
                    submitting ||
                    isShopMode ||
                    phoneMissing ||
                    (delivery && !selectedAddress?.id)
                  }
                  onClick={() => void handleCheckout()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {redirectingVnPay ? 'Đang chuyển sang VNPay...' : 'Đang tạo đơn hàng...'}
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Đặt hàng ({selectedIds.length} món)
                    </>
                  )}
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>

      {/* Clear cart confirmation */}
      <Modal
        open={clearConfirmOpen}
        onCancel={() => setClearConfirmOpen(false)}
        title="Xóa toàn bộ giỏ hàng?"
        okText="Xóa tất cả"
        cancelText="Hủy"
        okButtonProps={{ danger: true, loading: mutations.clearCart.isPending }}
        onOk={() => void handleClearCart()}
        centered
      >
        <p className="text-sm text-slate-600">
          Toàn bộ {allItems.length} sản phẩm trong giỏ hàng sẽ bị xóa. Bạn có chắc chắn muốn tiếp tục?
        </p>
      </Modal>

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
    </main>
  );
}
