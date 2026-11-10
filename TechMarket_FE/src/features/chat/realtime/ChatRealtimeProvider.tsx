import { Client } from "@stomp/stompjs";
import { useQueryClient } from "@tanstack/react-query";
import SockJS from "sockjs-client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { useAuthStore } from "@/features/auth/authStore";
import { useLocation } from "react-router-dom";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import {
  ChatRealtimeContext,
  type ChatDockTarget,
  type ChatRealtimeContextValue,
} from "./ChatRealtimeContext";
import type { ChatEvent, Message } from "../types";
import { chatApi } from "../services/chatApi";
import { refreshForSignal, type UserSignalType } from "./userSignals";

export function ChatRealtimeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const accessToken = useAuthStore((state) => state.accessToken);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  const queryClient = useQueryClient();
  const { pathname } = useLocation();
  const actorScope = useActiveIdentityStore((state) => state.scope);
  const listenersRef = useRef(new Set<(event: ChatEvent) => void>());
  const pathnameRef = useRef(pathname);
  const dockTargetRef = useRef<ChatDockTarget | null>(null);
  const unreadRevisionRef = useRef(0);
  const [dockTarget, setDockTarget] = useState<ChatDockTarget | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingMessage, setIncomingMessage] = useState<Message | null>(null);

  useLayoutEffect(() => {
    unreadRevisionRef.current += 1;
    dockTargetRef.current = null;
    setDockTarget(null);
    setIncomingMessage(null);
    setUnreadCount(0);
  }, [actorScope]);

  useEffect(() => {
    pathnameRef.current = pathname;
    if (pathname.startsWith("/chat")) setIncomingMessage(null);
  }, [pathname]);

  useEffect(() => {
    dockTargetRef.current = dockTarget;
  }, [dockTarget]);

  const subscribe = useCallback((listener: (event: ChatEvent) => void) => {
    listenersRef.current.add(listener);
    return () => listenersRef.current.delete(listener);
  }, []);

  const refreshUnreadCount = useCallback(() => {
    if (!isAuthenticated || !user?.id) {
      unreadRevisionRef.current += 1;
      setUnreadCount(0);
      setIncomingMessage(null);
      return;
    }

    const requestRevision = unreadRevisionRef.current;
    void chatApi
      .getUnreadCount(actorScope)
      .then((response) => {
        if (requestRevision === unreadRevisionRef.current) {
          setUnreadCount(Math.max(0, Number(response.data) || 0));
        }
      })
      .catch(() => {
        // Keep the last known badge value when the request is temporarily unavailable.
      });
  }, [actorScope, isAuthenticated, user?.id]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  useEffect(() => {
    if (!isAuthenticated || !accessToken || !user?.id) {
      return;
    }

    const wsUrl =
      import.meta.env.VITE_WS_URL || "http://localhost:8080/api/ws-chat";
    let heartbeatId: number | undefined;
    let connectedBefore = false;
    const clearHeartbeat = () => {
      if (heartbeatId !== undefined) {
        window.clearInterval(heartbeatId);
        heartbeatId = undefined;
      }
    };
    const client = new Client({
      webSocketFactory: () => new SockJS(wsUrl),
      connectHeaders: { Authorization: `Bearer ${accessToken}` },
      reconnectDelay: 5000,
      onConnect: () => {
        client.subscribe(`/topic/chat/${user.id}`, (output) => {
          try {
            const event = JSON.parse(output.body) as ChatEvent;
            if (
              event.type === "MESSAGE_CREATED" &&
              event.message &&
              event.message.senderId !== user.id
            ) {
              const incomingMessage = event.message;
              unreadRevisionRef.current += 1;
              // Unread totals are scoped by the active persona on the REST API.
              // Reconcile instead of incrementing blindly because the websocket
              // topic is shared by the personal and shop identities.
              refreshUnreadCount();
              if (!pathnameRef.current.startsWith("/chat") && !dockTargetRef.current) {
                const scopeRevision = unreadRevisionRef.current;
                void chatApi.getConversations("", 0, 50, actorScope).then((response) => {
                  if (scopeRevision !== unreadRevisionRef.current) return;
                  const belongsToCurrentScope = Boolean(
                    response.data?.content.some((conversation) => conversation.id === event.conversationId),
                  );
                  if (belongsToCurrentScope && !pathnameRef.current.startsWith("/chat") && !dockTargetRef.current) {
                    setIncomingMessage(incomingMessage);
                  }
                }).catch(() => {
                  // The unread REST refresh remains the source of truth when the list is unavailable.
                });
              }
            }
            if (event.type === "MESSAGE_READ" && event.userId === user.id) {
              refreshUnreadCount();
            }
            listenersRef.current.forEach((listener) => listener(event));
          } catch {
            // Ignore malformed events; the next REST refresh will reconcile state.
          }
        });
        // Kênh riêng báo đơn hàng hoặc thông báo vừa đổi.
        client.subscribe(`/topic/user/${user.id}`, (output) => {
          try {
            refreshForSignal(queryClient, (JSON.parse(output.body) as { type?: UserSignalType }).type);
          } catch {
            refreshForSignal(queryClient);
          }
        });
        // Kết nối lại thì tải bù dữ liệu.
        if (connectedBefore) refreshForSignal(queryClient);
        connectedBefore = true;
        clearHeartbeat();
        heartbeatId = window.setInterval(() => {
          if (client.connected) {
            client.publish({ destination: "/app/chat.heartbeat", body: "{}" });
          }
        }, 30_000);
      },
      onWebSocketClose: () => {
        clearHeartbeat();
      },
    });
    client.activate();

    return () => {
      clearHeartbeat();
      void client.deactivate();
    };
  }, [accessToken, actorScope, isAuthenticated, queryClient, refreshUnreadCount, user?.id]);

  const sendTyping = useCallback((conversationId: string, typing: boolean) => {
    void chatApi.updateTyping(conversationId, typing, actorScope).catch(() => {
      // Typing is ephemeral; a failed update must not interrupt composing a message.
    });
  }, [actorScope]);

  const value = useMemo<ChatRealtimeContextValue>(
    () => ({
      openDock: (target) => {
        setIncomingMessage(null);
        setDockTarget(target);
      },
      closeDock: () => setDockTarget(null),
      dockTarget,
      subscribe,
      sendTyping,
      unreadCount,
      refreshUnreadCount,
      incomingMessage,
      dismissIncomingMessage: () => setIncomingMessage(null),
    }),
    [
      dockTarget,
      incomingMessage,
      refreshUnreadCount,
      sendTyping,
      subscribe,
      unreadCount,
    ],
  );

  return (
    <ChatRealtimeContext.Provider value={value}>
      {children}
    </ChatRealtimeContext.Provider>
  );
}
