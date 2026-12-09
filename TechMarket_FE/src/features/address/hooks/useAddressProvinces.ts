import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getProvinces } from '../services/addressApi';
import { addressQueryKeys } from '../queryKeys';
import { toProvinceOptions } from '../utils/addressUtils';
import type { Province } from '../types';

const EMPTY_PROVINCES: Province[] = [];

export function useAddressProvinces(enabled = true) {
  const provincesQuery = useQuery({
    queryKey: addressQueryKeys.provinces(),
    enabled,
    queryFn: async ({ signal }) => {
      const provinces = await getProvinces(signal);
      if (provinces.length === 0) {
        throw new Error('Province API returned an empty list');
      }
      return provinces;
    },
  });
  const provinces = provincesQuery.data ?? EMPTY_PROVINCES;
  const provinceOptions = useMemo(() => toProvinceOptions(provinces), [provinces]);

  return {
    provinces,
    provinceOptions,
    isLoading: provincesQuery.isLoading,
    isError: provincesQuery.isError,
    error: provincesQuery.error,
    refetch: provincesQuery.refetch,
  };
}
