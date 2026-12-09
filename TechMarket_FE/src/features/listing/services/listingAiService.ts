import { apiRequest } from '@/services/axiosClient';
import type { ListingAiAnalysis, ListingAiRequest } from '../types/listingAi';

export const listingAiService = {
  async create(data: ListingAiRequest, signal: AbortSignal) {
    const response = await apiRequest<ListingAiAnalysis>({
      method: 'POST', url: '/ai/listing-analyses', data, signal, timeout: 15000,
    });
    return response.data;
  },
  async get(id: string, signal: AbortSignal) {
    const response = await apiRequest<ListingAiAnalysis>({
      method: 'GET', url: `/ai/listing-analyses/${id}`, signal, timeout: 15000,
    });
    return response.data;
  },
};
