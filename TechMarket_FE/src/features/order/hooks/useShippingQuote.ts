import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';

import { orderApi, type CreateOrderPayload } from '@/features/order/services/orderApi';

/** Hỏi phí ship sau khi người mua chọn xong số lượng. */
export function useShippingQuote(payload: CreateOrderPayload, enabled: boolean) {
  const [quotedQuantity, setQuotedQuantity] = useState(payload.quantity);
  useEffect(() => {
    const timer = setTimeout(() => setQuotedQuantity(payload.quantity), 300);
    return () => clearTimeout(timer);
  }, [payload.quantity]);
  const pending = quotedQuantity !== payload.quantity;

  const query = useQuery({
    queryKey: ['order', 'shipping-quote', payload.listingId, quotedQuantity, payload.addressId, payload.paymentMethod],
    enabled,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      const response = await orderApi.quoteShipping({ ...payload, quantity: quotedQuantity });
      if (!response.success || !response.data) throw new Error(response.message || 'Không tính được phí vận chuyển.');
      return response.data.shippingFee;
    },
  });

  return {
    shippingFee: pending ? null : query.data ?? null,
    isCalculating: query.isFetching || (enabled && pending),
    error: query.isError ? query.error.message : null,
  };
}
