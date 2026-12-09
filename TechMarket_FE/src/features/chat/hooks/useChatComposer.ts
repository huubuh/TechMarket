import {
  type Dispatch,
  type FormEvent,
  type SetStateAction,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { chatApi } from "../chatApi";
import type { ChatAttachmentUpload, Conversation, Message } from "../types";

const MAX_CHAT_ATTACHMENT_SIZE = 50 * 1024 * 1024;

interface UseChatComposerOptions {
  conversationId?: string;
  sendTyping: (conversationId: string, typing: boolean) => void;
  setMessages: Dispatch<SetStateAction<Message[]>>;
  setError: Dispatch<SetStateAction<string | null>>;
}

export function useChatComposer({
  conversationId,
  sendTyping,
  setMessages,
  setError,
}: UseChatComposerOptions) {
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
        const response = await chatApi.uploadAttachment(file);
        if (response.data)
          setUploads((current) => [...current, response.data!].slice(0, 5));
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Không thể tải tệp lên.",
        );
      } finally {
        setUploading(false);
      }
    },
    [setError],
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
      try {
        const response = await chatApi.sendMessage(conversationId, {
          clientMessageId: crypto.randomUUID(),
          content: content || undefined,
          attachmentTokens: uploads.map((item) => item.token),
          replyToMessageId: replyTo?.id,
        });
        if (response.data) {
          setMessages((current) =>
            current.some((item) => item.id === response.data?.id)
              ? current
              : [...current, response.data!],
          );
        }
        setUploads([]);
        setReplyTo(null);
      } catch (requestError) {
        setInput(content);
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Không thể gửi tin nhắn.",
        );
      } finally {
        setSending(false);
      }
    },
    [
      conversationId,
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
        );
        if (response.data) {
          setMessages((current) =>
            current.map((item) =>
              item.id === message.id ? response.data! : item,
            ),
          );
        }
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Không thể thả biểu cảm.",
        );
      }
    },
    [setError, setMessages],
  );

  const handleRecall = useCallback(
    async (message: Message) => {
      if (recallingMessageId) return;
      if (!window.confirm("Bạn có chắc muốn thu hồi tin nhắn này không?")) {
        return;
      }

      setRecallingMessageId(message.id);
      setError(null);
      try {
        const response = await chatApi.recallMessage(
          message.conversationId,
          message.id,
        );
        if (response.data) {
          setMessages((current) =>
            current.map((item) =>
              item.id === response.data?.id ? response.data : item,
            ),
          );
        }
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Không thể thu hồi tin nhắn.",
        );
      } finally {
        setRecallingMessageId(null);
      }
    },
    [recallingMessageId, setError, setMessages],
  );

  const openForward = useCallback(
    (message: Message) => {
      setForwarding(message);
      void chatApi
        .getConversations("", 0, 50)
        .then((response) => setForwardTargets(response.data?.content ?? []))
        .catch((requestError) =>
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải cuộc trò chuyện.",
          ),
        );
    },
    [setError],
  );

  const handleForward = useCallback(
    async (targetConversation: Conversation) => {
      if (!forwarding || forwardSending) return;
      setForwardSending(true);
      try {
        const response = await chatApi.sendMessage(targetConversation.id, {
          clientMessageId: crypto.randomUUID(),
          forwardedFromMessageId: forwarding.id,
        });
        if (targetConversation.id === conversationId && response.data) {
          setMessages((current) =>
            current.some((item) => item.id === response.data?.id)
              ? current
              : [...current, response.data!],
          );
        }
        setForwarding(null);
      } catch (requestError) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Không thể chuyển tiếp tin nhắn.",
        );
      } finally {
        setForwardSending(false);
      }
    },
    [conversationId, forwardSending, forwarding, setError, setMessages],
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
