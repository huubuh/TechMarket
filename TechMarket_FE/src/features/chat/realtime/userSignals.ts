import type { QueryClient } from '@tanstack/react-query';

import { notificationQueryKeys } from '@/features/notification/queryKeys';
import { orderQueryKeys } from '@/features/order/queryKeys';

export type UserSignalType = 'ORDER' | 'NOTIFICATION';

const SIGNAL_QUERIES: Record<UserSignalType, readonly (readonly string[])[]> = {
  ORDER: [orderQueryKeys.all],
  NOTIFICATION: [notificationQueryKeys.all],
};

/** Tải lại dữ liệu theo tín hiệu từ server. */
export function refreshForSignal(queryClient: QueryClient, type?: UserSignalType) {
  const keys = type ? SIGNAL_QUERIES[type] : Object.values(SIGNAL_QUERIES).flat();
  keys?.forEach((queryKey) => void queryClient.invalidateQueries({ queryKey }));
}
