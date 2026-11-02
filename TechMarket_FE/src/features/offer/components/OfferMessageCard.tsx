import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { HandCoins } from 'lucide-react';
import { useRouter } from '@/app/hooks';
import { Button } from '@/components/ui/antd';
import type { ListingSummary } from '@/features/chat/types';
import { formatPrice } from '@/features/chat/utils/chatFormatters';
import { errorMessage } from '@/features/chat/utils/errorMessage';
import { offerService } from '../services/offerService';
import type { ChatOffer, OfferStatus } from '../types';
import { currentStatus, formatDeadline } from '../utils/offerState';
import OfferPriceModal from './OfferPriceModal';

type OfferAction = { type: 'accept' } | { type: 'reject' } | { type: 'counter'; price: number };

const STATUS_COLORS: Record<OfferStatus, string> = {
  PENDING: 'text-status-warning',
  COUNTERED: 'text-slate-500',
  ACCEPTED: 'text-status-success',
  REJECTED: 'text-slate-500',
  EXPIRED: 'text-slate-500',
  COMPLETED: 'text-status-success',
};

interface OfferMessageCardProps {
  offer: ChatOffer;
  senderName: string;
  mine: boolean;
  listing?: ListingSummary;
}

export default function OfferMessageCard({ offer, senderName, mine, listing }: OfferMessageCardProps) {
  const router = useRouter();
  const [countering, setCountering] = useState(false);
  const status = currentStatus(offer.status, offer.expiresAt);
  // Người gửi thẻ là người đưa ra mức giá, nên suy ra được mình có phải người mua.
  const isBuyer = (offer.createdBy === 'BUYER') === mine;
  const canRespond = status === 'PENDING' && !mine;
  // Tin đã bán hoặc bị ẩn thì không còn mua được.
  const listingOnSale = Boolean(listing) && (!listing?.status || listing.status === 'ACTIVE');
  const canBuy = status === 'ACCEPTED' && isBuyer && listingOnSale;

  const action = useMutation({
    mutationFn: (request: OfferAction) =>
      request.type === 'counter'
        ? offerService.counter(offer.offerId, request.price)
        : offerService[request.type](offer.offerId),
    onSuccess: () => setCountering(false),
  });
  const error = action.error ? errorMessage(action.error, 'Không thể cập nhật đề nghị.') : null;

  const deadline = formatDeadline(offer.expiresAt);
  const statusText: Record<OfferStatus, string> = {
    PENDING: mine ? `Chờ phản hồi · hết hạn ${deadline}` : `Chờ bạn phản hồi · hết hạn ${deadline}`,
    COUNTERED: 'Đã trả giá lại',
    ACCEPTED: !listingOnSale
      ? 'Đã chốt · tin không còn bán'
      : isBuyer ? `Đã chốt · đặt hàng trước ${deadline}` : `Đã chốt · chờ người mua đặt hàng trước ${deadline}`,
    REJECTED: 'Đã từ chối',
    EXPIRED: 'Đã hết hạn',
    COMPLETED: 'Đã đặt hàng',
  };

  return (
    <div className="w-64 max-w-full rounded-[12px] border border-slate-200 bg-white p-3 text-left text-sm shadow-sm">
      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
        <HandCoins className="h-4 w-4 text-cyan-600" />
        {mine ? 'Bạn đề nghị' : `${senderName} đề nghị`}
      </p>
      <p className="tm-price mt-1 text-lg font-bold">{formatPrice(offer.price)}</p>
      <p className={`mt-0.5 text-xs ${STATUS_COLORS[status]}`}>{statusText[status]}</p>
      {error && !countering && <p className="mt-2 text-xs text-status-danger">{error}</p>}

      {canRespond && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="small"
            type="primary"
            loading={action.isPending && action.variables?.type === 'accept'}
            disabled={action.isPending}
            onClick={() => action.mutate({ type: 'accept' })}
          >
            Đồng ý
          </Button>
          <Button
            size="small"
            danger
            loading={action.isPending && action.variables?.type === 'reject'}
            disabled={action.isPending}
            onClick={() => action.mutate({ type: 'reject' })}
          >
            Từ chối
          </Button>
          {listing && (
            <Button
              size="small"
              disabled={action.isPending}
              onClick={() => {
                action.reset();
                setCountering(true);
              }}
            >
              Trả giá khác
            </Button>
          )}
        </div>
      )}

      {canBuy && (
        <Button
          type="primary"
          block
          className="!mt-3"
          onClick={() => router.push(`/listings/${listing!.id}?offer=${offer.offerId}`)}
        >
          Mua với giá {formatPrice(offer.price)}
        </Button>
      )}

      {countering && listing && (
        <OfferPriceModal
          title="Trả giá khác"
          listingPrice={listing.price}
          submitting={action.isPending}
          error={error}
          onSubmit={(price) => action.mutate({ type: 'counter', price })}
          onClose={() => setCountering(false)}
        />
      )}
    </div>
  );
}
