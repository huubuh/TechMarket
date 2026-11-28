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
};
