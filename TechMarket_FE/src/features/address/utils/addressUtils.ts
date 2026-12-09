import type { Province, ProvinceOption, Ward } from '../types';

export function toProvinceOptions(provinces: Province[]): ProvinceOption[] {
  return provinces
    .map((province) => ({
      code: String(province.code),
      name: getProvinceDisplayName(province.name),
    }))
    .sort((first, second) => Number(first.code) - Number(second.code));
}

export function getProvinceDisplayName(name: string): string {
  return name.replace(/^(Tỉnh|Thành phố)\s+/i, '').trim();
}

function normalizeLocationName(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/^(thanh pho|tp|tinh|quan|huyen|thi xa|thi tran|phuong|xa)\.?\s*/, '')
    .replace(/[^a-z0-9]/g, '');
}

export function findLocationByName<T extends { name: string }>(
  items: T[],
  value: string,
): T | undefined {
  const normalizedValue = normalizeLocationName(value);
  if (!normalizedValue) return undefined;
  return items.find((item) => normalizeLocationName(item.name) === normalizedValue);
}

export function getProvinceCodeFromLocation(
  location?: string | null,
  provinces: ProvinceOption[] = [],
): string | undefined {
  const provinceName = location?.split(',').pop()?.trim();
  if (!provinceName) return undefined;

  const normalizedName = normalizeLocationName(provinceName);
  return provinces.find((province) => normalizeLocationName(province.name) === normalizedName)?.code;
}

export function getProvinceName(
  code?: string | null,
  provinces: ProvinceOption[] = [],
): string | undefined {
  return provinces.find((province) => province.code === code)?.name;
}

export function getWardByCode(wards: Ward[], wardCode?: string | number | null): Ward | undefined {
  if (wardCode === undefined || wardCode === null || wardCode === '') return undefined;
  return wards.find((ward) => String(ward.code) === String(wardCode));
}

export function formatProvinceAndWard(province: Province, wardCode?: string | number | null): string {
  return [getWardByCode(province.wards ?? [], wardCode)?.name, province.name]
    .filter(Boolean)
    .join(', ');
}

export function joinAddressParts(...values: Array<string | null | undefined>): string {
  return values
    .flatMap((value) => value?.split(',') ?? [])
    .map((part) => part.trim())
    .filter((part, index, parts) =>
      part && part.toLocaleLowerCase() !== parts[index - 1]?.toLocaleLowerCase(),
    )
    .join(', ');
}
