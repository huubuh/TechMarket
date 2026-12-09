import { apiRequest } from "@/services/axiosClient";
import type {
  ChatAttachmentUpload,
  Conversation,
  CreateConversationPayload,
  Message,
  PagedResponse,
  SendMessagePayload,
} from "./types";

export const chatApi = {
  createConversation: (payload: CreateConversationPayload) =>
    apiRequest<Conversation>({
      url: "/chat/conversations",
      method: "POST",
      data: payload,
    }),
  getConversations: (keyword = "", page = 0, size = 30) =>
    apiRequest<PagedResponse<Conversation>>({
      url: "/chat/conversations",
      params: { keyword: keyword || undefined, page, size },
    }),
  getConversation: (conversationId: string) =>
    apiRequest<Conversation>({ url: `/chat/conversations/${conversationId}` }),
  getMessages: (conversationId: string, before?: string, page = 0, size = 50) =>
    apiRequest<PagedResponse<Message>>({
      url: `/chat/conversations/${conversationId}/messages`,
      params: { before, page, size },
    }),
  sendMessage: (conversationId: string, payload: SendMessagePayload) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages`,
      method: "POST",
      data: payload,
    }),
  recallMessage: (conversationId: string, messageId: string) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages/${messageId}`,
      method: "DELETE",
    }),
  toggleReaction: (conversationId: string, messageId: string, emoji: string) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages/${messageId}/reaction`,
      method: "PUT",
      data: { emoji },
    }),
  updateTyping: (conversationId: string, typing: boolean) =>
    apiRequest<void>({
      url: `/chat/conversations/${conversationId}/typing`,
      method: "PUT",
      data: { typing },
    }),
  markRead: (conversationId: string, messageId: string) =>
    apiRequest<Conversation>({
      url: `/chat/conversations/${conversationId}/read`,
      method: "PUT",
      data: { messageId },
    }),
  getUnreadCount: () => apiRequest<number>({ url: "/chat/unread-count" }),
  uploadAttachment: (file: File) => {
    const data = new FormData();
    data.append("file", file);
    return apiRequest<ChatAttachmentUpload>({
      url: "/chat/attachments",
      method: "POST",
      data,
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};
