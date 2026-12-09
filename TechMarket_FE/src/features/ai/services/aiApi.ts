import axiosClient from '@/services/axiosClient';

export interface BuildCardItem {
  category: string;
  categoryLabel: string;
  reason?: string | null;
  listing: {
    id: string;
    title: string;
    price: number;
    itemCondition?: string;
    primaryImageUrl?: string | null;
    sellerName?: string;
    city?: string | null;
    listingScope?: 'PERSONAL' | 'SHOP';
    shop?: { provinceCode?: string | null } | null;
  };
}

/** Cấu hình gợi ý; tổng tiền chưa gồm phí giao. */
export interface BuildCard {
  platform?: string | null;
  budget: number;
  // null với thẻ gợi ý một món: các lựa chọn để so sánh, không cộng tổng.
  total: number | null;
  items: BuildCardItem[];
  warnings: string[];
}

export interface AiChatResponse {
  reply: string;
  conversationId: string;
  build?: BuildCard | null;
  quickReplies?: string[];
}

export interface AiConversationSummary {
  id: string;
  title: string;
  updatedAt: string;
}

export interface AiConversationDetail {
  id: string;
  title: string;
  messages: { role: string; content: string; build?: BuildCard; quickReplies?: string[] }[];
}

export const aiApi = {
  deleteConversation: async (id: string) => {
    await axiosClient.delete(`/ai/conversations/${encodeURIComponent(id)}`);
  },
  history: async () => {
    const response = await axiosClient.get<{ data: AiConversationSummary[] }>('/ai/conversations');
    return response.data.data;
  },
  conversation: async (id: string) => {
    const response = await axiosClient.get<{ data: AiConversationDetail }>(`/ai/conversations/${encodeURIComponent(id)}`);
    return response.data.data;
  },
  /** viewedListingId: tin đang xem ở trang chi tiết, để trợ lý hiểu "món này". */
  chat: async (message: string, conversationId?: string, viewedListingId?: string) => {
    const response = await axiosClient.post<{ success: boolean; data: AiChatResponse }>('/ai/chat', {
      message,
      conversationId,
      uiContext: viewedListingId ? { listingId: viewedListingId } : undefined,
    });
    return response.data.data;
  },
};
