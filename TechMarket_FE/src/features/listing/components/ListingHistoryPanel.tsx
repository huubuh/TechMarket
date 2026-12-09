import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { adminApi } from '@/features/admin/services/adminApi';
import { listingApi } from '../services/listingApi';
import { LISTING_ACTION_LABELS } from '../config/listingStatusConfig';
import type { ListingHistoryItem, ListingPage } from '../types';
import ListingContentPreview from './ListingContentPreview';
import ListingStatusBadge from './ListingStatusBadge';

export default function ListingHistoryPanel({ listingId, admin = false }: { listingId: string; admin?: boolean }) {
  const [page, setPage] = useState(0);
  const query = useQuery({
    queryKey: [admin ? 'admin' : 'listings', 'history', listingId, page],
    queryFn: async () => {
      const response = admin
        ? await adminApi.getListingHistory<ListingPage<ListingHistoryItem>>(listingId, page)
        : await listingApi.getHistory<ListingPage<ListingHistoryItem>>(listingId, page);
      return response.data;
    },
  });
  if (query.isPending) return <p role="status" className="py-4 text-sm text-slate-500">Đang tải lịch sử…</p>;
  if (query.isError) return <div role="alert" className="text-sm text-status-danger-strong"><p>{query.error.message}</p><Button variant="outline" size="sm" onClick={() => void query.refetch()}>Thử lại</Button></div>;
  return <div className="space-y-4">
    {!query.data?.content.length && <p className="text-sm text-slate-500">Chưa có lịch sử xử lý.</p>}
    <ol className="space-y-4">{query.data?.content.map((item) => <li key={item.id} className="border-b border-slate-200 pb-4 text-sm">
      <p className="font-semibold text-slate-900">{LISTING_ACTION_LABELS[item.action]}</p>
      <p className="mt-1 text-xs text-slate-500">{item.actorName || (item.action.startsWith('AUTO_') ? 'Hệ thống' : 'Tài khoản đã xóa')} · {new Date(item.createdAt).toLocaleString('vi-VN')}</p>
      <div className="mt-2 flex flex-wrap gap-2"><ListingStatusBadge status={item.status} />{item.pendingStatus && <ListingStatusBadge status={item.pendingStatus} revision />}</div>
      {item.reason && <p className="mt-2 whitespace-pre-wrap break-words">Lý do: {item.reason}</p>}
      {item.content && <details className="mt-2"><summary className="cursor-pointer text-cyan-700">Xem nội dung tại thời điểm xử lý</summary><div className="mt-3"><ListingContentPreview content={item.content} /></div></details>}
    </li>)}</ol>
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-slate-500">Trang {page + 1} / {Math.max(query.data?.totalPages ?? 0, 1)}</span>
      <div className="flex gap-2"><Button size="sm" variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Trước</Button><Button size="sm" variant="outline" disabled={query.data?.last ?? true} onClick={() => setPage(page + 1)}>Sau</Button></div>
    </div>
  </div>;
}
