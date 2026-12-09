import type { ChatOffer } from "@/features/offer/types";

export type ConversationType = "DIRECT" | "LISTING";
export type MessageType = "TEXT" | "IMAGE" | "FILE" | "MIXED" | "SYSTEM" | "OFFER";

export interface ChatAttachment {
  id?: string;
  url: string;
  publicId?: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  sortOrder?: number;
}

export interface ChatAttachmentUpload {
  token: string;
  url: string;
  publicId?: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ChatParticipant {
  id: string;
  fullName: string;
  avatarUrl?: string;
  role: string;
  online: boolean;
  lastSeenAt?: string;
  profileUrl?: string;
}

export interface ListingSummary {
  id: string;
  title: string;
  price: number;
  primaryImageUrl?: string;
  status?: string;
}

export interface LastMessageSummary {
  id: string;
  senderId: string;
  preview: string;
  type: MessageType;
  createdAt: string;
}

export interface Conversation {
  id: string;
  type: ConversationType;
  identityScope?: 'PERSONAL' | 'SHOP';
  listing?: ListingSummary;
  partner?: ChatParticipant;
  lastMessage?: LastMessageSummary;
  unreadCount: number;
  lastMessageAt?: string;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderAvatarUrl?: string;
  content?: string;
  type: MessageType;
  attachments: ChatAttachment[];
  replyTo?: MessageReference;
  forwardedFrom?: MessageReference;
  reactions: MessageReaction[];
  offer?: ChatOffer;
  order?: MessageOrder;
  createdAt: string;
  readByRecipient: boolean;
}

export interface MessageOrder {
  orderId: number;
  buyerId: string;
  listingScope: "PERSONAL" | "SHOP";
}

export interface MessageReference {
  messageId: string;
  senderId: string;
  senderName: string;
  contentPreview: string;
  type: MessageType;
}

export interface MessageReaction {
  emoji: string;
  userIds: string[];
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface CreateConversationPayload {
  partnerId?: string;
  listingId?: string;
  partnerScope?: 'PERSONAL' | 'SHOP';
}

export interface SendMessagePayload {
  clientMessageId?: string;
  content?: string;
  attachmentTokens?: string[];
  replyToMessageId?: string;
  forwardedFromMessageId?: string;
}

export interface ChatEvent {
  type:
    | "MESSAGE_CREATED"
    | "MESSAGE_UPDATED"
    | "MESSAGE_READ"
    | "PRESENCE_CHANGED"
    | "TYPING_CHANGED";
  conversationId?: string;
  message?: Message;
  conversation?: Conversation;
  userId?: string;
  online?: boolean;
  lastSeenAt?: string;
  typing?: boolean;
  lastReadMessageId?: string;
}
