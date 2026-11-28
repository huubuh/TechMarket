import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams, useRouter } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore } from '@/features/auth/authModalStore';
import { normalizeUserRole } from '@/features/auth/types';
import Link from '@/components/ui/Link';
import ImageUpload from '@/components/ui/ImageUpload';
import { Button, Input, Modal, Select, message } from '@/components/ui/antd';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  CornerDownRight,
  Eye,
  Loader2,
  MessageCircle,
  Pencil,
  Pin,
  Send,
  Share2,
  Sparkles,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react';
import { communityApi } from '@/features/community/services/communityApi';
import { communityQueryKeys } from '@/features/community/queryKeys';
import LinkedListingCard from '@/features/community/components/LinkedListingCard';
import ListingPickerField from '@/features/community/components/ListingPickerField';
import type {
  CommunityChannel,
  CommunityComment,
  CommunityPost,
  CreatePostPayload,
  LinkedListingSummary,
} from '@/features/community/types';

interface ReplyTarget {
  /** Bình luận gốc chứa luồng trả lời (dùng để hiển thị khung nhập inline đúng chỗ) */
  rootCommentId: string;
  /** ID bình luận cụ thể đang bấm "Trả lời" gửi lên backend */
  targetCommentId: string;
  targetAuthorName: string;
}

export default function CommunityThreadPage() {
  const { id: postId = '' } = useParams<{ id: string }>();
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const currentUser = useAuthStore((state) => state.user);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const queryClient = useQueryClient();

  const postQuery = useQuery({
    queryKey: communityQueryKeys.thread(postId),
    enabled: Boolean(postId),
    queryFn: async () => {
      const response = await communityApi.getThread<CommunityPost>(postId);
      return response.success ? response.data ?? null : null;
    },
  });
  const repliesQuery = useQuery({
    queryKey: communityQueryKeys.replies(postId),
    enabled: Boolean(postId),
    queryFn: async () => {
      const response = await communityApi.getReplies<CommunityComment[]>(postId);
      return response.success ? response.data ?? [] : [];
    },
  });

  const post = postQuery.data ?? null;
  const allComments = repliesQuery.data ?? [];

  const { rootComments, childMap } = useMemo(() => {
    const roots: CommunityComment[] = [];
    const map = new Map<string, CommunityComment[]>();
    const existingIds = new Set(allComments.map((c) => c.id));

    for (const comment of allComments) {
      if (comment.parentCommentId && existingIds.has(comment.parentCommentId)) {
        const list = map.get(comment.parentCommentId) ?? [];
        list.push(comment);
        map.set(comment.parentCommentId, list);
      } else {
        roots.push(comment);
      }
    }
    return { rootComments: roots, childMap: map };
  }, [allComments]);

  const [commentText, setCommentText] = useState('');
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [inlineReplyText, setInlineReplyText] = useState('');

  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState('');

  const [showEditPostModal, setShowEditPostModal] = useState(false);
  const [editChannelId, setEditChannelId] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editImages, setEditImages] = useState<Array<{ url: string; publicId: string }>>([]);
  const [editLinkedListing, setEditLinkedListing] = useState<LinkedListingSummary | null>(null);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const channelsQuery = useQuery({
    queryKey: communityQueryKeys.channels(),
    enabled: showEditPostModal,
    queryFn: async () => {
      const response = await communityApi.getChannels<CommunityChannel[]>();
      return response.success ? response.data ?? [] : [];
    },
  });

  const isAdmin = normalizeUserRole(currentUser?.role) === 'ADMIN';
  const isPostAuthor = Boolean(post && currentUser && currentUser.id === post.authorId);
  const canDeletePost = isPostAuthor || Boolean(post && currentUser && isAdmin);

  const showToast = (text: string) => {
    setToastMessage(text);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const toggleLikeMutation = useMutation({
    mutationFn: () => communityApi.toggleLike<CommunityPost>(postId),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: communityQueryKeys.thread(postId) });
      const previous = queryClient.getQueryData<CommunityPost>(communityQueryKeys.thread(postId));
      queryClient.setQueryData<CommunityPost>(communityQueryKeys.thread(postId), (current) =>
        current
          ? {
              ...current,
              isLikedByCurrentUser: !current.isLikedByCurrentUser,
              likeCount: Math.max(0, (current.likeCount || 0) + (current.isLikedByCurrentUser ? -1 : 1)),
            }
          : current,
      );
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(communityQueryKeys.thread(postId), context.previous);
      }
      message.error('Không thể cập nhật lượt hữu ích.');
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: communityQueryKeys.thread(postId) });
      void queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot });
    },
  });

  const createCommentMutation = useMutation({
    mutationFn: ({ content, parentCommentId }: { content: string; parentCommentId?: string | null }) =>
      communityApi.createReply<CommunityComment>(postId, content, parentCommentId),
    onSuccess: (response) => {
      if (response.success && response.data) {
        queryClient.setQueryData<CommunityComment[]>(communityQueryKeys.replies(postId), (current) => [
          ...(current ?? []),
          response.data!,
        ]);
        void queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot });
      }
    },
  });

  const updateCommentMutation = useMutation({
    mutationFn: ({ commentId, content }: { commentId: string; content: string }) =>
      communityApi.updateComment<CommunityComment>(commentId, content),
    onSuccess: (response) => {
      if (response.success && response.data) {
        const updated = response.data;
        queryClient.setQueryData<CommunityComment[]>(communityQueryKeys.replies(postId), (current) =>
          (current ?? []).map((item) => (item.id === updated.id ? updated : item)),
        );
        setEditingCommentId(null);
        setEditingContent('');
        showToast('Đã cập nhật bình luận!');
      }
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : 'Cập nhật bình luận thất bại.');
    },
  });

  const deleteCommentMutation = useMutation({
    mutationFn: (commentId: string) => communityApi.deleteComment(commentId),
    onSuccess: (_response, deletedId) => {
      queryClient.setQueryData<CommunityComment[]>(communityQueryKeys.replies(postId), (current) =>
        (current ?? []).filter((item) => item.id !== deletedId && item.parentCommentId !== deletedId),
      );
      void queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot });
      showToast('Đã xóa bình luận.');
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : 'Xóa bình luận thất bại.');
    },
  });

  const updatePostMutation = useMutation({
    mutationFn: (payload: CreatePostPayload) => communityApi.updatePost<CommunityPost>(postId, payload),
    onSuccess: async (response) => {
      if (response.success && response.data) {
        queryClient.setQueryData<CommunityPost>(communityQueryKeys.thread(postId), response.data);
        setShowEditPostModal(false);
        showToast('Đã cập nhật bài viết!');
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot }),
          queryClient.invalidateQueries({ queryKey: communityQueryKeys.channels() }),
        ]);
      }
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : 'Cập nhật bài viết thất bại.');
    },
  });

  const deletePostMutation = useMutation({
    mutationFn: () => communityApi.deletePost(postId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot }),
        queryClient.invalidateQueries({ queryKey: communityQueryKeys.channels() }),
      ]);
      message.success('Đã xóa bài viết.');
      router.push('/community');
    },
    onError: (error) => {
      message.error(error instanceof Error ? error.message : 'Xóa bài viết thất bại.');
    },
  });

  const handleToggleUseful = async () => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    try {
      await toggleLikeMutation.mutateAsync();
    } catch {
      // handled in onError
    }
  };

  const handleSendRootComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    if (!commentText.trim()) return;

    try {
      const res = await createCommentMutation.mutateAsync({ content: commentText.trim() });
      if (res.success && res.data) {
        setCommentText('');
        showToast('Đã gửi bình luận thành công!');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gửi bình luận thất bại.');
    }
  };

  const handleOpenInlineReply = (rootCommentId: string, target: CommunityComment) => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    setEditingCommentId(null);
    setReplyTarget({
      rootCommentId,
      targetCommentId: target.id,
      targetAuthorName: target.authorFullName,
    });
    setInlineReplyText('');
  };

  const handleSendInlineReply = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!replyTarget || !inlineReplyText.trim()) return;

    try {
      const res = await createCommentMutation.mutateAsync({
        content: inlineReplyText.trim(),
        parentCommentId: replyTarget.targetCommentId,
      });
      if (res.success && res.data) {
        setInlineReplyText('');
        setReplyTarget(null);
        showToast('Đã gửi phản hồi!');
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Gửi phản hồi thất bại.');
    }
  };

  const handleStartEditComment = (comment: CommunityComment) => {
    setReplyTarget(null);
    setEditingCommentId(comment.id);
    setEditingContent(comment.content);
  };

  const handleSaveEditComment = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingCommentId || !editingContent.trim()) return;
    await updateCommentMutation.mutateAsync({
      commentId: editingCommentId,
      content: editingContent.trim(),
    });
  };

  const handleConfirmDeleteComment = (comment: CommunityComment, hasReplies: boolean) => {
    Modal.confirm({
      title: 'Xóa bình luận này?',
      content: hasReplies
        ? 'Xóa bình luận gốc sẽ xóa luôn các phản hồi bên dưới.'
        : 'Bình luận sẽ bị xóa vĩnh viễn.',
      okText: 'Xóa bình luận',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: () => deleteCommentMutation.mutateAsync(comment.id),
    });
  };

  const handleShare = () => {
    void navigator.clipboard.writeText(window.location.href);
    showToast('Đã sao chép liên kết bài viết!');
  };

  const handleOpenEditPost = () => {
    if (!post) return;
    setEditChannelId(post.channelId);
    setEditTitle(post.title);
    setEditContent(post.content);
    setEditImages(post.imageUrl ? [{ url: post.imageUrl, publicId: '' }] : []);
    setEditLinkedListing(post.linkedListing ?? null);
    setShowEditPostModal(true);
  };

  const handleSaveEditPost = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editTitle.trim() || !editContent.trim()) {
      message.warning('Vui lòng nhập đầy đủ tiêu đề và nội dung.');
      return;
    }
    await updatePostMutation.mutateAsync({
      channelId: editChannelId || post?.channelId || '',
      title: editTitle.trim(),
      content: editContent.trim(),
      imageUrl: editImages.length > 0 ? editImages[0].url : null,
      linkedListingId: editLinkedListing?.id ?? null,
    });
  };

  const handleConfirmDeletePost = () => {
    Modal.confirm({
      title: 'Xóa bài viết này?',
      content: 'Bài viết và toàn bộ bình luận bên dưới sẽ bị xóa vĩnh viễn.',
      okText: 'Xóa bài viết',
      cancelText: 'Hủy',
      okButtonProps: { danger: true },
      onOk: () => deletePostMutation.mutateAsync(),
    });
  };

  const handleAskAi = () => {
    if (!post) return;
    window.dispatchEvent(
      new CustomEvent('techmarket:open-ai-assistant', {
        detail: { prompt: `Tư vấn giúp mình vấn đề này: ${post.title}` },
      }),
    );
  };

  const renderCommentItem = (comment: CommunityComment, rootCommentId: string, isReply: boolean) => {
    const isOwn = Boolean(currentUser && currentUser.id === comment.authorId);
    const canDeleteThis = isOwn || isAdmin;
    const isEditing = editingCommentId === comment.id;
    const childCount = isReply ? 0 : (childMap.get(comment.id)?.length ?? 0);

    return (
      <div key={comment.id} className="flex items-start gap-3">
        <Link
          href={`/users/${comment.authorId}`}
          className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 font-semibold text-slate-700 ${
            isReply ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-xs'
          }`}
        >
          {comment.authorAvatarUrl ? (
            <img src={comment.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <span aria-hidden="true">
              {comment.authorFullName ? comment.authorFullName.charAt(0).toUpperCase() : 'U'}
            </span>
          )}
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link
              href={`/users/${comment.authorId}`}
              className="text-sm font-semibold text-slate-900 hover:underline"
            >
              {comment.authorFullName}
            </Link>
            {post && comment.authorId === post.authorId && (
              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600">
                Tác giả
              </span>
            )}
            <span className="text-xs text-slate-400" aria-hidden="true">•</span>
            <time dateTime={comment.createdAt} className="text-xs text-slate-500">
              {new Date(comment.createdAt).toLocaleString('vi-VN')}
            </time>
            {comment.edited && (
              <span className="text-xs italic text-slate-400">(đã chỉnh sửa)</span>
            )}
          </div>

          {isEditing ? (
            <form onSubmit={handleSaveEditComment} className="mt-2 space-y-2">
              <textarea
                rows={3}
                required
                maxLength={2000}
                value={editingContent}
                onChange={(event) => setEditingContent(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none focus:border-slate-900"
              />
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  disabled={updateCommentMutation.isPending || !editingContent.trim()}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {updateCommentMutation.isPending ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  Lưu
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingCommentId(null);
                    setEditingContent('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <>
              <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-700">
                {isReply && comment.replyToAuthorName && (
                  <span className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
                    @{comment.replyToAuthorName}
                  </span>
                )}
                {comment.content}
              </p>

              <div className="mt-2 flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleOpenInlineReply(rootCommentId, comment)}
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <CornerDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                  Trả lời
                </button>
                {isOwn && (
                  <button
                    type="button"
                    onClick={() => handleStartEditComment(comment)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <Pencil className="h-3 w-3" aria-hidden="true" />
                    Sửa
                  </button>
                )}
                {canDeleteThis && (
                  <button
                    type="button"
                    onClick={() => handleConfirmDeleteComment(comment, childCount > 0)}
                    disabled={deleteCommentMutation.isPending}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden="true" />
                    Xóa
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    );
  };

  if (postQuery.isPending) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-tm-page p-4">
        <div className="flex items-center gap-2 text-sm text-slate-500" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-slate-700" aria-hidden="true" />
          Đang tải bài viết...
        </div>
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-tm-page px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <p className="text-sm font-semibold text-slate-800">Bài viết không tồn tại hoặc đã bị xóa.</p>
          <Link
            href="/community"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại cộng đồng
          </Link>
        </div>
      </div>
    );
  }

  const isLiked = Boolean(post.isLikedByCurrentUser);

  return (
    <div className="min-h-screen bg-tm-page px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-50 flex max-w-[calc(100vw-2rem)] items-center gap-2 rounded-xl border border-status-success-border bg-white px-4 py-3 text-sm text-status-success shadow-md sm:right-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{toastMessage}</span>
        </div>
      )}

      <div className="mx-auto max-w-4xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Link
            href="/community"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay lại Cộng đồng
          </Link>
          <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
            {post.channelName}
          </span>
        </div>

        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <header className="space-y-3 border-b border-slate-100 p-4 sm:p-6">
            {post.isPinned && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                  <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã ghim
                </span>
              </div>
            )}

            <h1 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">{post.title}</h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <time dateTime={post.createdAt}>{new Date(post.createdAt).toLocaleString('vi-VN')}</time>
              {post.edited && <span className="italic text-slate-400">(đã chỉnh sửa)</span>}
              <span className="inline-flex items-center gap-1.5">
                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                {post.viewCount || 0} lượt xem
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {allComments.length} bình luận
              </span>
            </div>
          </header>

          <div className="p-4 sm:p-6">
            <div className="mb-5 flex items-center gap-3">
              <Link
                href={`/users/${post.authorId}`}
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-sm font-semibold text-slate-700"
              >
                {post.authorAvatarUrl ? (
                  <img src={post.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  <span aria-hidden="true">
                    {post.authorFullName ? post.authorFullName.charAt(0).toUpperCase() : 'U'}
                  </span>
                )}
              </Link>
              <div>
                <Link
                  href={`/users/${post.authorId}`}
                  className="text-sm font-semibold text-slate-900 hover:underline"
                >
                  {post.authorFullName}
                </Link>
                <p className="text-xs text-slate-500">Tác giả bài viết</p>
              </div>
            </div>

            <p className="whitespace-pre-line text-sm leading-7 text-slate-700">{post.content}</p>

            {post.imageUrl && (
              <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                <img
                  src={post.imageUrl}
                  alt={`Ảnh đính kèm của bài viết ${post.title}`}
                  className="max-h-[520px] w-full object-contain"
                />
              </div>
            )}

            {post.linkedListing && <LinkedListingCard listing={post.linkedListing} />}
          </div>

          <footer className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleUseful}
                aria-pressed={isLiked}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition ${
                  isLiked
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                Hữu ích ({post.likeCount || 0})
              </button>

              <button
                type="button"
                onClick={handleAskAi}
                className="inline-flex items-center gap-1.5 rounded-xl border border-ai-border bg-ai-button px-3.5 py-2 text-sm font-semibold text-ai-accent transition hover:bg-ai-button-hover"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Hỏi AI về chủ đề này
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:justify-end">
              <button
                type="button"
                onClick={handleShare}
                className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100"
              >
                <Share2 className="h-4 w-4" aria-hidden="true" />
                Chia sẻ
              </button>
              {isPostAuthor && (
                <button
                  type="button"
                  onClick={handleOpenEditPost}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                >
                  <Pencil className="h-4 w-4" aria-hidden="true" />
                  Sửa bài
                </button>
              )}
              {canDeletePost && (
                <button
                  type="button"
                  onClick={handleConfirmDeletePost}
                  disabled={deletePostMutation.isPending}
                  className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  Xóa bài
                </button>
              )}
            </div>
          </footer>
        </article>

        {/* Comments */}
        <section
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          aria-labelledby="thread-replies-title"
        >
          <header className="flex items-center justify-between border-b border-slate-100 px-4 py-4 sm:px-6">
            <h2 id="thread-replies-title" className="text-base font-bold text-slate-900">
              Bình luận & Góp ý
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
              {allComments.length}
            </span>
          </header>

          {repliesQuery.isPending ? (
            <div className="flex items-center justify-center gap-2 px-4 py-10 text-sm text-slate-500" role="status">
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" aria-hidden="true" />
              Đang tải bình luận...
            </div>
          ) : rootComments.length === 0 ? (
            <div className="px-4 py-10 text-center sm:px-6">
              <p className="text-sm font-medium text-slate-700">Chưa có bình luận nào.</p>
              <p className="mt-1 text-sm text-slate-500">Hãy chia sẻ góc nhìn hoặc gợi ý cấu hình của bạn bên dưới.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {rootComments.map((root) => {
                const children = childMap.get(root.id) ?? [];
                const isReplyingHere = replyTarget?.rootCommentId === root.id;

                return (
                  <article key={root.id} className="space-y-4 px-4 py-5 sm:px-6">
                    {renderCommentItem(root, root.id, false)}

                    {(children.length > 0 || isReplyingHere) && (
                      <div className="ml-6 space-y-4 border-l-2 border-slate-200 pl-4 sm:ml-11">
                        {children.map((child) => renderCommentItem(child, root.id, true))}

                        {isReplyingHere && replyTarget && (
                          <form
                            onSubmit={handleSendInlineReply}
                            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                              <span>
                                Đang trả lời{' '}
                                <span className="font-semibold text-slate-900">@{replyTarget.targetAuthorName}</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTarget(null);
                                  setInlineReplyText('');
                                }}
                                aria-label="Hủy trả lời"
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                              >
                                <X className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <textarea
                              rows={2}
                              required
                              autoFocus
                              maxLength={2000}
                              placeholder={`Viết phản hồi cho ${replyTarget.targetAuthorName}...`}
                              value={inlineReplyText}
                              onChange={(event) => setInlineReplyText(event.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-900 outline-none focus:border-slate-900"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setReplyTarget(null);
                                  setInlineReplyText('');
                                }}
                                className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                              >
                                Hủy
                              </button>
                              <button
                                type="submit"
                                disabled={createCommentMutation.isPending || !inlineReplyText.trim()}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                              >
                                {createCommentMutation.isPending ? (
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                                Gửi trả lời
                              </button>
                            </div>
                          </form>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Root Comment Form */}
          <div className="border-t border-slate-200 bg-slate-50/50 p-4 sm:p-6">
            <h3 className="text-sm font-semibold text-slate-900">Viết bình luận</h3>
            {isAuthenticated ? (
              <form onSubmit={handleSendRootComment} className="mt-3 space-y-3">
                <p className="text-xs text-slate-500">Bình luận hiển thị bằng tài khoản cá nhân của bạn.</p>
                <label htmlFor="thread-reply" className="sr-only">
                  Nội dung bình luận
                </label>
                <textarea
                  id="thread-reply"
                  rows={4}
                  required
                  maxLength={2000}
                  placeholder="Nhập góp ý, đánh giá hoặc câu trả lời của bạn..."
                  value={commentText}
                  onChange={(event) => setCommentText(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={createCommentMutation.isPending || !commentText.trim()}
                    className="inline-flex min-w-32 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:pointer-events-none disabled:opacity-50"
                  >
                    {createCommentMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    {createCommentMutation.isPending ? 'Đang gửi...' : 'Gửi bình luận'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-3 flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600 sm:flex-row sm:items-center">
                <p>Bạn cần đăng nhập để tham gia bình luận cùng cộng đồng.</p>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                >
                  Đăng nhập
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {showEditPostModal && (
        <Modal
          open
          onCancel={() => setShowEditPostModal(false)}
          title={
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Chỉnh sửa bài viết</h2>
              <p className="text-sm font-normal text-slate-500">Cập nhật nội dung, chuyên mục hoặc sản phẩm đính kèm.</p>
            </div>
          }
          footer={null}
          width={580}
          centered
          styles={{ body: { maxHeight: '78vh', overflowY: 'auto' } }}
        >
          <form onSubmit={handleSaveEditPost} className="space-y-4 pt-2">
            {(channelsQuery.data?.length ?? 0) > 0 && (
              <div className="space-y-1.5">
                <label htmlFor="edit-post-channel" className="text-sm font-medium text-slate-700">
                  Chuyên mục <span className="text-red-500">*</span>
                </label>
                <Select
                  id="edit-post-channel"
                  className="w-full"
                  value={editChannelId}
                  onChange={(channelId: string) => setEditChannelId(channelId)}
                  options={(channelsQuery.data ?? []).map((channel) => ({
                    value: channel.id,
                    label: channel.name,
                  }))}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="edit-post-title" className="text-sm font-medium text-slate-700">
                Tiêu đề <span className="text-red-500">*</span>
              </label>
              <Input
                id="edit-post-title"
                required
                maxLength={200}
                value={editTitle}
                onChange={(event) => setEditTitle(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="edit-post-content" className="text-sm font-medium text-slate-700">
                Nội dung <span className="text-red-500">*</span>
              </label>
              <Input.TextArea
                id="edit-post-content"
                rows={6}
                required
                maxLength={5000}
                value={editContent}
                onChange={(event) => setEditContent(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                Sản phẩm đính kèm <span className="font-normal text-slate-400">(không bắt buộc)</span>
              </p>
              <ListingPickerField value={editLinkedListing} onChange={setEditLinkedListing} />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                Ảnh minh họa <span className="font-normal text-slate-400">(không bắt buộc)</span>
              </p>
              <ImageUpload images={editImages} onChange={setEditImages} maxFiles={1} />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button htmlType="button" onClick={() => setShowEditPostModal(false)}>
                Hủy
              </Button>
              <Button type="primary" htmlType="submit" loading={updatePostMutation.isPending}>
                {updatePostMutation.isPending ? 'Đang lưu...' : 'Lưu thay đổi'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
