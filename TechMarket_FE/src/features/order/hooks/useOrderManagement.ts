import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/authStore';
import type { ScopeIssue } from '@/features/identity/scope';
import { orderApi, type OrderItemData, type OrderMode, type OrderScope, type OrderStatus } from '@/features/order/services/orderApi';
import { ORDER_PAGE_SIZE } from '@/features/order/config/orderStatus';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { sellerQueryKeys } from '@/features/seller/queryKeys';

interface UseOrderManagementOptions {
  mode: OrderMode;
  scope: OrderScope;
  scopeReady: boolean;
  scopeIssue: ScopeIssue | null;
  shopAvailable: boolean;
  selectedOrderId: string | null;
  page: number;
  search: string;
  status: string;
  shippingMethod: string;
}

export function useOrderManagement({
  mode,
  scope,
  scopeReady,
  scopeIssue,
  shopAvailable,
  selectedOrderId,
  page,
  search,
  status,
  shippingMethod,
}: UseOrderManagementOptions) {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const pendingOrderIdsRef = useRef(new Set<number>());
  const [pendingOrderIds, setPendingOrderIds] = useState<ReadonlySet<number>>(() => new Set());
  const [mutationError, setMutationError] = useState<string | null>(null);
  const userId = user?.id ?? 'anonymous';
  const orderParams: Record<string, string> = { page: String(page), size: String(ORDER_PAGE_SIZE) };

  if (search) orderParams.search = search;
  if (status) orderParams.status = status;
  if (shippingMethod) orderParams.shippingMethod = shippingMethod;
  if (mode === 'sold') orderParams.listingScope = scope;

  const ordersQuery = useQuery({
    queryKey: mode === 'bought'
      ? [...orderQueryKeys.bought(userId), orderParams]
      : [...orderQueryKeys.sold(userId, scope), orderParams],
    enabled: Boolean(user?.id) && scopeReady && !scopeIssue && (mode !== 'sold' || scope !== 'SHOP' || shopAvailable),
    queryFn: async () => {
      const response = mode === 'bought'
        ? await orderApi.getBoughtOrders(orderParams)
        : await orderApi.getSoldOrders(orderParams);
      if (!response.data) throw new Error('Không tải được danh sách đơn hàng.');
      return response.data;
    },
  });

  const detailQuery = useQuery({
    queryKey: selectedOrderId
      ? orderQueryKeys.detail(userId, selectedOrderId, mode, scope)
      : [...orderQueryKeys.detail(userId, '', mode, scope)],
    enabled: Boolean(selectedOrderId) && scopeReady && !scopeIssue,
    queryFn: async () => {
      const response = await orderApi.getOrder(Number(selectedOrderId), scope);
      if (!response.data) throw new Error('Không tải được chi tiết đơn hàng.');
      return response.data;
    },
  });

  const updateOrder = async (order: OrderItemData, nextStatus: OrderStatus) => {
    const action = {
      CANCELLED: 'hủy đơn hàng',
      CONFIRMED: 'xác nhận đơn hàng',
      SHIPPING: 'chuyển đơn sang đang giao',
      COMPLETED: 'xác nhận đã nhận hàng',
      PENDING: 'cập nhật đơn hàng',
    }[nextStatus];
    if (pendingOrderIdsRef.current.has(order.id)) return;
    if (!window.confirm('Bạn muốn ' + action + ' #' + order.orderCode + '?')) return;

    pendingOrderIdsRef.current.add(order.id);
    setPendingOrderIds(new Set(pendingOrderIdsRef.current));
    setMutationError(null);

    try {
      const response = await orderApi.updateOrderStatus(order.id, nextStatus, scope);
      if (!response.success) throw new Error(response.message || 'Không thể cập nhật đơn hàng.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: sellerQueryKeys.dashboardListings(userId, scope) }),
      ]);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Không thể cập nhật đơn hàng.');
    } finally {
      pendingOrderIdsRef.current.delete(order.id);
      setPendingOrderIds(new Set(pendingOrderIdsRef.current));
    }
  };

  return { ordersQuery, detailQuery, pendingOrderIds, mutationError, updateOrder };
}
