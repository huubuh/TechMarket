import { apiRequest } from '@/services/axiosClient';

export interface UserAddress {
  id: string;
  addressDetail: string;
  ward: string;
  city: string;
  defaultAddress: boolean;
}

export interface UserAddressPayload {
  addressDetail: string;
  ward: string;
  city: string;
}

const BASE_URL = '/users/me/addresses';

export const userAddressService = {
  list: () => apiRequest<UserAddress[]>({ url: BASE_URL }),
  create: (payload: UserAddressPayload) =>
    apiRequest<UserAddress>({ url: BASE_URL, method: 'POST', data: payload }),
  update: (id: string, payload: UserAddressPayload) =>
    apiRequest<UserAddress>({ url: `${BASE_URL}/${id}`, method: 'PUT', data: payload }),
  remove: (id: string) => apiRequest<void>({ url: `${BASE_URL}/${id}`, method: 'DELETE' }),
  setDefault: (id: string) =>
    apiRequest<UserAddress>({ url: `${BASE_URL}/${id}/default`, method: 'PATCH' }),
};

export function formatUserAddress(address: Pick<UserAddress, 'addressDetail' | 'ward' | 'city'>) {
  return [address.addressDetail, address.ward, address.city].filter(Boolean).join(', ');
}
