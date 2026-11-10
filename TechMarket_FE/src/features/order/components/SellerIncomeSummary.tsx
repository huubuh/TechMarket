import { useQuery } from "@tanstack/react-query";

import { useAuthStore } from "@/features/auth/authStore";
import { orderQueryKeys } from "@/features/order/queryKeys";
import { orderApi, type OrderScope } from "@/features/order/services/orderApi";
import { formatPrice } from "@/features/order/utils/orderFormatters";

/** Thu nhập tính từ tiền hàng của đơn bán, không gồm phí vận chuyển. */
export default function SellerIncomeSummary({ scope }: { scope: OrderScope }) {
  const userId = useAuthStore((state) => state.user?.id ?? "anonymous");
  const summaryQuery = useQuery({
    queryKey: [...orderQueryKeys.sold(userId, scope), "summary"],
    queryFn: async () => {
      const response = await orderApi.getSoldSummary(scope);
      if (!response.data) throw new Error("Không tải được thu nhập.");
      return response.data;
    },
  });
  const summary = summaryQuery.data;
  if (!summary) return null;

  return (
    <section className="grid gap-3 sm:grid-cols-2">
      <div className="p-4 bg-white border shadow-sm rounded-2xl border-slate-200">
        <p className="text-xs text-slate-500">Thu nhập từ đơn hoàn tất</p>
        <p className="mt-1 text-xl font-bold text-slate-900">
          {formatPrice(summary.completed.amount)}
        </p>
        <p className="text-xs text-slate-500">{summary.completed.count} đơn</p>
      </div>
      <div className="p-4 bg-white border shadow-sm rounded-2xl border-slate-200">
        <p className="text-xs text-slate-500">Đang xử lý (chưa hoàn tất)</p>
        <p className="mt-1 text-xl font-bold text-slate-700">
          {formatPrice(summary.processing.amount)}
        </p>
        <p className="text-xs text-slate-500">{summary.processing.count} đơn</p>
      </div>
    </section>
  );
}
