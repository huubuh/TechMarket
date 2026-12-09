import type { Message } from "../types";

export function appendMessageIfMissing(messages: Message[], message: Message) {
  return messages.some((item) => item.id === message.id)
    ? messages
    : [...messages, message];
}

export function replaceMessage(messages: Message[], updatedMessage: Message) {
  return messages.map((message) =>
    message.id === updatedMessage.id ? updatedMessage : message,
  );
}

export function markOwnMessagesRead(
  messages: Message[],
  currentUserId: string | undefined,
  lastReadMessageId?: string,
) {
  const readIndex = lastReadMessageId
    ? messages.findIndex((message) => message.id === lastReadMessageId)
    : messages.length - 1;

  if (readIndex < 0) return messages;

  return messages.map((message, index) =>
    index <= readIndex && message.senderId === currentUserId
      ? { ...message, readByRecipient: true }
      : message,
  );
}
