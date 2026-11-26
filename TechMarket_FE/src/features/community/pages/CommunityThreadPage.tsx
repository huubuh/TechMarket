import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { requireAuth, useAuthModalStore } from '@/features/auth/authModalStore';
import Link from '@/components/ui/Link';
import { message } from '@/components/ui/antd';
import {
  CheckCircle2,
  Eye,
  Loader2,
  MessageCircle,
  Pin,
  Quote,
  Send,
  Share2,
  ThumbsUp,
} from 'lucide-react';
import { communityApi } from '@/features/community/services/communityApi';
import { communityQueryKeys } from '@/features/community/queryKeys';

interface ThreadDetail {
  id: string;
  channelId: string;
  channelName: string;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string;
  prefix: string;
  title: string;
  content: string;
  imageUrl: string;
  viewCount: number;
  likeCount: number;
  isPinned: boolean;
  isLikedByCurrentUser?: boolean;
  createdAt: string;
}

interface ThreadReply {
  id: string;
  postId: string;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string;
  content: string;
  createdAt: string;
}

export default function VozThreadDetailPage() {
  const { id: threadId = '' } = useParams<{ id: string }>();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const queryClient = useQueryClient();

  const threadQuery = useQuery({
    queryKey: communityQueryKeys.thread(threadId),
    enabled: Boolean(threadId),
    queryFn: async () => {
      const response = await communityApi.getThread<ThreadDetail>(threadId);
      return response.success ? response.data ?? null : null;
    },
  });
  const repliesQuery = useQuery({
    queryKey: communityQueryKeys.replies(threadId),
    enabled: Boolean(threadId),
    queryFn: async () => {
      const response = await communityApi.getReplies<ThreadReply[]>(threadId);
      return response.success ? response.data ?? [] : [];
    },
  });
  const thread = threadQuery.data ?? null;
  const replies = repliesQuery.data ?? [];
  const loadingThread = threadQuery.isPending;
  const loadingReplies = repliesQuery.isPending;

  const [isUng, setIsUng] = useState(false);
  const [ungCount, setUngCount] = useState(0);
  const [gachCount, setGachCount] = useState(0);
  const [isGach, setIsGach] = useState(false);

  const [replyText, setReplyText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!thread) return;
    setUngCount(thread.likeCount || 0);
    setIsUng(Boolean(thread.isLikedByCurrentUser));
  }, [thread]);

  const toggleLikeMutation = useMutation({
    mutationFn: () => communityApi.toggleLike<ThreadDetail>(threadId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: communityQueryKeys.thread(threadId) });
      const previousThread = queryClient.getQueryData<ThreadDetail>(communityQueryKeys.thread(threadId));
      queryClient.setQueryData<ThreadDetail>(communityQueryKeys.thread(threadId), (current) =>
        current
          ? {
              ...current,
              isLikedByCurrentUser: !current.isLikedByCurrentUser,
              likeCount: Math.max(0, current.likeCount + (current.isLikedByCurrentUser ? -1 : 1)),
            }
          : current,
      );
      return { previousThread };
    },
    onError: (_error, _variables, context) => {
      if (context?.previousThread) {
        queryClient.setQueryData(communityQueryKeys.thread(threadId), context.previousThread);
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: communityQueryKeys.thread(threadId) }),
  });
  const createReplyMutation = useMutation({
    mutationFn: (content: string) => communityApi.createReply<ThreadReply>(threadId, content),
    onSuccess: (response) => {
      if (response.success && response.data) {
        queryClient.setQueryData<ThreadReply[]>(communityQueryKeys.replies(threadId), (current) => [
          ...(current ?? []),
          response.data!,
        ]);
      }
    },
  });
  const submittingReply = createReplyMutation.isPending;

  const handleToggleUng = async () => {
    if (!requireAuth()) return;

    try {
      await toggleLikeMutation.mutateAsync();
    } catch {
      // The mutation restores the previous query snapshot on failure.
    }
  };

  const handleToggleGach = () => {
    if (!requireAuth()) return;
    const nextGach = !isGach;
    setIsGach(nextGach);
    setGachCount((previous) => (nextGach ? previous + 1 : Math.max(0, previous - 1)));
  };

  const handleQuotePost = (authorName: string, contentSnippet: string) => {
    const quoteTemplate = `> **@${authorName} đã viết:**\n> "${contentSnippet.slice(0, 150)}..."\n\n`;
    setReplyText((previous) => quoteTemplate + previous);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleSendReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!requireAuth()) return;

    if (!replyText.trim()) return;

    try {
      const res = await createReplyMutation.mutateAsync(replyText);
      if (res.success && res.data) {
        setReplyText('');
        setToastMessage('Đã đăng trả lời thành công!');
        setTimeout(() => setToastMessage(null), 2500);
      }
    } catch {
      void message.error('Đăng trả lời thất bại.');
    }
  };

  const handleShareThread = () => {
    navigator.clipboard.writeText(window.location.href);
    setToastMessage('Đã sao chép liên kết thớt vào bộ nhớ tạm!');
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (loadingThread) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
          Đang tải bài viết...
        </div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm font-medium text-slate-700">Bài viết này không tồn tại hoặc đã bị xóa.</p>
          <Link
            href="/community"
            className="mt-4 inline-flex rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700"
          >
            Quay lại cộng đồng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border border-status-success-border bg-white px-4 py-3 text-sm text-status-success shadow-sm sm:right-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto max-w-4xl space-y-5">
        <p className="text-sm text-slate-500">{thread.channelName}</p>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <header className="space-y-3 border-b border-slate-100 p-4 sm:p-6">
            <div className="flex flex-wrap items-center gap-2">
              {thread.isPinned && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-status-warning">
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã ghim
                </span>
              )}
              <span className="rounded-md bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-700">
                {thread.prefix || '[Tư vấn]'}
              </span>
            </div>

            <h1 className="text-xl font-semibold leading-snug text-slate-900 sm:text-2xl">{thread.title}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <time dateTime={thread.createdAt}>{new Date(thread.createdAt).toLocaleString('vi-VN')}</time>
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {thread.viewCount || 0} lượt xem
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {replies.length} trả lời
              </span>
            </div>
          </header>

          <div className="p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-cyan-100 text-sm font-semibold text-cyan-700">
                {thread.authorAvatarUrl ? (
                  <img src={thread.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden="true">
                    {thread.authorFullName ? thread.authorFullName.charAt(0).toUpperCase() : 'U'}
                  </span>
                )}
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-900">{thread.authorFullName}</p>
                <p className="text-xs text-slate-500">Tác giả bài viết</p>
              </div>
            </div>

            <div className="mt-6 whitespace-pre-line text-sm leading-7 text-slate-700">{thread.content}</div>

            {thread.imageUrl && (
              <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={thread.imageUrl}
                  alt={`Ảnh đính kèm của bài viết ${thread.title}`}
                  className="max-h-[520px] w-full object-contain"
                />
              </div>
            )}
          </div>

          <footer className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleUng}
                aria-pressed={isUng}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                  isUng
                    ? 'border-cyan-200 bg-cyan-50 text-cyan-700'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                Ưng ({ungCount})
              </button>
              <button
                type="button"
                onClick={handleToggleGach}
                aria-pressed={isGach}
                className={`rounded-lg border px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-status-danger ${
                  isGach
                    ? 'border-status-danger-border bg-status-danger-soft text-status-danger-strong'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                Gạch ({gachCount})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:justify-end">
              <button
                type="button"
                onClick={() => handleQuotePost(thread.authorFullName, thread.content)}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
              >
                <Quote className="h-4 w-4" aria-hidden="true" />
                Trích dẫn
              </button>
              <button
                type="button"
                onClick={handleShareThread}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Chia sẻ
              </button>
            </div>
          </footer>
        </article>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="thread-replies-title">
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
            <h2 id="thread-replies-title" className="text-base font-semibold text-slate-900">
              Bình luận
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              {replies.length}
            </span>
          </header>

          {loadingReplies ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500" role="status">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-600" aria-hidden="true" />
              Đang tải bình luận...
            </div>
          ) : replies.length === 0 ? (
            <div className="px-4 py-10 text-center sm:px-6">
              <p className="text-sm font-medium text-slate-700">Chưa có bình luận nào.</p>
              <p className="mt-1 text-sm text-slate-500">Hãy là người đầu tiên tham gia thảo luận.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {replies.map((reply, index) => (
                <article key={reply.id} className="flex items-start gap-3 px-4 py-5 sm:px-6">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-xs font-semibold text-slate-600">
                    {reply.authorAvatarUrl ? (
                      <img src={reply.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <span aria-hidden="true">
                        {reply.authorFullName ? reply.authorFullName.charAt(0).toUpperCase() : 'U'}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="text-sm font-semibold text-slate-900">{reply.authorFullName}</h3>
                      <span className="text-xs text-slate-400">#{index + 2}</span>
                      <span className="text-xs text-slate-400" aria-hidden="true">
                        •
                      </span>
                      <time dateTime={reply.createdAt} className="text-xs text-slate-500">
                        {new Date(reply.createdAt).toLocaleString('vi-VN')}
                      </time>
                    </div>
                    <div className="mt-2 whitespace-pre-line text-sm leading-6 text-slate-700">{reply.content}</div>
                    <button
                      type="button"
                      onClick={() => handleQuotePost(reply.authorFullName, reply.content)}
                      className="mt-2 inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
                    >
                      <Quote className="h-3.5 w-3.5" aria-hidden="true" />
                      Trích dẫn
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">Viết bình luận</h3>
            {isAuthenticated ? (
              <form onSubmit={handleSendReply} className="mt-3 space-y-3">
                <p className="text-xs text-slate-500">Bình luận sẽ hiển thị bằng tên và ảnh tài khoản cá nhân của bạn.</p>
                <label htmlFor="thread-reply" className="sr-only">
                  Nội dung bình luận
                </label>
                <textarea
                  id="thread-reply"
                  rows={5}
                  required
                  placeholder="Nhập nội dung bình luận..."
                  value={replyText}
                  onChange={(event) => setReplyText(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={submittingReply}
                    className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {submittingReply ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    {submittingReply ? 'Đang gửi...' : 'Gửi bình luận'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
                <p>Bạn cần đăng nhập để tham gia thảo luận.</p>
                <button
                  type="button"
                  onClick={() => openAuthModal()}
                  className="mt-3 inline-flex rounded-lg bg-cyan-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-cyan-700"
                >
                  Đăng nhập
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
