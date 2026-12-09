const ADDRESS_API_BASE_URL = 'https://provinces.open-api.vn/api';

export interface Ward {
  code: number;
  name: string;
  district_code?: number;
}

export interface District {
  code: number;
  name: string;
  province_code?: number;
  wards?: Ward[];
}

export interface Province {
  code: number;
  name: string;
  districts?: District[];
}

async function requestAddressData<T>(url: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`Address API request failed with status ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export function getProvinces(signal?: AbortSignal) {
  return requestAddressData<Province[]>(`${ADDRESS_API_BASE_URL}/p/`, signal);
}

export function getProvinceWithDistricts(code: number, signal?: AbortSignal) {
  return requestAddressData<Province>(`${ADDRESS_API_BASE_URL}/p/${code}?depth=2`, signal);
}

export function getDistrictWithWards(code: number, signal?: AbortSignal) {
  return requestAddressData<District>(`${ADDRESS_API_BASE_URL}/d/${code}?depth=2`, signal);
}
