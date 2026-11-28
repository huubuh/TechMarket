import { useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/authStore';
import { useConfirm } from '@/components/ui/useConfirm';
import type { ScopeIssue } from '@/features/identity/scope';
import { needsMeetup } from '@/features/order/utils/meetup';
import { orderApi, type MeetupPayload, type OrderItemData, type OrderMode, type OrderScope, type OrderStatus } from '@/features/order/services/orderApi';
import { ORDER_PAGE_SIZE, ORDER_STATUS_LABELS } from '@/features/order/config/orderStatus';
import { orderQueryKeys } from '@/features/order/queryKeys';
import { listingQueryKeys } from '@/features/listing/queryKeys';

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
  const confirm = useConfirm();
  const pendingOrderIdsRef = useRef(new Set<number>());
  const [pendingOrderIds, setPendingOrderIds] = useState<ReadonlySet<number>>(() => new Set());
  const [mutationError, setMutationError] = useState<string | null>(null);
  const userId = user?.id ?? 'anonymous';
  const orderParams: Record<string, string> = { page: String(page), size: String(ORDER_PAGE_SIZE) };

  if (search) orderParams.search = search;
  if (status) orderParams.status = status;
  if (shippingMethod) orderParams.shippingMethod = shippingMethod;
  if (mode === 'sold') orderParams.listingScope = scope;

  const ordersKey = mode === 'bought' ? orderQueryKeys.bought(userId) : orderQueryKeys.sold(userId, scope);
  const ordersEnabled = Boolean(user?.id) && scopeReady && !scopeIssue && (mode !== 'sold' || scope !== 'SHOP' || shopAvailable);
  const fetchOrders = (params: Record<string, string>, signal?: AbortSignal) => mode === 'bought'
    ? orderApi.getBoughtOrders(params, signal)
    : orderApi.getSoldOrders(params, signal);

  const ordersQuery = useQuery({
    queryKey: [...ordersKey, orderParams],
    enabled: ordersEnabled,
    queryFn: async ({ signal }) => {
      const response = await fetchOrders(orderParams, signal);
      if (!response.data) throw new Error('Không tải được danh sách đơn hàng.');
      return response.data;
    },
  });

  const countsQuery = useQuery({
    queryKey: [...ordersKey, 'status-counts'],
    enabled: ordersEnabled,
    queryFn: async () => {
      const response = mode === 'bought'
        ? await orderApi.getBoughtStatusCounts()
        : await orderApi.getSoldStatusCounts(scope);
      const counts: Partial<Record<OrderStatus, number>> = {};
      (response.data ?? []).forEach((item) => { counts[item.status] = item.count; });
      return counts;
    },
  });

  const loadSuggestions = async (term: string, signal: AbortSignal, limit: number) => {
    const response = await fetchOrders({ ...orderParams, page: '0', size: String(limit), search: term }, signal);
    return (response.data?.content ?? []).map((order) => ({
      id: String(order.id),
      title: order.listing.title || `#${order.orderCode}`,
      imageUrl: order.listing.primaryImageUrl,
      subtitle: order.listing.title ? `#${order.orderCode} · ${ORDER_STATUS_LABELS[order.status]}` : ORDER_STATUS_LABELS[order.status],
    }));
  };

  const fetchDetail = async (orderId: string) => {
    const response = await orderApi.getOrder(Number(orderId), scope);
    if (!response.data) throw new Error('Không tải được chi tiết đơn hàng.');
    return response.data;
  };

  const detailQuery = useQuery({
    queryKey: selectedOrderId
      ? orderQueryKeys.detail(userId, selectedOrderId, mode, scope)
      : [...orderQueryKeys.detail(userId, '', mode, scope)],
    enabled: Boolean(selectedOrderId) && scopeReady && !scopeIssue,
    queryFn: () => fetchDetail(selectedOrderId!),
  });

  // Tải sẵn chi tiết khi rê chuột vào đơn.
  const prefetchDetail = (orderId: number) => {
    if (!scopeReady || scopeIssue) return;
    void queryClient.prefetchQuery({
      queryKey: orderQueryKeys.detail(userId, String(orderId), mode, scope),
      queryFn: () => fetchDetail(String(orderId)),
      staleTime: 30_000,
    });
  };

  const [cancelTarget, setCancelTarget] = useState<OrderItemData | null>(null);
  const [meetupTarget, setMeetupTarget] = useState<OrderItemData | null>(null);

  const updateOrder = async (order: OrderItemData, nextStatus: OrderStatus, reason?: string, meetup?: MeetupPayload) => {
    if (pendingOrderIdsRef.current.has(order.id)) return;
    // Hủy thì mở hộp chọn lý do thay cho hộp xác nhận.
    if (nextStatus === 'CANCELLED' && reason === undefined) {
      setCancelTarget(order);
      return;
    }
    // Xác nhận đơn gặp trực tiếp thì mở hộp nhập điểm hẹn.
    if (nextStatus === 'CONFIRMED' && needsMeetup(order) && !meetup) {
      setMeetupTarget(order);
      return;
    }
    const prompt: Partial<Record<OrderStatus, { title: string; description?: string; confirmText?: string }>> = {
      CONFIRMED: { title: 'Xác nhận đơn hàng?', description: 'Người mua sẽ được thông báo đơn đã được nhận.', confirmText: 'Xác nhận đơn' },
      SHIPPING: { title: 'Tạo vận đơn và giao hàng?', description: 'Hệ thống sẽ tạo vận đơn với đơn vị vận chuyển.', confirmText: 'Tạo vận đơn' },
      COMPLETED: { title: 'Bạn đã nhận được hàng?', description: 'Đơn sẽ hoàn tất và không thể hủy sau khi xác nhận.', confirmText: 'Đã nhận hàng' },
    };
    const question = meetup ? undefined : prompt[nextStatus];
    if (question && !(await confirm({ ...question, title: `${question.title} #${order.orderCode}` }))) return;

    pendingOrderIdsRef.current.add(order.id);
    setPendingOrderIds(new Set(pendingOrderIdsRef.current));
    setMutationError(null);

    try {
      const response = await orderApi.updateOrderStatus(order.id, nextStatus, scope, reason, meetup);
      if (!response.success) throw new Error(response.message || 'Không thể cập nhật đơn hàng.');
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: orderQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: listingQueryKeys.mine(userId, scope) }),
      ]);
    } catch (error) {
      setMutationError(error instanceof Error ? error.message : 'Không thể cập nhật đơn hàng.');
    } finally {
      pendingOrderIdsRef.current.delete(order.id);
      setPendingOrderIds(new Set(pendingOrderIdsRef.current));
    }
  };

  const submitCancel = async (reason: string) => {
    const target = cancelTarget;
    setCancelTarget(null);
    if (target) await updateOrder(target, 'CANCELLED', reason);
  };

  const submitMeetup = async (meetup: MeetupPayload) => {
    const target = meetupTarget;
    setMeetupTarget(null);
    if (target) await updateOrder(target, 'CONFIRMED', undefined, meetup);
  };

  return {
    ordersQuery,
    ordersEnabled,
    suggestionQueryKey: [...ordersKey, status, shippingMethod],
    loadSuggestions,
    countsQuery,
    detailQuery,
    pendingOrderIds,
    mutationError,
    updateOrder,
    prefetchDetail,
    cancelTarget,
    closeCancel: () => setCancelTarget(null),
    submitCancel,
    meetupTarget,
    closeMeetup: () => setMeetupTarget(null),
    submitMeetup,
  };
}
