import { Pagination } from '@/components/ui/pagination';
import { useState } from 'react';
import { ImageIcon, Search } from 'lucide-react';
import { Button, Input, Select, Table, type TableColumnsType } from '@/components/ui/antd';
import ListingStatusBadge from '@/features/listing/components/ListingStatusBadge';
import { LISTING_STATUS_LABELS } from '@/features/listing/config/listingStatusConfig';
import type { ManagedListing } from '@/features/listing/types';
import AdminListingReviewDrawer from '../components/AdminListingReviewDrawer';
import { useAdminListings } from '../hooks/useAdminListings';

export default function AdminListingsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { listings, totalElements, loading, error, retry, search, status, scope, page, pageSize, handleSearch, changePage, updateFilter } = useAdminListings();
  const columns: TableColumnsType<ManagedListing> = [
    { title: 'Tin đăng', key: 'listing', width: 340, render: (_value, listing) => <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-slate-400">{listing.primaryImageUrl ? <img src={listing.primaryImageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5" />}</div>
      <div className="min-w-0"><button type="button" onClick={() => setSelectedId(listing.id)} className="admin-focus line-clamp-2 rounded text-left font-medium text-slate-900 hover:underline">{listing.title || 'Tin nháp chưa có tiêu đề'}</button><p className="mt-1 text-xs text-slate-500">{listing.categoryName || 'Chưa chọn danh mục'}</p></div>
    </div> },
    { title: 'Người đăng', dataIndex: 'sellerName', render: (name?: string) => name || 'Chưa cập nhật' },
    { title: 'Phạm vi', dataIndex: 'listingScope', render: (value: string) => value === 'SHOP' ? 'Cửa hàng' : 'Cá nhân' },
    { title: 'Trạng thái', key: 'status', render: (_value, listing) => <div className="flex flex-wrap gap-1"><ListingStatusBadge status={listing.status} />{listing.pendingStatus && <ListingStatusBadge status={listing.pendingStatus} revision />}</div> },
    { title: 'Giá', dataIndex: 'price', render: (price: number | null) => price == null ? 'Chưa nhập' : <span className="whitespace-nowrap tabular-nums">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price)}</span> },
    { title: 'Ngày đăng', dataIndex: 'createdAt', render: (date?: string) => date ? new Date(date).toLocaleDateString('vi-VN') : '—' },
    { title: 'Thao tác', key: 'actions', align: 'right', render: (_value, listing) => <Button size="small" onClick={() => setSelectedId(listing.id)}>Xem / xử lý</Button> },
  ];
  return <section className="admin-panel min-w-0 space-y-5 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><h2 className="text-base font-semibold text-slate-900">Quản lý và duyệt tin đăng</h2>
      <form onSubmit={handleSearch} className="flex min-w-0 gap-2"><Input key={search} name="search" aria-label="Tìm tin đăng" placeholder="Tìm theo tiêu đề…" defaultValue={search} prefix={<Search className="h-4 w-4 text-slate-400" />} /><Button type="primary" htmlType="submit">Tìm kiếm</Button></form>
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Select aria-label="Lọc trạng thái tin" value={status} onChange={(value) => updateFilter('status', value)} options={[{ value: 'ALL', label: 'Tất cả trạng thái' }, ...Object.entries(LISTING_STATUS_LABELS).map(([value, label]) => ({ value, label }))]} />
      <Select aria-label="Lọc phạm vi tin" value={scope} onChange={(value) => updateFilter('scope', value)} options={[{ value: 'ALL', label: 'Cá nhân và cửa hàng' }, { value: 'PERSONAL', label: 'Tin cá nhân' }, { value: 'SHOP', label: 'Tin cửa hàng' }]} />
    </div>
    {error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-danger-soft p-4 text-sm text-status-danger-strong"><span>{error}</span><Button onClick={() => void retry()}>Thử lại</Button></div>
      : <Table<ManagedListing> rowKey="id" loading={loading} columns={columns} dataSource={listings} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Không có tin phù hợp.' }} pagination={false} />}
    {!error && <Pagination page={page} totalPages={Math.ceil(totalElements / pageSize)} onPageChange={(nextPage) => changePage(nextPage + 1)} disabled={loading} />}
    {selectedId && <AdminListingReviewDrawer key={selectedId} listingId={selectedId} onClose={() => setSelectedId(null)} />}
  </section>;
}
