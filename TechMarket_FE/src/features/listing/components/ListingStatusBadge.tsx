import { LISTING_STATUS_LABELS } from '../config/listingStatusConfig';
import type { ListingStatus } from '../types';

export default function ListingStatusBadge({ status, revision = false }: { status: ListingStatus; revision?: boolean }) {
  const color = status === 'ACTIVE' ? 'bg-status-success-soft text-status-success-strong'
    : status === 'REJECTED' || status === 'ADMIN_HIDDEN' ? 'bg-status-danger-soft text-status-danger-strong'
    : status === 'MODERATION' ? 'bg-status-warning-soft text-status-warning-strong'
    : 'bg-slate-100 text-slate-600';
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${color}`}>
    {revision ? 'Bản sửa: ' : ''}{LISTING_STATUS_LABELS[status]}
  </span>;
}
