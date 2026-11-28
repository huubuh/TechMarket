import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore } from '@/features/auth/authModalStore';
import { SearchInput } from '@/components/ui/search-input';
import { Button as UiButton } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import ImageUpload from '@/components/ui/ImageUpload';
import { Button, Input, Modal, Select, message } from '@/components/ui/antd';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Flame,
  Laptop,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Pin,
  PlusCircle,
  Scale,
  ShieldCheck,
  Sparkles,
  ThumbsUp,
  Wrench,
} from 'lucide-react';
import { communityApi } from '@/features/community/services/communityApi';
import { communityQueryKeys } from '@/features/community/queryKeys';
import LinkedListingCard from '@/features/community/components/LinkedListingCard';
import ListingPickerField from '@/features/community/components/ListingPickerField';
import {
  type CommunityChannel,
  type CommunityPost,
  type CommunitySort,
  type CreatePostPayload,
  type LinkedListingSummary,
} from '@/features/community/types';

const EMPTY_CHANNELS: CommunityChannel[] = [];
const EMPTY_POSTS: CommunityPost[] = [];

function getChannelIcon(iconKey?: string | null, categoryName?: string) {
  const key = (iconKey || categoryName || '').toLowerCase();
  if (key.includes('cpu') || key.includes('build')) return Cpu;
  if (key.includes('scale') || key.includes('review')) return Scale;
  if (key.includes('wrench') || key.includes('tech')) return Wrench;
  if (key.includes('laptop') || key.includes('gear')) return Laptop;
  if (key.includes('shield') || key.includes('tip')) return ShieldCheck;
  return MessageCircle;
}

function openAiAssistant(prompt?: string) {
  window.dispatchEvent(new CustomEvent('techmarket:open-ai-assistant', { detail: { prompt } }));
}

export default function CommunityPage() {
  const router = useRouter();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const queryClient = useQueryClient();

  // '' means "Tất cả chuyên mục"
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [sortBy, setSortBy] = useState<CommunitySort>('latest');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedKeyword, setDebouncedKeyword] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedKeyword(searchQuery.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const channelsQuery = useQuery({
    queryKey: communityQueryKeys.channels(),
    queryFn: async () => {
      const response = await communityApi.getChannels<CommunityChannel[]>();
      return response.success ? response.data ?? [] : [];
    },
  });
  const channels = channelsQuery.data ?? EMPTY_CHANNELS;

  const postsQuery = useQuery({
    queryKey: communityQueryKeys.posts({
      channelId: selectedChannelId || undefined,
      keyword: debouncedKeyword || undefined,
      sort: sortBy,
    }),
    queryFn: async () => {
      const response = await communityApi.getPosts<{ content: CommunityPost[] }>({
        channelId: selectedChannelId || undefined,
        keyword: debouncedKeyword || undefined,
        sort: sortBy,
        size: 40,
      });
      return response.success ? response.data?.content ?? [] : [];
    },
  });
  const posts = postsQuery.data ?? EMPTY_POSTS;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [postChannelId, setPostChannelId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newImages, setNewImages] = useState<Array<{ url: string; publicId: string }>>([]);
  const [linkedListing, setLinkedListing] = useState<LinkedListingSummary | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Nhận bản nháp cấu hình chia sẻ từ trợ lý AI Mortal
  useEffect(() => {
    if (searchParams.get('compose') !== 'ai-build' || channels.length === 0) return;
    try {
      const raw = sessionStorage.getItem('techmarket:community-ai-draft');
      if (raw) {
        const draft = JSON.parse(raw) as {
          channelCategory?: string;
          title?: string;
          content?: string;
          linkedListing?: LinkedListingSummary | null;
        };
        const targetChannel =
          channels.find((c) => c.categoryName === draft.channelCategory) ?? channels[0];
        if (targetChannel) setPostChannelId(targetChannel.id);
        if (draft.title) setNewTitle(draft.title);
        if (draft.content) setNewContent(draft.content);
        if (draft.linkedListing) setLinkedListing(draft.linkedListing);
        sessionStorage.removeItem('techmarket:community-ai-draft');
      }
    } catch {
      // Ignore malformed draft
    }

    const next = new URLSearchParams(searchParams);
    next.delete('compose');
    setSearchParams(next, { replace: true });

    if (!isAuthenticated) {
      openAuthModal('login');
      message.info('Vui lòng đăng nhập để chia sẻ cấu hình lên Cộng đồng.');
    } else {
      setShowCreateModal(true);
    }
  }, [channels, isAuthenticated, openAuthModal, searchParams, setSearchParams]);

  const createPostMutation = useMutation({
    mutationFn: (payload: CreatePostPayload) => communityApi.createThread<CommunityPost>(payload),
  });
  const submittingPost = createPostMutation.isPending;

  const handleOpenCreateModal = (defaultChannelId?: string) => {
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    const targetChannel = defaultChannelId || selectedChannelId || channels[0]?.id || '';
    setPostChannelId(targetChannel);
    setShowCreateModal(true);
  };

  const handleCreatePost = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      openAuthModal('login');
      return;
    }
    const targetChannelId = postChannelId || channels[0]?.id || '';
    if (!targetChannelId) {
      message.warning('Vui lòng chọn chuyên mục thảo luận.');
      return;
    }
    if (!newTitle.trim() || !newContent.trim()) {
      message.warning('Vui lòng nhập đầy đủ tiêu đề và nội dung.');
      return;
    }

    setActionSuccess(null);
    try {
      const res = await createPostMutation.mutateAsync({
        channelId: targetChannelId,
        title: newTitle.trim(),
        content: newContent.trim(),
        imageUrl: newImages.length > 0 ? newImages[0].url : null,
        linkedListingId: linkedListing?.id ?? null,
      });

      if (res.success && res.data) {
        setActionSuccess('Đã đăng bài viết mới thành công!');
        setShowCreateModal(false);
        setNewTitle('');
        setNewContent('');
        setNewImages([]);
        setLinkedListing(null);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: communityQueryKeys.threadsRoot }),
          queryClient.invalidateQueries({ queryKey: communityQueryKeys.channels() }),
        ]);
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : 'Đăng bài viết thất bại.');
    }
  };

  const totalPostCount = channels.reduce((sum, channel) => sum + (channel.postCount || 0), 0);
  const selectedChannel = channels.find((channel) => channel.id === selectedChannelId) ?? null;

  return (
    <div className="min-h-screen bg-tm-page px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      <div className="marketplace-container space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Cộng đồng TechMarket</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Chọn chuyên mục phù hợp để hỏi đáp build PC theo ngân sách, đánh giá linh kiện, kiểm tra tương thích hoặc
              đính kèm sản phẩm trên sàn để nhờ cộng đồng góp ý.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => openAiAssistant('Tư vấn giúp mình một cấu hình PC tối ưu theo ngân sách')}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-ai-border bg-ai-button px-4 text-sm font-semibold text-ai-accent transition hover:bg-ai-button-hover"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Hỏi AI Mortal
            </button>
            <UiButton type="button" onClick={() => handleOpenCreateModal()} className="h-10 rounded-xl px-4">
              <PlusCircle className="h-4 w-4" aria-hidden="true" />
              Tạo bài viết
            </UiButton>
          </div>
        </header>

        {actionSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-status-success-border bg-status-success-soft px-4 py-3 text-sm text-status-success"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* Channels Grid */}
        <section aria-labelledby="community-channels-heading" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 id="community-channels-heading" className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Chuyên mục thảo luận
            </h2>
            {selectedChannel && (
              <button
                type="button"
                onClick={() => setSelectedChannelId('')}
                className="text-xs font-medium text-slate-600 underline-offset-4 hover:text-slate-900 hover:underline"
              >
                Xem tất cả chuyên mục
              </button>
            )}
          </div>

          {channelsQuery.isPending ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" aria-hidden="true" />
              Đang tải danh sách chuyên mục...
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {/* All Posts Card */}
              <button
                type="button"
                aria-pressed={selectedChannelId === ''}
                onClick={() => setSelectedChannelId('')}
                className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                  selectedChannelId === ''
                    ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      selectedChannelId === '' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      selectedChannelId === '' ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {totalPostCount} bài viết
                  </span>
                </div>
                <div className="mt-3 space-y-1">
                  <p className="text-sm font-semibold">Tất cả bài viết</p>
                  <p
                    className={`line-clamp-2 text-xs leading-5 ${
                      selectedChannelId === '' ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    Tổng hợp các thảo luận mới nhất và nổi bật trên toàn cộng đồng TechMarket.
                  </p>
                </div>
              </button>

              {channels.map((channel) => {
                const isActive = selectedChannelId === channel.id;
                const Icon = getChannelIcon(channel.iconUrl, channel.categoryName);
                return (
                  <button
                    key={channel.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedChannelId(channel.id)}
                    className={`group flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                      isActive
                        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-400'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {channel.postCount || 0} bài viết
                      </span>
                    </div>
                    <div className="mt-3 space-y-1">
                      <p className="text-sm font-semibold">{channel.name}</p>
                      {channel.description && (
                        <p
                          className={`line-clamp-2 text-xs leading-5 ${
                            isActive ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          {channel.description}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Thread Feed */}
        <section
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
          aria-labelledby="thread-list-title"
        >
          <div className="space-y-4 border-b border-slate-200 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="thread-list-title" className="text-base font-bold text-slate-900">
                  {selectedChannel ? selectedChannel.name : 'Tất cả bài viết cộng đồng'}
                </h2>
                <p className="mt-0.5 text-xs leading-5 text-slate-500">
                  {selectedChannel?.description ||
                    'Khám phá chia sẻ thực tế từ cộng đồng người dùng và kỹ thuật viên phần cứng.'}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
                  <button
                    type="button"
                    onClick={() => setSortBy('latest')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                      sortBy === 'latest'
                        ? 'bg-white font-semibold text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Mới nhất
                  </button>
                  <button
                    type="button"
                    onClick={() => setSortBy('popular')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                      sortBy === 'popular'
                        ? 'bg-white font-semibold text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                    Nổi bật
                  </button>
                </div>

                {selectedChannel && (
                  <UiButton
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => handleOpenCreateModal(selectedChannel.id)}
                    className="rounded-xl"
                  >
                    <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Đăng vào mục này
                  </UiButton>
                )}
              </div>
            </div>

            <SearchInput
              id="community-search"
              aria-label="Tìm kiếm bài viết"
              placeholder="Tìm theo tiêu đề, tên linh kiện hoặc nội dung thảo luận..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>

          {postsQuery.isPending ? (
            <LoadingState label="Đang tải bài viết..." className="px-4 py-14" />
          ) : posts.length === 0 ? (
            <EmptyState className="px-4 py-14">
              <p className="text-sm font-semibold text-slate-800">
                {selectedChannel
                  ? `Chưa có bài viết nào trong "${selectedChannel.name}".`
                  : 'Chưa có bài viết phù hợp.'}
              </p>
              <p className="mt-1 text-sm text-slate-500">
                Hãy là người đầu tiên đặt câu hỏi hoặc chia sẻ kinh nghiệm cho cộng đồng!
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <UiButton type="button" onClick={() => handleOpenCreateModal()} className="rounded-xl">
                  <PlusCircle className="h-4 w-4" aria-hidden="true" />
                  Tạo bài viết đầu tiên
                </UiButton>
                <button
                  type="button"
                  onClick={() => openAiAssistant('Tư vấn giúp mình chọn linh kiện PC phù hợp ngân sách')}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-ai-border bg-ai-button px-4 text-sm font-semibold text-ai-accent transition hover:bg-ai-button-hover"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  Hỏi trợ lý AI ngay
                </button>
              </div>
            </EmptyState>
          ) : (
            <div className="divide-y divide-slate-100">
              {posts.map((post) => (
                <article
                  key={post.id}
                  onClick={() => router.push(`/community/thread/${post.id}`)}
                  className="group cursor-pointer px-4 py-4 transition hover:bg-slate-50/80 sm:px-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1 space-y-2">
                      {(post.isPinned || !selectedChannelId) && (
                        <div className="flex flex-wrap items-center gap-2">
                          {post.isPinned && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-700">
                              <Pin className="h-3 w-3" aria-hidden="true" />
                              Ghim
                            </span>
                          )}
                          {!selectedChannelId && (
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                              {post.channelName}
                            </span>
                          )}
                        </div>
                      )}

                      <h3 className="text-base font-semibold leading-snug text-slate-900 group-hover:underline">
                        {post.title}
                      </h3>

                      <p className="line-clamp-2 text-sm leading-6 text-slate-600">{post.content}</p>

                      {post.linkedListing && (
                        <div className="pt-0.5">
                          <LinkedListingCard listing={post.linkedListing} compact />
                        </div>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs text-slate-500">
                        <div className="flex items-center gap-2">
                          <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-slate-200 text-xs font-semibold text-slate-700">
                            {post.authorAvatarUrl ? (
                              <img src={post.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <span aria-hidden="true">
                                {post.authorFullName ? post.authorFullName.charAt(0).toUpperCase() : 'U'}
                              </span>
                            )}
                          </span>
                          <span className="font-medium text-slate-700">{post.authorFullName}</span>
                          <span aria-hidden="true">•</span>
                          <time dateTime={post.createdAt}>
                            {new Date(post.createdAt).toLocaleDateString('vi-VN')}
                          </time>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="inline-flex items-center gap-1">
                            <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                            {post.likeCount || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            {post.commentCount || 0}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            {post.viewCount || 0}
                          </span>
                        </div>
                      </div>
                    </div>

                    {post.imageUrl && (
                      <div className="h-24 w-full shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 sm:w-32">
                        <img src={post.imageUrl} alt="" className="h-full w-full object-cover" />
                      </div>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Create Post Modal */}
      {showCreateModal && (
        <Modal
          open
          onCancel={() => setShowCreateModal(false)}
          title={
            <div>
              <h2 id="create-thread-title" className="text-lg font-semibold text-slate-900">
                Tạo bài viết cộng đồng
              </h2>
              <p className="text-sm font-normal text-slate-500">
                Đặt câu hỏi tư vấn, đánh giá phần cứng hoặc đính kèm tin đăng trên sàn để nhờ góp ý.
              </p>
            </div>
          }
          footer={null}
          width={580}
          centered
          styles={{ body: { maxHeight: '78vh', overflowY: 'auto' } }}
        >
          <form onSubmit={handleCreatePost} className="space-y-4 pt-2">
            <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              Bài viết cộng đồng luôn hiển thị bằng tài khoản cá nhân của bạn.
            </p>

            <div className="space-y-1.5">
              <label htmlFor="thread-channel" className="text-sm font-medium text-slate-700">
                Chuyên mục <span className="text-red-500">*</span>
              </label>
              <Select
                className="w-full"
                id="thread-channel"
                value={postChannelId}
                onChange={(channelId: string) => setPostChannelId(channelId)}
                options={channels.map((channel) => ({
                  value: channel.id,
                  label: channel.name,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="thread-title" className="text-sm font-medium text-slate-700">
                Tiêu đề <span className="text-red-500">*</span>
              </label>
              <Input
                id="thread-title"
                required
                maxLength={200}
                placeholder="Ví dụ: Ngân sách 18 triệu nên build i5-12400F + RTX 4060 hay Ryzen 5 5600?"
                value={newTitle}
                onChange={(event) => setNewTitle(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="thread-content" className="text-sm font-medium text-slate-700">
                Nội dung chi tiết <span className="text-red-500">*</span>
              </label>
              <Input.TextArea
                id="thread-content"
                rows={5}
                required
                maxLength={5000}
                placeholder="Mô tả rõ nhu cầu sử dụng, ngân sách dự kiến, cấu hình hiện tại hoặc câu hỏi bạn cần cộng đồng hỗ trợ..."
                value={newContent}
                onChange={(event) => setNewContent(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                Đính kèm sản phẩm đang bán trên sàn <span className="font-normal text-slate-400">(không bắt buộc)</span>
              </p>
              <ListingPickerField value={linkedListing} onChange={setLinkedListing} />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-medium text-slate-700">
                Ảnh minh họa <span className="font-normal text-slate-400">(không bắt buộc)</span>
              </p>
              <ImageUpload images={newImages} onChange={setNewImages} maxFiles={1} />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button htmlType="button" onClick={() => setShowCreateModal(false)}>
                Hủy
              </Button>
              <Button type="primary" htmlType="submit" loading={submittingPost}>
                {submittingPost ? 'Đang đăng...' : 'Đăng bài viết'}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
