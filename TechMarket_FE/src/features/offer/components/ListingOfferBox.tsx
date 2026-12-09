import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { HandCoins, MessageCircle, ShoppingBag } from 'lucide-react';
import { useRouter, useSearchParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { useChatRealtime } from '@/features/chat/realtime/ChatRealtimeContext';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import { formatPrice } from '@/features/chat/utils/chatFormatters';
import { errorMessage } from '@/features/chat/utils/errorMessage';
import { offerService } from '../services/offerService';
import type { Offer } from '../types';
import { currentStatus, formatDeadline } from '../utils/offerState';
import OfferPriceModal from './OfferPriceModal';

interface ListingOfferBoxProps {
  listing: { id: string; price: number };
  onOpenChat: () => void;
  onBuy: (offer: Offer) => void;
}

export default function ListingOfferBox({ listing, onOpenChat, onBuy }: ListingOfferBoxProps) {
  const router = useRouter();
  const requestedOfferId = useSearchParams().get('offer');
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);
  const actorScope = useActiveIdentityStore((state) => state.scope);
  const { subscribe } = useChatRealtime();
  const [offering, setOffering] = useState(false);
  const autoOpenedRef = useRef(false);

  const offerQuery = useQuery({
    queryKey: ['offers', 'current', userId, listing.id],
    enabled: isAuthenticated,
    queryFn: async () => (await offerService.getCurrent(listing.id)).data ?? null,
  });
  const { refetch } = offerQuery;
  const offer = offerQuery.data ?? null;
  const status = offer ? currentStatus(offer.status, offer.expiresAt) : null;

  const createMutation = useMutation({
    mutationFn: (price: number) => offerService.create(listing.id, price),
    onSuccess: async () => {
      setOffering(false);
      await refetch();
      onOpenChat();
    },
  });

  // Thẻ đề nghị trong chat thay đổi thì tải lại đề nghị của tin.
  useEffect(
    () => subscribe((event) => {
      if (event.message?.type === 'OFFER') void refetch();
    }),
    [refetch, subscribe],
  );

  // Đi từ nút "Mua với giá" trong chat thì mở luôn form đặt hàng.
  useEffect(() => {
    if (autoOpenedRef.current || !offer || offer.id !== requestedOfferId || status !== 'ACCEPTED') return;
    autoOpenedRef.current = true;
    onBuy(offer);
  }, [offer, requestedOfferId, status, onBuy]);

  const startOffer = () => {
    if (!isAuthenticated) {
      router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      return;
    }
    createMutation.reset();
    setOffering(true);
  };

  // Trả giá bằng danh tính cá nhân; đang dùng danh tính cửa hàng thì ẩn.
  if (actorScope === 'SHOP') return null;

  if (offer && status === 'ACCEPTED') {
    return (
      <div className="space-y-2">
        <p className="rounded-xl bg-status-success-soft px-3 py-2 text-xs text-status-success-strong">
          Giá đã thỏa thuận <span className="font-semibold">{formatPrice(offer.price)}</span>, đặt hàng trước{' '}
          {formatDeadline(offer.expiresAt)}
        </p>
        <button
          type="button"
          onClick={() => onBuy(offer)}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-status-success px-4 py-3 text-sm font-semibold text-white hover:bg-status-success-strong"
        >
          <ShoppingBag className="h-4 w-4" /> Mua với giá {formatPrice(offer.price)}
        </button>
      </div>
    );
  }

  if (offer && status === 'PENDING') {
    const waitingForSeller = offer.createdBy === 'BUYER';
    return (
      <div className="space-y-2">
        <p className="rounded-xl bg-status-warning-soft px-3 py-2 text-xs text-status-warning-strong">
          {waitingForSeller ? 'Bạn đã trả giá' : 'Người bán đề nghị'}{' '}
          <span className="font-semibold">{formatPrice(offer.price)}</span>
          {waitingForSeller ? ', đang chờ người bán phản hồi' : ', đang chờ bạn phản hồi'}
        </p>
        <button
          type="button"
          onClick={onOpenChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-600 px-4 py-3 text-sm font-semibold text-cyan-700 hover:bg-cyan-50"
        >
          <MessageCircle className="h-4 w-4" /> {waitingForSeller ? 'Xem trong chat' : 'Trả lời trong chat'}
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={startOffer}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-cyan-600 px-4 py-3 text-sm font-semibold text-cyan-700 hover:bg-cyan-50"
      >
        <HandCoins className="h-4 w-4" /> Trả giá
      </button>
      {offering && (
        <OfferPriceModal
          title="Trả giá"
          listingPrice={listing.price}
          submitting={createMutation.isPending}
          error={createMutation.error ? errorMessage(createMutation.error, 'Không thể gửi đề nghị.') : null}
          onSubmit={(price) => createMutation.mutate(price)}
          onClose={() => setOffering(false)}
        />
      )}
    </>
  );
}
