import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/authStore';
import { authQueryKeys } from '@/features/auth/queryKeys';
import { addressQueryKeys } from '../queryKeys';
import { userAddressService, type UserAddressPayload } from '../services/userAddressService';

const MAX_ADDRESSES = 5;

async function unwrap<T>(request: Promise<{ success: boolean; data?: T; message?: string }>) {
  const response = await request;
  if (!response.success) throw new Error(response.message || 'Không lưu được địa chỉ.');
  return response.data as T;
}

export function useUserAddresses() {
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const listKey = addressQueryKeys.mine(user?.id ?? 'anonymous');

  const query = useQuery({
    queryKey: listKey,
    enabled: Boolean(user),
    queryFn: () => unwrap(userAddressService.list()),
  });

  // Địa chỉ mặc định được chép vào hồ sơ nên tải lại cả hồ sơ.
  const refresh = () => Promise.all([
    queryClient.invalidateQueries({ queryKey: listKey }),
    queryClient.invalidateQueries({ queryKey: authQueryKeys.profile(user?.id ?? 'anonymous') }),
  ]);

  const create = useMutation({
    mutationFn: (payload: UserAddressPayload) => unwrap(userAddressService.create(payload)),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UserAddressPayload }) =>
      unwrap(userAddressService.update(id, payload)),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: (id: string) => unwrap(userAddressService.remove(id)),
    onSuccess: refresh,
  });
  const setDefault = useMutation({
    mutationFn: (id: string) => unwrap(userAddressService.setDefault(id)),
    onSuccess: refresh,
  });

  const addresses = query.data ?? [];
  return {
    addresses,
    defaultAddress: addresses.find((address) => address.defaultAddress) ?? addresses[0],
    canAdd: addresses.length < MAX_ADDRESSES,
    isLoading: query.isPending,
    isError: query.isError,
    create,
    update,
    remove,
    setDefault,
  };
}
