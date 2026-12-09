import type { SellerCategoryRevenue } from '@/features/order/services/orderApi';
import { formatPrice } from '@/lib/format';

/** Doanh thu theo danh mục, mỗi danh mục một thanh ngang kèm tỉ lệ. */
export default function CategoryRevenueCard({ categories, total }: { categories: SellerCategoryRevenue[]; total: number }) {
  return (
    <section aria-labelledby="category-revenue-title" className="rounded-[12px] border border-slate-200 bg-white p-6">
      <h2 id="category-revenue-title" className="text-base font-semibold text-slate-900">Theo danh mục</h2>
      {categories.length ? (
        <ul className="mt-5 space-y-4">
          {categories.map((category) => {
            const percent = total > 0 ? (category.amount / total) * 100 : 0;
            return (
              <li key={category.name}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="truncate text-slate-700">{category.name}</span>
                  <span className="shrink-0 tabular-nums">
                    <span className="font-semibold text-slate-900">{formatPrice(category.amount)}</span>
                    <span className="ml-2 inline-block w-12 text-right text-xs text-slate-400">
                      {percent.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%
                    </span>
                  </span>
                </div>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100">
                  <div className="h-1.5 rounded-full bg-[var(--tm-primary)]" style={{ width: `${Math.max(percent, 1)}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-slate-500">Chưa có doanh thu.</p>
      )}
    </section>
  );
}
