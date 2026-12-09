import { useQuery } from '@tanstack/react-query';
import { getProvinceWithWards } from '../services/addressApi';
import { addressQueryKeys } from '../queryKeys';
import type { Province, Ward } from '../types';

const EMPTY_WARDS: Ward[] = [];

export function useProvinceDetails(
  provinceCode?: string | number | null,
  enabled = true,
) {
  const hasProvinceCode = provinceCode !== undefined && provinceCode !== null && provinceCode !== '';
  const provinceQuery = useQuery<Province>({
    queryKey: addressQueryKeys.province(hasProvinceCode ? provinceCode : 'none'),
    enabled: enabled && hasProvinceCode,
    queryFn: ({ signal }) => getProvinceWithWards(Number(provinceCode), signal),
  });

  return {
    province: provinceQuery.data,
    wards: provinceQuery.data?.wards ?? EMPTY_WARDS,
    isLoading: provinceQuery.isLoading,
    isError: provinceQuery.isError,
    error: provinceQuery.error,
    refetch: provinceQuery.refetch,
  };
}
