import {
  type Dispatch,
  type FormEvent,
  type SetStateAction,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { chatApi } from "../services/chatApi";
import { useConfirm } from "@/components/ui/useConfirm";
import type { ActiveScope } from "@/features/identity/activeIdentityStore";
import type { ChatAttachmentUpload, Conversation, Message } from "../types";
import { errorMessage } from "../utils/errorMessage";

const MAX_CHAT_ATTACHMENT_SIZE = 50 * 1024 * 1024;

interface UseChatComposerOptions {
  conversationId?: string;
  actorScope: ActiveScope;
  sendTyping: (conversationId: string, typing: boolean) => void;
  setMessages: Dispatch<SetStateAction<Message[]>>;
  setError: Dispatch<SetStateAction<string | null>>;
}

export function useChatComposer({
  conversationId,
  actorScope,
  sendTyping,
  setMessages,
  setError,
}: UseChatComposerOptions) {
  const confirm = useConfirm();
  const [input, setInput] = useState("");
  const [uploads, setUploads] = useState<ChatAttachmentUpload[]>([]);
  const [replyTo, setReplyTo] = useState<Message | null>(null);
  const [forwarding, setForwarding] = useState<Message | null>(null);
  const [forwardTargets, setForwardTargets] = useState<Conversation[]>([]);
  const [sending, setSending] = useState(false);
  const [forwardSending, setForwardSending] = useState(false);
  const [recallingMessageId, setRecallingMessageId] = useState<string | null>(
    null,
  );
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const typingTimerRef = useRef<number | undefined>(undefined);
  const typingSentRef = useRef(false);
  const typingLastSentAtRef = useRef(0);
  // Giữ id cho tới khi gửi thành công để BE chống trùng khi người dùng gửi lại.
  const pendingClientMessageIdRef = useRef<string | null>(null);
  const actorContextRef = useRef({ actorScope, conversationId });
  const isCurrentActorContext = useCallback(
    (scope: ActiveScope, id?: string) =>
      actorContextRef.current.actorScope === scope &&
      actorContextRef.current.conversationId === id,
    [],
  );

  const stopTyping = useCallback(
    (id?: string) => {
      if (typingTimerRef.current !== undefined)
        window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = undefined;
      if (typingSentRef.current && id) sendTyping(id, false);
      typingSentRef.current = false;
      typingLastSentAtRef.current = 0;
    },
    [sendTyping],
  );

  useEffect(
    () => () => stopTyping(conversationId),
    [conversationId, stopTyping],
  );

  const handleInputChange = useCallback(
    (value: string) => {
      setInput(value);
      pendingClientMessageIdRef.current = null;
      if (!conversationId) return;
      if (!value.trim()) {
        stopTyping(conversationId);
        return;
      }

      const now = Date.now();
      if (!typingSentRef.current || now - typingLastSentAtRef.current >= 800) {
        sendTyping(conversationId, true);
        typingSentRef.current = true;
        typingLastSentAtRef.current = now;
      }
      if (typingTimerRef.current !== undefined)
        window.clearTimeout(typingTimerRef.current);
      typingTimerRef.current = window.setTimeout(
        () => stopTyping(conversationId),
        1500,
      );
    },
    [conversationId, sendTyping, stopTyping],
  );

  const handleUpload = useCallback(
    async (file: File) => {
      if (file.size > MAX_CHAT_ATTACHMENT_SIZE) {
        setError("Mỗi tệp đính kèm tối đa 50MB.");
        return;
      }
      setUploading(true);
      setError(null);
      try {
        const response = await chatApi.uploadAttachment(file, actorScope);
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        if (response.data)
          setUploads((current) => [...current, response.data!].slice(0, 5));
      } catch (requestError) {
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        setError(
          errorMessage(requestError, "Không thể tải tệp lên."),
        );
      } finally {
        if (isCurrentActorContext(actorScope, conversationId)) setUploading(false);
      }
    },
    [actorScope, conversationId, isCurrentActorContext, setError],
  );

  const removeUpload = useCallback((token: string) => {
    setUploads((current) => current.filter((file) => file.token !== token));
  }, []);

  const handleSend = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      if (!conversationId || sending || (!input.trim() && uploads.length === 0))
        return;

      const content = input.trim();
      stopTyping(conversationId);
      setSending(true);
      setInput("");
      setError(null);
      const clientMessageId = pendingClientMessageIdRef.current ?? crypto.randomUUID();
      pendingClientMessageIdRef.current = clientMessageId;
      try {
        const response = await chatApi.sendMessage(conversationId, {
          clientMessageId,
          content: content || undefined,
          attachmentTokens: uploads.map((item) => item.token),
          replyToMessageId: replyTo?.id,
        }, actorScope);
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        if (response.data) {
          setMessages((current) =>
            current.some((item) => item.id === response.data?.id)
              ? current
              : [...current, response.data!],
          );
        }
        pendingClientMessageIdRef.current = null;
        setUploads([]);
        setReplyTo(null);
      } catch (requestError) {
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        setInput(content);
        setError(
          errorMessage(requestError, "Không thể gửi tin nhắn."),
        );
      } finally {
        if (isCurrentActorContext(actorScope, conversationId)) setSending(false);
      }
    },
    [
      conversationId,
      actorScope,
      isCurrentActorContext,
      input,
      replyTo?.id,
      sending,
      setError,
      setMessages,
      stopTyping,
      uploads,
    ],
  );

  const handleReaction = useCallback(
    async (message: Message, emoji: string) => {
      try {
        const response = await chatApi.toggleReaction(
          message.conversationId,
          message.id,
          emoji,
          actorScope,
        );
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        if (response.data) {
          setMessages((current) =>
            current.map((item) =>
              item.id === message.id ? response.data! : item,
            ),
          );
        }
      } catch (requestError) {
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        setError(
          errorMessage(requestError, "Không thể thả biểu cảm."),
        );
      }
    },
    [actorScope, conversationId, isCurrentActorContext, setError, setMessages],
  );

  const handleRecall = useCallback(
    async (message: Message) => {
      if (recallingMessageId) return;
      const ok = await confirm({
        title: "Thu hồi tin nhắn?",
        description: "Tin nhắn sẽ bị thu hồi với tất cả mọi người trong cuộc trò chuyện.",
        confirmText: "Thu hồi",
        danger: true,
      });
      if (!ok) return;

      setRecallingMessageId(message.id);
      setError(null);
      try {
        const response = await chatApi.recallMessage(
          message.conversationId,
          message.id,
          actorScope,
        );
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        if (response.data) {
          setMessages((current) =>
            current.map((item) =>
              item.id === response.data?.id ? response.data : item,
            ),
          );
        }
      } catch (requestError) {
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        setError(
          errorMessage(requestError, "Không thể thu hồi tin nhắn."),
        );
      } finally {
        if (isCurrentActorContext(actorScope, conversationId)) setRecallingMessageId(null);
      }
    },
    [actorScope, confirm, conversationId, isCurrentActorContext, recallingMessageId, setError, setMessages],
  );

  const openForward = useCallback(
    (message: Message) => {
      setForwarding(message);
      void chatApi
        .getConversations("", 0, 50, actorScope)
        .then((response) => {
          if (isCurrentActorContext(actorScope, conversationId))
            setForwardTargets(response.data?.content ?? []);
        })
        .catch((requestError) => {
          if (!isCurrentActorContext(actorScope, conversationId)) return;
          setError(
            errorMessage(requestError, "Không thể tải cuộc trò chuyện."),
          );
        });
    },
    [actorScope, conversationId, isCurrentActorContext, setError],
  );

  const handleForward = useCallback(
    async (targetConversation: Conversation) => {
      if (!forwarding || forwardSending) return;
      setForwardSending(true);
      try {
        const response = await chatApi.sendMessage(targetConversation.id, {
          clientMessageId: crypto.randomUUID(),
          forwardedFromMessageId: forwarding.id,
        }, actorScope);
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        if (targetConversation.id === conversationId && response.data) {
          setMessages((current) =>
            current.some((item) => item.id === response.data?.id)
              ? current
              : [...current, response.data!],
          );
        }
        setForwarding(null);
      } catch (requestError) {
        if (!isCurrentActorContext(actorScope, conversationId)) return;
        setError(
          errorMessage(requestError, "Không thể chuyển tiếp tin nhắn."),
        );
      } finally {
        if (isCurrentActorContext(actorScope, conversationId)) setForwardSending(false);
      }
    },
    [actorScope, conversationId, forwardSending, forwarding, isCurrentActorContext, setError, setMessages],
  );

  const clearDraft = useCallback(
    (id?: string) => {
      stopTyping(id);
      setInput("");
      setUploads([]);
      setReplyTo(null);
    },
    [stopTyping],
  );

  useLayoutEffect(() => {
    actorContextRef.current = { actorScope, conversationId };
    pendingClientMessageIdRef.current = null;
    stopTyping(conversationId);
    setInput("");
    setUploads([]);
    setReplyTo(null);
    setForwarding(null);
    setForwardTargets([]);
    setSending(false);
    setForwardSending(false);
    setUploading(false);
    setRecallingMessageId(null);
  }, [actorScope, conversationId, stopTyping]);

  return {
    input,
    uploads,
    replyTo,
    forwarding,
    forwardTargets,
    sending,
    forwardSending,
    uploading,
    fileInputRef,
    setReplyTo,
    setForwarding,
    stopTyping,
    clearDraft,
    handleInputChange,
    handleUpload,
    removeUpload,
    handleSend,
    handleReaction,
    handleRecall,
    openForward,
    handleForward,
    recallingMessageId,
  };
}
