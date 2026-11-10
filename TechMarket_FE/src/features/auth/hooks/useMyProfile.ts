import { useQuery } from '@tanstack/react-query';

import { useAuthStore } from '@/features/auth/authStore';
import { authApi } from '@/features/auth/services/authApi';
import { authQueryKeys } from '@/features/auth/queryKeys';
import type { User } from '@/features/auth/types';

export function useMyProfile() {
  const user = useAuthStore((state) => state.user);
  const query = useQuery({
    queryKey: authQueryKeys.profile(user?.id ?? 'anonymous'),
    enabled: Boolean(user),
    queryFn: async () => {
      const response = await authApi.getProfile<User>();
      if (!response.success || !response.data) throw new Error('Không thể tải thông tin hồ sơ.');
      return response.data;
    },
  });
  const profile = query.data;
  const hasContactInfo = Boolean(
    profile?.phone?.trim() && profile.address?.trim() && profile.ward?.trim() && profile.city?.trim(),
  );
  return { profile, hasContactInfo, isLoading: query.isPending };
}
