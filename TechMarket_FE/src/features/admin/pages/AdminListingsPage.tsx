import { Pagination } from '@/components/ui/pagination';
import { useEffect, useState } from 'react';
import { ImageIcon, Search } from 'lucide-react';
import { Button, Input, Select, Table, type TableColumnsType } from '@/components/ui/antd';
import SearchAutocomplete from '@/components/ui/SearchAutocomplete';
import ListingStatusBadge from '@/features/listing/components/ListingStatusBadge';
import { LISTING_STATUS_LABELS } from '@/features/listing/config/listingStatusConfig';
import type { ManagedListing } from '@/features/listing/types';
import { UNTITLED_LISTING_TITLE } from '@/features/listing/utils/listingSearchUtils';
import AdminListingReviewModal from '../components/AdminListingReviewModal';
import { useAdminListings } from '../hooks/useAdminListings';

const QUICK_STATUS_FILTERS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'MODERATION', label: 'Chờ duyệt' },
  { value: 'ACTIVE', label: 'Đang bán' },
  { value: 'REJECTED', label: 'Bị từ chối' },
  { value: 'ADMIN_HIDDEN', label: 'Admin đã ẩn' },
];

export default function AdminListingsPage() {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { listings, totalElements, loading, error, retry, search, status, scope, page, pageSize, loadSuggestions, suggestionQueryKey, changePage, updateFilter } = useAdminListings();
  const [searchDraft, setSearchDraft] = useState(search);
  useEffect(() => setSearchDraft(search), [search]);
  const columns: TableColumnsType<ManagedListing> = [
    { title: 'Tin đăng', key: 'listing', width: 340, render: (_value, listing) => <div className="flex items-center gap-3">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-200 bg-slate-100 text-slate-400">{listing.primaryImageUrl ? <img src={listing.primaryImageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5" />}</div>
      <div className="min-w-0"><button type="button" onClick={() => setSelectedId(listing.id)} className="admin-focus line-clamp-2 rounded text-left font-medium text-slate-900 hover:underline">{listing.title || UNTITLED_LISTING_TITLE}</button><p className="mt-1 text-xs text-slate-500">{listing.categoryName || 'Chưa chọn danh mục'}</p></div>
    </div> },
    { title: 'Người đăng', dataIndex: 'sellerName', render: (name?: string) => name || 'Chưa cập nhật' },
    { title: 'Phạm vi', dataIndex: 'listingScope', render: (value: string) => value === 'SHOP' ? 'Cửa hàng' : 'Cá nhân' },
    { title: 'Trạng thái', key: 'status', render: (_value, listing) => <div className="flex flex-wrap gap-1"><ListingStatusBadge status={listing.status} />{listing.pendingStatus && <ListingStatusBadge status={listing.pendingStatus} revision />}</div> },
    { title: 'Giá', dataIndex: 'price', render: (price: number | null) => price == null ? 'Chưa nhập' : <span className="whitespace-nowrap tabular-nums">{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price)}</span> },
    { title: 'Ngày đăng', dataIndex: 'createdAt', render: (date?: string) => date ? new Date(date).toLocaleDateString('vi-VN') : '—' },
    {
      title: 'Thao tác',
      key: 'actions',
      align: 'right',
      render: (_value, listing) => {
        const needsReview = listing.status === 'MODERATION' || listing.pendingStatus === 'MODERATION';
        return (
          <Button
            size="small"
            type={needsReview ? 'primary' : 'default'}
            onClick={() => setSelectedId(listing.id)}
          >
            {needsReview ? 'Duyệt tin' : 'Xem chi tiết'}
          </Button>
        );
      },
    },
  ];
  return <section className="admin-panel min-w-0 space-y-5 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><h2 className="text-base font-semibold text-slate-900">Quản lý và duyệt tin đăng</h2>
      <SearchAutocomplete
        id="admin-listing-search"
        label="Tìm tin đăng"
        className="flex w-full min-w-0 gap-2 sm:max-w-sm"
        value={searchDraft}
        onChange={setSearchDraft}
        onSearch={(term) => updateFilter('search', term)}
        onSelect={setSelectedId}
        queryKey={suggestionQueryKey}
        loadSuggestions={loadSuggestions}
        noResultsMessage="Không tìm thấy tin phù hợp."
        renderInput={(props) => <Input {...props} className="h-full pr-10" placeholder="Tìm theo tiêu đề…" prefix={<Search className="size-4 text-slate-400" aria-hidden="true" />} />}
        submitButton={<Button type="primary" htmlType="submit">Tìm kiếm</Button>}
      />
    </div>
    <div className="flex flex-wrap gap-2">
      {QUICK_STATUS_FILTERS.map((item) => {
        const active = status === item.value;
        return (
          <button
            key={item.value}
            type="button"
            onClick={() => updateFilter('status', item.value)}
            className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition ${
              active
                ? 'border-slate-900 bg-slate-900 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-400'
            }`}
          >
            {item.label}
          </button>
        );
      })}
    </div>
    <div className="grid gap-3 sm:grid-cols-2">
      <Select aria-label="Lọc trạng thái tin" value={status} onChange={(value) => updateFilter('status', value)} options={[{ value: 'ALL', label: 'Tất cả trạng thái' }, ...Object.entries(LISTING_STATUS_LABELS).map(([value, label]) => ({ value, label }))]} />
      <Select aria-label="Lọc phạm vi tin" value={scope} onChange={(value) => updateFilter('scope', value)} options={[{ value: 'ALL', label: 'Cá nhân và cửa hàng' }, { value: 'PERSONAL', label: 'Tin cá nhân' }, { value: 'SHOP', label: 'Tin cửa hàng' }]} />
    </div>
    {error ? <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-danger-soft p-4 text-sm text-status-danger-strong"><span>{error}</span><Button onClick={() => void retry()}>Thử lại</Button></div>
      : <Table<ManagedListing> rowKey="id" loading={loading} columns={columns} dataSource={listings} scroll={{ x: 'max-content' }} locale={{ emptyText: 'Không có tin phù hợp.' }} pagination={false} />}
    {!error && <Pagination page={page} totalPages={Math.ceil(totalElements / pageSize)} onPageChange={(nextPage) => changePage(nextPage + 1)} disabled={loading} />}
    {selectedId && <AdminListingReviewModal key={selectedId} listingId={selectedId} onClose={() => setSelectedId(null)} />}
  </section>;
}
