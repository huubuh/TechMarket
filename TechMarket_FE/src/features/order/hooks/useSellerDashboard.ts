import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/authStore';
import { orderQueryKeys } from '@/features/order/queryKeys';
import {
  orderApi,
  type OrderScope,
  type SellerDashboardPeriod,
  type ShippingMethod,
} from '@/features/order/services/orderApi';

/** Tải số liệu thống kê bán hàng theo danh tính và khoảng thời gian. */
export function useSellerDashboard(scope: OrderScope, days: SellerDashboardPeriod, shippingMethod?: ShippingMethod) {
  const userId = useAuthStore((state) => state.user?.id ?? 'anonymous');
  return useQuery({
    queryKey: [...orderQueryKeys.sold(userId, scope), 'dashboard', days, shippingMethod ?? 'ALL'],
    queryFn: async () => {
      const response = await orderApi.getSellerDashboard(scope, days, shippingMethod);
      if (!response.data) throw new Error('Không tải được thống kê.');
      return response.data;
    },
  });
}
