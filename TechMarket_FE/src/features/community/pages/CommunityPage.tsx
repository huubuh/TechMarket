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
import { Modal, message } from '@/components/ui/antd';
import {
  CheckCircle2,
  Clock,
  Cpu,
  Eye,
  Flame,
  Image as ImageIcon,
  Laptop,
  LayoutGrid,
  Loader2,
  MessageCircle,
  Package,
  Pin,
  PlusCircle,
  Scale,
  ShieldCheck,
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
        {/* Tiêu đề gọn + 1 nút Tạo bài viết nổi bật */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Cộng đồng TechMarket
            </h1>
            <p className="max-w-2xl text-sm text-slate-500">
              Hỏi đáp cấu hình PC, đánh giá linh kiện, kiểm tra tương thích và trao đổi kinh nghiệm mua bán.
            </p>
          </div>
          <UiButton
            type="button"
            onClick={() => handleOpenCreateModal(selectedChannelId || undefined)}
            className="h-10 shrink-0 rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white shadow-xs transition hover:bg-slate-800"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Tạo bài viết
          </UiButton>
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

        {/* Dải nút lọc chuyên mục cố định gọn gàng (Kiểu A) */}
        <section aria-labelledby="community-channels-heading">
          <h2 id="community-channels-heading" className="sr-only">
            Chuyên mục thảo luận
          </h2>

          {channelsQuery.isPending ? (
            <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-slate-600" aria-hidden="true" />
              Đang tải danh sách chuyên mục...
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={selectedChannelId === ''}
                onClick={() => setSelectedChannelId('')}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                  selectedChannelId === ''
                    ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <LayoutGrid className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Tất cả</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    selectedChannelId === ''
                      ? 'bg-white/20 text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {totalPostCount}
                </span>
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
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition sm:text-sm ${
                      isActive
                        ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{channel.name}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {channel.postCount || 0}
                    </span>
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

      {/* Modal tạo bài viết: neo cố định từ phía trên (style top) để không bị giật khi tìm sản phẩm */}
      {showCreateModal && (
        <Modal
          open
          onCancel={() => setShowCreateModal(false)}
          title={
            <div className="pr-6">
              <h2 id="create-thread-title" className="text-lg font-bold text-slate-900">
                Tạo bài viết mới
              </h2>
              <p className="mt-0.5 text-xs font-normal text-slate-500">
                Chia sẻ câu hỏi, đánh giá phần cứng hoặc đính kèm sản phẩm trên sàn để mọi người cùng góp ý.
              </p>
            </div>
          }
          footer={null}
          width={660}
          style={{ top: 32 }}
          styles={{
            body: { maxHeight: 'calc(100vh - 150px)', overflowY: 'auto', paddingTop: 8 },
          }}
        >
          <form onSubmit={handleCreatePost} className="space-y-5">
            {/* Chọn chuyên mục bằng chip trực quan */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wide text-slate-500">
                Chọn chuyên mục <span className="text-red-500">*</span>
              </span>
              <div className="flex flex-wrap gap-2">
                {channels.map((channel) => {
                  const selected = (postChannelId || channels[0]?.id) === channel.id;
                  const Icon = getChannelIcon(channel.iconUrl, channel.categoryName);
                  return (
                    <button
                      key={channel.id}
                      type="button"
                      onClick={() => setPostChannelId(channel.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                        selected
                          ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{channel.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tiêu đề & Nội dung */}
            <div className="space-y-3.5">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="thread-title" className="text-sm font-semibold text-slate-800">
                    Tiêu đề <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">{newTitle.length}/200</span>
                </div>
                <input
                  id="thread-title"
                  type="text"
                  required
                  maxLength={200}
                  placeholder="VD: Ngân sách 18 triệu nên build i5-12400F + RTX 4060 hay Ryzen 5 5600?"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label htmlFor="thread-content" className="text-sm font-semibold text-slate-800">
                    Nội dung chi tiết <span className="text-red-500">*</span>
                  </label>
                  <span className="text-[11px] text-slate-400">{newContent.length}/5000</span>
                </div>
                <textarea
                  id="thread-content"
                  rows={5}
                  required
                  maxLength={5000}
                  placeholder="Mô tả rõ nhu cầu sử dụng, ngân sách, cấu hình hiện tại hoặc câu hỏi bạn cần cộng đồng hỗ trợ..."
                  value={newContent}
                  onChange={(event) => setNewContent(event.target.value)}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-6 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-900"
                />
              </div>
            </div>

            {/* Khu vực đính kèm tùy chọn gọn gàng */}
            <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
              <div className="space-y-2">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <Package className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Đính kèm sản phẩm đang bán trên sàn
                  <span className="font-normal text-slate-400">(không bắt buộc)</span>
                </p>
                <ListingPickerField value={linkedListing} onChange={setLinkedListing} />
              </div>

              <div className="space-y-2 border-t border-slate-200/70 pt-3.5">
                <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <ImageIcon className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                  Ảnh minh họa
                  <span className="font-normal text-slate-400">(tối đa 1 ảnh, không bắt buộc)</span>
                </p>
                <ImageUpload images={newImages} onChange={setNewImages} maxFiles={1} />
              </div>
            </div>

            {/* Footer thao tác */}
            <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-slate-400">
                Hiển thị dưới tên tài khoản cá nhân của bạn.
              </p>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingPost}
                  className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {submittingPost && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submittingPost ? 'Đang đăng...' : 'Đăng bài viết'}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
