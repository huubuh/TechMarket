import StatusBadge from '@/components/ui/StatusBadge';
import { LISTING_STATUS_LABELS, LISTING_STATUS_TONES } from '../config/listingStatusConfig';
import type { ListingStatus } from '../types';

export default function ListingStatusBadge({ status, revision = false }: { status: ListingStatus; revision?: boolean }) {
  return <StatusBadge tone={LISTING_STATUS_TONES[status]}>
    {revision ? 'Bản sửa: ' : ''}{LISTING_STATUS_LABELS[status]}
  </StatusBadge>;
}
