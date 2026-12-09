import axiosClient from '@/services/axiosClient';

export interface SuggestedLink {
  label: string;
  url: string;
}

export interface AiChatResponse {
  reply: string;
  conversationId: string;
  suggestedLinks?: SuggestedLink[];
}

export const aiApi = {
  chat: async (message: string, conversationId?: string) => {
    const response = await axiosClient.post<{ success: boolean; data: AiChatResponse }>('/ai/chat', {
      message,
      conversationId,
    });
    return response.data.data;
  },
};
