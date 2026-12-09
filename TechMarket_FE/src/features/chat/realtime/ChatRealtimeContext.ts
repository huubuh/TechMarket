import { createContext, useContext } from "react";
import type { ChatEvent, Message } from "../types";

export interface ChatDockTarget {
  listingId: string;
  listing: {
    id: string;
    title: string;
    price: number;
    imageUrl?: string;
  };
}

export interface ChatRealtimeContextValue {
  openDock: (target: ChatDockTarget) => void;
  closeDock: () => void;
  dockTarget: ChatDockTarget | null;
  subscribe: (listener: (event: ChatEvent) => void) => () => void;
  sendTyping: (conversationId: string, typing: boolean) => void;
  unreadCount: number;
  refreshUnreadCount: () => void;
  incomingMessage: Message | null;
  dismissIncomingMessage: () => void;
}

export const ChatRealtimeContext =
  createContext<ChatRealtimeContextValue | null>(null);

export function useChatRealtime() {
  const context = useContext(ChatRealtimeContext);
  if (!context)
    throw new Error(
      "useChatRealtime phải được dùng trong ChatRealtimeProvider",
    );
  return context;
}
