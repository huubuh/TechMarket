import { useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Download, Loader2, RefreshCw, TrendingDown, TrendingUp } from 'lucide-react';

import Link from '@/components/ui/Link';
import type { ChartConfig } from '@/components/ui/chart';
import { TrendChart } from '@/components/ui/trend-chart';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import CategoryRevenueCard from '@/features/order/components/dashboard/CategoryRevenueCard';
import OrderStatusBreakdown from '@/features/order/components/dashboard/OrderStatusBreakdown';
import RatingDistribution from '@/features/order/components/dashboard/RatingDistribution';
import TopListingsTable from '@/features/order/components/dashboard/TopListingsTable';
import { useSellerDashboard } from '@/features/order/hooks/useSellerDashboard';
import type { OrderScope, SellerDashboardPeriod, ShippingMethod } from '@/features/order/services/orderApi';
import { downloadCsv } from '@/lib/exportReport';
import { formatPrice } from '@/lib/format';
import { formatShortDate, trendOf } from '@/lib/stats';

const PERIODS: SellerDashboardPeriod[] = [7, 30, 90];

const chartConfig = {
  amount: { label: 'Doanh thu (₫)', color: 'var(--tm-primary)' },
} satisfies ChartConfig;

const compactNumber = new Intl.NumberFormat('vi-VN', { notation: 'compact', maximumFractionDigits: 1 });

// Nút trong nhóm lựa chọn ở đầu trang.
function optionClass(active: boolean) {
  return `rounded-md px-3 py-1.5 text-sm transition-colors ${active ? 'bg-white font-semibold text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'}`;
}

function SubMetric({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="px-5 first:pl-0">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{value}</p>
      {note && <p className="text-xs text-slate-400">{note}</p>}
    </div>
  );
}

/** Trang thống kê bán hàng của người bán. */
export default function SellerDashboardPage() {
  const { pathname } = useLocation();
  const inSellerCenter = pathname.startsWith('/seller-center');
  const activeScope = useActiveIdentityStore((state) => state.scope);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedScope = searchParams.get('scope');
  const scope: OrderScope = inSellerCenter
    ? 'SHOP'
    : requestedScope === 'SHOP' || requestedScope === 'PERSONAL'
      ? requestedScope
      : activeScope;
  const requestedDays = Number(searchParams.get('days'));
  const days: SellerDashboardPeriod = PERIODS.includes(requestedDays as SellerDashboardPeriod)
    ? (requestedDays as SellerDashboardPeriod)
    : 30;
  const methodParam = searchParams.get('shippingMethod');
  const shippingMethod: ShippingMethod | undefined = methodParam === 'DELIVERY' || methodParam === 'IN_PERSON' ? methodParam : undefined;
  const methodOptions = [
    { value: '', label: 'Tất cả' },
    { value: 'DELIVERY', label: 'Giao hàng' },
    { value: 'IN_PERSON', label: scope === 'SHOP' ? 'Tại cửa hàng' : 'Gặp trực tiếp' },
  ];

  const dashboardQuery = useSellerDashboard(scope, days, shippingMethod);
  const data = dashboardQuery.data;
  const average = data && data.completed.count > 0 ? data.completed.amount / data.completed.count : 0;
  const hasSales = Boolean(data && data.completed.count > 0);
  const previousRevenue = data?.previousRevenue;
  const trend = data ? trendOf(data.completed.amount, previousRevenue ?? 0) : null;

  const updateParam = (key: string, value: string) => {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
  };

  const handleExportCsv = () => {
    if (!data) return;
    downloadCsv(`bao-cao-ban-hang-${scope.toLowerCase()}-${days}ngay.csv`, [
      {
        title: `TỔNG QUAN BÁN HÀNG (${scope === 'SHOP' ? 'Cửa hàng' : 'Cá nhân'} · ${data.from} đến ${data.to})`,
        headers: ['Chỉ số', 'Giá trị'],
        rows: [
          ['Doanh thu hoàn tất (VNĐ)', data.completed.amount],
          ['Doanh thu kỳ trước (VNĐ)', data.previousRevenue],
          ['Số đơn hoàn tất', data.completed.count],
          ['Giá trị trung bình/đơn (VNĐ)', Math.round(average)],
          ['Doanh thu đang xử lý (VNĐ)', data.processing.amount],
          ['Số đơn đang xử lý', data.processing.count],
          ['Điểm đánh giá trung bình', data.rating.average],
          ['Tổng số lượt đánh giá', data.rating.count],
        ],
      },
      {
        title: 'DOANH THU THEO NGÀY',
        headers: ['Ngày', 'Số đơn', 'Doanh thu (VNĐ)'],
        rows: data.daily.map((item) => [item.date, item.orders, item.amount]),
      },
      {
        title: 'DOANH THU THEO DANH MỤC',
        headers: ['Danh mục', 'Số đơn', 'Doanh thu (VNĐ)'],
        rows: data.categories.map((cat) => [cat.name, cat.orders, cat.amount]),
      },
      {
        title: 'TOP SẢN PHẨM BÁN CHẠY',
        headers: ['Tên sản phẩm', 'Số đơn', 'Số lượng bán', 'Lượt xem', 'Doanh thu (VNĐ)'],
        rows: data.topListings.map((item) => [
          item.title || 'Tin đăng đã ẩn',
          item.orders,
          item.quantity,
          item.viewCount,
          item.amount,
        ]),
      },
    ]);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {!inSellerCenter && (
            <>
              <Link
                href={`/my/sales?scope=${scope}${shippingMethod ? `&shippingMethod=${shippingMethod}` : ''}`}
                className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-900"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Đơn bán
              </Link>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">Thống kê bán hàng</h1>
            </>
          )}
          <p className="mt-0.5 text-sm text-slate-500">
            {scope === 'SHOP' ? 'Cửa hàng' : 'Cá nhân'}
            {data && ` · ${formatShortDate(data.from, true)} – ${formatShortDate(data.to, true)}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Hình thức nhận hàng" className="inline-flex rounded-lg bg-slate-100 p-1">
            {methodOptions.map((option) => (
              <button key={option.value} type="button" aria-pressed={(shippingMethod ?? '') === option.value}
                onClick={() => updateParam('shippingMethod', option.value)}
                className={optionClass((shippingMethod ?? '') === option.value)}>
                {option.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Khoảng thời gian" className="inline-flex rounded-lg bg-slate-100 p-1">
            {PERIODS.map((value) => (
              <button key={value} type="button" aria-pressed={days === value}
                onClick={() => updateParam('days', String(value))}
                className={optionClass(days === value)}>
                {value} ngày
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!data}
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:opacity-50"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Xuất CSV
          </button>
          <button
            type="button"
            aria-label="Làm mới thống kê"
            disabled={dashboardQuery.isFetching}
            onClick={() => void dashboardQuery.refetch()}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:text-slate-900 disabled:opacity-60"
          >
            {dashboardQuery.isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {dashboardQuery.isError && !data && (
        <div role="alert" className="flex items-center gap-2 rounded-[12px] border border-status-warning-border bg-status-warning-soft p-4 text-sm text-status-warning-strong">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          Không tải được thống kê. Hãy thử làm mới.
        </div>
      )}

      {dashboardQuery.isPending && (
        <div className="flex h-60 items-center justify-center text-slate-400" aria-label="Đang tải thống kê">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      )}

      {data && (
        <>
          <section aria-labelledby="revenue-title" className="rounded-[12px] border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div>
                <h2 id="revenue-title" className="text-sm text-slate-500">Doanh thu</h2>
                <div className="mt-1 flex flex-wrap items-baseline gap-3">
                  <p className="text-4xl font-bold tracking-tight tabular-nums text-slate-900">{formatPrice(data.completed.amount)}</p>
                  {trend && (
                    <span
                      title={`So với ${days} ngày trước: ${formatPrice(previousRevenue ?? 0)}`}
                      className={`inline-flex items-center gap-1 text-sm font-semibold ${trend.direction === 'up' ? 'text-emerald-600' : trend.direction === 'down' ? 'text-rose-600' : 'text-slate-500'}`}
                    >
                      {trend.direction === 'up' && <TrendingUp className="h-4 w-4" aria-hidden="true" />}
                      {trend.direction === 'down' && <TrendingDown className="h-4 w-4" aria-hidden="true" />}
                      {trend.text}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex divide-x divide-slate-200">
                <SubMetric label="Đơn hoàn tất" value={data.completed.count.toLocaleString('vi-VN')} />
                <SubMetric label="Giá trị trung bình" value={formatPrice(Math.round(average))} />
                <SubMetric label="Đang xử lý" value={formatPrice(data.processing.amount)} note={`${data.processing.count} đơn`} />
              </div>
            </div>

            {hasSales ? (
              <TrendChart
                data={data.daily}
                dataKey="amount"
                config={chartConfig}
                className="mt-6 h-64 w-full"
                aria-label={`Doanh thu theo ngày trong ${days} ngày`}
                showDots={days === 7}
                filled
                yTickFormatter={(value) => compactNumber.format(value)}
              />
            ) : (
              <p className="mt-6 flex h-40 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">
                Chưa có đơn hoàn tất.
              </p>
            )}
          </section>

          <div className="grid gap-5 lg:grid-cols-2">
            <CategoryRevenueCard categories={data.categories} total={data.completed.amount} />
            <OrderStatusBreakdown counts={data.statusCounts} />
          </div>

          <div className="grid gap-5 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <TopListingsTable items={data.topListings} />
            </div>
            <RatingDistribution rating={data.rating} />
          </div>

        </>
      )}
    </div>
  );
}
