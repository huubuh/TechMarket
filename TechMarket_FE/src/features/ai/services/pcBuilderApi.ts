import { apiRequest } from '@/services/axiosClient';

export interface PcBuilderCheckItem {
  rule: string;
  status: 'PASS' | 'FAIL' | 'WARN' | 'UNKNOWN';
  message: string;
  listingIds: string[];
}

export interface PcBuilderCheckResponse {
  compatible: boolean;
  total: number;
  recommendedPsuWattage: number | null;
  checks: PcBuilderCheckItem[];
}

export interface SavedPcPartDto {
  id: string;
  title: string;
  price: number;
  primaryImageUrl?: string | null;
  categoryName?: string | null;
  categorySlug: string;
  itemCondition?: string | null;
  city?: string | null;
  listingScope?: 'PERSONAL' | 'SHOP' | null;
  sellerName?: string | null;
  specifications?: Record<string, unknown>;
  status: string;
  available: boolean;
}

export interface SavedPcBuildDto {
  id: string;
  name: string;
  budget: number | null;
  totalPrice: number;
  unavailableCount: number;
  parts: Record<string, SavedPcPartDto>;
  createdAt: string;
  updatedAt: string;
}

export interface SavePcBuildPayload {
  name: string;
  budget: number | null;
  slots: Record<string, string>;
}

export const pcBuilderApi = {
  checkBuild: (listingIds: string[], budget?: number | null) =>
    apiRequest<PcBuilderCheckResponse>({
      url: '/ai/pc-builder/check',
      method: 'POST',
      data: {
        listingIds,
        budget: budget && budget > 0 ? budget : null,
      },
    }),

  getSavedBuilds: () =>
    apiRequest<SavedPcBuildDto[]>({
      url: '/ai/pc-builder/builds',
      method: 'GET',
    }),

  createSavedBuild: (payload: SavePcBuildPayload) =>
    apiRequest<SavedPcBuildDto>({
      url: '/ai/pc-builder/builds',
      method: 'POST',
      data: payload,
    }),

  updateSavedBuild: (buildId: string, payload: SavePcBuildPayload) =>
    apiRequest<SavedPcBuildDto>({
      url: `/ai/pc-builder/builds/${encodeURIComponent(buildId)}`,
      method: 'PUT',
      data: payload,
    }),

  deleteSavedBuild: (buildId: string) =>
    apiRequest<void>({
      url: `/ai/pc-builder/builds/${encodeURIComponent(buildId)}`,
      method: 'DELETE',
    }),
};
