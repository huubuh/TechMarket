import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Loader2, XCircle } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { orderApi } from '../services/orderApi';

export default function PaymentReturnPage() {
  const [searchParams] = useSearchParams();
  const params = Object.fromEntries(searchParams.entries());

  const resultQuery = useQuery({
    queryKey: ['order', 'vnpay-return', searchParams.toString()],
    retry: false,
    staleTime: Infinity,
    queryFn: async () => {
      const response = await orderApi.confirmVnPayReturn(params);
      if (!response.success || !response.data) throw new Error(response.message || 'Không xác nhận được kết quả thanh toán.');
      return response.data;
    },
  });

  const result = resultQuery.data;

  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-2xl border border-slate-200 bg-white px-6 py-10 text-center">
      {resultQuery.isLoading ? (
        <>
          <Loader2 className="h-10 w-10 animate-spin text-cyan-600" />
          <p className="text-sm text-slate-600">Đang xác nhận kết quả thanh toán...</p>
        </>
      ) : result?.paid ? (
        <>
          <CheckCircle2 className="h-12 w-12 text-status-success" />
          <h1 className="text-lg font-semibold text-slate-900">Thanh toán thành công</h1>
          <p className="text-sm text-slate-600">Đơn #{result.orderCode} đang chờ người bán xác nhận.</p>
        </>
      ) : (
        <>
          <XCircle className="h-12 w-12 text-status-danger" />
          <h1 className="text-lg font-semibold text-slate-900">Thanh toán chưa thành công</h1>
          <p className="text-sm text-slate-600">
            {resultQuery.isError
              ? resultQuery.error.message
              : `Đơn #${result?.orderCode} chưa được thanh toán. Bạn có thể thanh toán lại trước khi đơn hết hạn.`}
          </p>
        </>
      )}
      {!resultQuery.isLoading && (
        <Button asChild>
          <Link to={result ? `/my/orders?orderId=${result.orderId}` : '/my/orders'}>Xem đơn hàng</Link>
        </Button>
      )}
    </div>
  );
}
