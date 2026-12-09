import { Client } from "@stomp/stompjs";
import SockJS from "sockjs-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "@/app/hooks";
import {
  ChatRealtimeContext,
  type ChatDockTarget,
  type ChatRealtimeContextValue,
} from "./ChatRealtimeContext";
import type { ChatEvent, Message } from "../types";
import { chatApi } from "../chatApi";

export function ChatRealtimeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { accessToken, isAuthenticated, user } = useAuth();
  const { pathname } = useLocation();
  const listenersRef = useRef(new Set<(event: ChatEvent) => void>());
  const pathnameRef = useRef(pathname);
  const dockTargetRef = useRef<ChatDockTarget | null>(null);
  const unreadRevisionRef = useRef(0);
  const [dockTarget, setDockTarget] = useState<ChatDockTarget | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [incomingMessage, setIncomingMessage] = useState<Message | null>(null);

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
      .getUnreadCount()
      .then((response) => {
        if (requestRevision === unreadRevisionRef.current) {
          setUnreadCount(Math.max(0, Number(response.data) || 0));
        }
      })
      .catch(() => {
        // Keep the last known badge value when the request is temporarily unavailable.
      });
  }, [isAuthenticated, user?.id]);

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
              unreadRevisionRef.current += 1;
              setUnreadCount((current) => current + 1);
              if (
                !pathnameRef.current.startsWith("/chat") &&
                !dockTargetRef.current
              ) {
                setIncomingMessage(event.message);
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
  }, [accessToken, isAuthenticated, refreshUnreadCount, user?.id]);

  const sendTyping = useCallback((conversationId: string, typing: boolean) => {
    void chatApi.updateTyping(conversationId, typing).catch(() => {
      // Typing is ephemeral; a failed update must not interrupt composing a message.
    });
  }, []);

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
