import { Eye, Package } from 'lucide-react';

import Link from '@/components/ui/Link';
import type { SellerTopListing } from '@/features/order/services/orderApi';
import { formatPrice } from '@/lib/format';

/** Mười sản phẩm có doanh thu cao nhất trong kỳ. */
export default function TopListingsTable({ items }: { items: SellerTopListing[] }) {
  return (
    <section aria-labelledby="top-listings-title" className="rounded-[12px] border border-slate-200 bg-white p-6">
      <h2 id="top-listings-title" className="text-base font-semibold text-slate-900">Bán chạy</h2>
      {items.length ? (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="text-xs text-slate-400">
            <tr className="border-b border-slate-100">
              <th className="w-8 pb-2 font-normal">#</th>
              <th className="pb-2 font-normal">Sản phẩm</th>
              <th className="pb-2 text-right font-normal" title="Tổng lượt xem từ khi đăng tin">Lượt xem</th>
              <th className="pb-2 text-right font-normal">Đã bán</th>
              <th className="pb-2 text-right font-normal">Doanh thu</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item, index) => (
              <tr key={item.listingId} className="border-b border-slate-100 last:border-0">
                <td className="py-3 tabular-nums text-slate-400">{index + 1}</td>
                <td className="py-3 pr-3">
                  <Link href={`/listings/${item.listingId}`} className="flex items-center gap-3 text-slate-900 hover:underline">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100">
                      {item.imageUrl
                        ? <img src={item.imageUrl} alt="" loading="lazy" className="h-full w-full object-cover" />
                        : <Package className="h-4 w-4 text-slate-400" aria-hidden="true" />}
                    </span>
                    <span className="line-clamp-1">{item.title || 'Sản phẩm'}</span>
                  </Link>
                </td>
                <td className="py-3 text-right tabular-nums text-slate-500">
                  <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" aria-hidden="true" />{item.viewCount.toLocaleString('vi-VN')}</span>
                </td>
                <td className="py-3 text-right tabular-nums text-slate-700">{item.quantity.toLocaleString('vi-VN')}</td>
                <td className="py-3 text-right font-semibold tabular-nums text-slate-900">{formatPrice(item.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Chưa có sản phẩm bán được.</p>
      )}
    </section>
  );
}
