import axiosClient from '@/services/axiosClient';
import type { Province } from '../types';

const ADDRESS_API_V2_BASE_URL = 'https://provinces.open-api.vn/api/v2';

async function requestAddressData<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await axiosClient.get<T>(url, { signal });
  return response.data;
}

export function getProvinces(signal?: AbortSignal): Promise<Province[]> {
  return requestAddressData<Province[]>(`${ADDRESS_API_V2_BASE_URL}/p/`, signal);
}

export function getProvinceWithWards(code: number, signal?: AbortSignal): Promise<Province> {
  return requestAddressData<Province>(
    `${ADDRESS_API_V2_BASE_URL}/p/${code}/?depth=2`,
    signal,
  );
}
