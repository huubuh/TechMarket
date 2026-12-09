import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { chatApi } from "../services/chatApi";
import type { Message } from "../types";
import type { ActiveScope } from "@/features/identity/activeIdentityStore";
import { errorMessage } from "../utils/errorMessage";

interface UseChatMessageHistoryOptions {
  conversationId?: string;
  actorScope: ActiveScope;
  currentUserId?: string;
  messages: Message[];
  setMessages: Dispatch<SetStateAction<Message[]>>;
  setError: Dispatch<SetStateAction<string | null>>;
  loading: boolean;
  typing: boolean;
}

export function useChatMessageHistory({
  conversationId,
  actorScope,
  currentUserId,
  messages,
  setMessages,
  setError,
  loading,
  typing,
}: UseChatMessageHistoryOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hasOlder, setHasOlder] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const requestVersionRef = useRef(0);
  const initializedConversationIdRef = useRef<string | undefined>(undefined);
  const olderRequestInFlightRef = useRef(false);
  const stickToBottomRef = useRef(true);
  const latestMessageIdRef = useRef<string | undefined>(undefined);
  const prependSnapshotRef = useRef<{ height: number; top: number } | null>(
    null,
  );

  useLayoutEffect(() => {
    requestVersionRef.current += 1;
    olderRequestInFlightRef.current = false;
    prependSnapshotRef.current = null;
    stickToBottomRef.current = true;
    latestMessageIdRef.current = undefined;
    if (initializedConversationIdRef.current !== conversationId) {
      setHasOlder(false);
    }
    setLoadingOlder(false);
  }, [actorScope, conversationId]);

  const setInitialPageLast = useCallback(
    (conversationId: string, last: boolean) => {
      initializedConversationIdRef.current = conversationId;
      setHasOlder(!last);
    },
    [],
  );

  const loadOlder = useCallback(async () => {
    const oldest = messages[0];
    if (
      !conversationId ||
      !oldest?.createdAt ||
      loading ||
      !hasOlder ||
      olderRequestInFlightRef.current
    ) {
      return;
    }

    olderRequestInFlightRef.current = true;
    setLoadingOlder(true);
    const requestVersion = requestVersionRef.current;
    try {
      const response = await chatApi.getMessages(
        conversationId,
        oldest.createdAt,
        0,
        50,
        actorScope,
      );
      if (requestVersion !== requestVersionRef.current) return;
      const olderMessages = [...(response.data?.content ?? [])].reverse();
      const existingIds = new Set(messages.map((message) => message.id));
      const additions = olderMessages.filter(
        (message) => !existingIds.has(message.id),
      );
      if (additions.length > 0) {
        const container = containerRef.current;
        if (container) {
          prependSnapshotRef.current = {
            height: container.scrollHeight,
            top: container.scrollTop,
          };
        }
        setMessages((current) => {
          const currentIds = new Set(current.map((message) => message.id));
          return [
            ...additions.filter((message) => !currentIds.has(message.id)),
            ...current,
          ];
        });
      }
      setHasOlder(
        Boolean(response.data && !response.data.last && additions.length > 0),
      );
    } catch (requestError) {
      if (requestVersion === requestVersionRef.current) {
        setError(
          errorMessage(requestError, "Không thể tải tin nhắn cũ."),
        );
      }
    } finally {
      if (requestVersion === requestVersionRef.current) {
        olderRequestInFlightRef.current = false;
        setLoadingOlder(false);
      }
    }
  }, [actorScope, conversationId, hasOlder, loading, messages, setError, setMessages]);

  const handleScroll = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    stickToBottomRef.current =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      80;
    if (container.scrollTop < 80) void loadOlder();
  }, [loadOlder]);

  useLayoutEffect(() => {
    if (loading) return;
    const container = containerRef.current;
    if (!container) return;

    const latest = messages.at(-1);
    if (
      latest?.id !== latestMessageIdRef.current &&
      latest?.senderId === currentUserId
    ) {
      stickToBottomRef.current = true;
    }
    latestMessageIdRef.current = latest?.id;

    const snapshot = prependSnapshotRef.current;
    if (snapshot) {
      container.scrollTop =
        snapshot.top + container.scrollHeight - snapshot.height;
      prependSnapshotRef.current = null;
      return;
    }
    if (stickToBottomRef.current) container.scrollTop = container.scrollHeight;
  }, [conversationId, currentUserId, loading, messages, typing]);

  return {
    containerRef,
    hasOlder,
    loadingOlder,
    handleScroll,
    setInitialPageLast,
  };
}
