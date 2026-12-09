import { apiRequest } from "@/services/axiosClient";
import type {
  ChatAttachmentUpload,
  Conversation,
  CreateConversationPayload,
  Message,
  PagedResponse,
  SendMessagePayload,
} from "../types";

type ActorScope = 'PERSONAL' | 'SHOP';
const scopeConfig = (actorScope?: ActorScope) => actorScope ? { actorScope } : {};

export const chatApi = {
  openOrderConversation: (orderId: number, actorScope: ActorScope) =>
    apiRequest<Conversation>({
      url: `/chat/orders/${orderId}/conversation`,
      method: 'POST',
      actorScope,
    }),
  createConversation: (payload: CreateConversationPayload, actorScope?: ActorScope) =>
    apiRequest<Conversation>({
      url: "/chat/conversations",
      method: "POST",
      data: payload,
      ...scopeConfig(actorScope),
    }),
  getConversations: (keyword = "", page = 0, size = 30, actorScope?: ActorScope) =>
    apiRequest<PagedResponse<Conversation>>({
      url: "/chat/conversations",
      params: { keyword: keyword || undefined, page, size },
      ...scopeConfig(actorScope),
    }),
  getConversation: (conversationId: string, actorScope?: ActorScope) =>
    apiRequest<Conversation>({ url: `/chat/conversations/${conversationId}`, ...scopeConfig(actorScope) }),
  getMessages: (conversationId: string, before?: string, page = 0, size = 50, actorScope?: ActorScope) =>
    apiRequest<PagedResponse<Message>>({
      url: `/chat/conversations/${conversationId}/messages`,
      params: { before, page, size },
      ...scopeConfig(actorScope),
    }),
  sendMessage: (conversationId: string, payload: SendMessagePayload, actorScope?: ActorScope) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages`,
      method: "POST",
      data: payload,
      ...scopeConfig(actorScope),
    }),
  recallMessage: (conversationId: string, messageId: string, actorScope?: ActorScope) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages/${messageId}`,
      method: "DELETE",
      ...scopeConfig(actorScope),
    }),
  toggleReaction: (conversationId: string, messageId: string, emoji: string, actorScope?: ActorScope) =>
    apiRequest<Message>({
      url: `/chat/conversations/${conversationId}/messages/${messageId}/reaction`,
      method: "PUT",
      data: { emoji },
      ...scopeConfig(actorScope),
    }),
  updateTyping: (conversationId: string, typing: boolean, actorScope?: ActorScope) =>
    apiRequest<void>({
      url: `/chat/conversations/${conversationId}/typing`,
      method: "PUT",
      data: { typing },
      ...scopeConfig(actorScope),
    }),
  markRead: (conversationId: string, actorScope?: ActorScope) =>
    apiRequest<Conversation>({
      url: `/chat/conversations/${conversationId}/read`,
      method: "PUT",
      ...scopeConfig(actorScope),
    }),
  getUnreadCount: (actorScope?: ActorScope) => apiRequest<number>({ url: "/chat/unread-count", ...scopeConfig(actorScope) }),
  uploadAttachment: (file: File, actorScope?: ActorScope) => {
    const data = new FormData();
    data.append("file", file);
    return apiRequest<ChatAttachmentUpload>({
      url: "/chat/attachments",
      method: "POST",
      data,
      headers: { "Content-Type": "multipart/form-data" },
      ...scopeConfig(actorScope),
    });
  },
};
