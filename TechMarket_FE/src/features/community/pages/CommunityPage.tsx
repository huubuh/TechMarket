import { useEffect, useState } from 'react';
import { useAuth, useRouter } from '@/app/hooks';
import {
  CheckCircle2,
  Eye,
  Loader2,
  MessageCircle,
  Pin,
  PlusCircle,
  Search,
  X,
} from 'lucide-react';
import ImageUpload from '@/components/ui/ImageUpload';
import { communityApi } from '@/features/community/communityApi';

interface ChannelItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  categoryName: string;
  iconUrl: string;
  memberCount: number;
  isPinned: boolean;
}

interface ThreadItem {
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
  commentCount: number;
  createdAt: string;
}

const PREFIX_OPTIONS = ['[Tư vấn]', '[Review]', '[Hỏi ngu]', '[Tin tức]', '[Thanh lý]', '[Thắc mắc]'];

export default function VozCommunityPage() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState('');
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [selectedPrefix, setSelectedPrefix] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingChannels, setLoadingChannels] = useState(true);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submittingThread, setSubmittingThread] = useState(false);

  const [newPrefix, setNewPrefix] = useState('[Tư vấn]');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newImages, setNewImages] = useState<Array<{ url: string; publicId: string }>>([]);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadChannels();
  }, []);

  useEffect(() => {
    if (selectedChannelId) {
      loadThreads(selectedChannelId);
    }
  }, [selectedChannelId]);

  const loadChannels = async () => {
    setLoadingChannels(true);
    try {
      const res = await communityApi.getChannels<ChannelItem[]>();
      if (res.success && res.data) {
        setChannels(res.data);
        if (res.data.length > 0) {
          setSelectedChannelId(res.data[0].id);
        }
      }
    } catch {
      // Ignore channel load error
    } finally {
      setLoadingChannels(false);
    }
  };

  const loadThreads = async (channelId: string) => {
    setLoadingThreads(true);
    try {
      const res = await communityApi.getThreads<{ content: ThreadItem[] }>(channelId);
      if (res.success && res.data?.content) {
        setThreads(res.data.content);
      }
    } catch {
      // Ignore thread load error
    } finally {
      setLoadingThreads(false);
    }
  };

  const handleOpenCreateModal = () => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để lập thớt mới!');
      return;
    }
    setShowCreateModal(true);
  };

  const handleCreateThread = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để lập thớt mới trên diễn đàn.');
      return;
    }

    if (!selectedChannelId) {
      alert('Vui lòng chọn Box chuyên mục.');
      return;
    }

    setSubmittingThread(true);
    setActionSuccess(null);

    try {
      const res = await communityApi.createThread<ThreadItem>({
        channelId: selectedChannelId,
        prefix: newPrefix,
        title: newTitle,
        content: newContent,
        imageUrl: newImages.length > 0 ? newImages[0].url : null,
      });

      if (res.success && res.data) {
        setActionSuccess('Đã lập thớt mới thành công!');
        setShowCreateModal(false);
        setNewTitle('');
        setNewContent('');
        setNewImages([]);
        loadThreads(selectedChannelId);
      }
    } catch {
      alert('Lập thớt thất bại.');
    } finally {
      setSubmittingThread(false);
    }
  };

  const selectedChannel = channels.find((channel) => channel.id === selectedChannelId);
  const filteredThreads = threads
    .filter((thread) => selectedPrefix === 'ALL' || thread.prefix === selectedPrefix)
    .filter((thread) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return thread.title.toLowerCase().includes(query) || thread.content.toLowerCase().includes(query);
    });

  return (
    <div className="min-h-screen bg-[#f8f9fc] px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      <div className="mx-auto max-w-5xl space-y-5">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight">Cộng đồng công nghệ</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Hỏi đáp, chia sẻ kinh nghiệm và trao đổi về linh kiện máy tính.
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenCreateModal}
            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Tạo bài viết
          </button>
        </header>

        {actionSuccess && (
          <div
            role="status"
            className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{actionSuccess}</span>
          </div>
        )}

        <section aria-labelledby="community-channels" className="rounded-2xl border border-slate-200 bg-white p-4">
          <h2 id="community-channels" className="mb-3 text-sm font-semibold text-slate-800">
            Chuyên mục
          </h2>
          {loadingChannels ? (
            <div className="flex items-center gap-2 py-1 text-sm text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-600" aria-hidden="true" />
              Đang tải chuyên mục...
            </div>
          ) : channels.length === 0 ? (
            <p className="text-sm text-slate-500">Chưa có chuyên mục nào.</p>
          ) : (
            <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Chọn chuyên mục">
              {channels.map((channel) => {
                const isActive = selectedChannelId === channel.id;
                return (
                  <button
                    key={channel.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedChannelId(channel.id)}
                    className={`shrink-0 rounded-full border px-3.5 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                      isActive
                        ? 'border-cyan-600 bg-cyan-50 text-cyan-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:border-cyan-200 hover:text-cyan-700'
                    }`}
                  >
                    {channel.name}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-labelledby="thread-list-title">
          <div className="space-y-4 border-b border-slate-200 p-4 sm:p-5">
            <div>
              <h2 id="thread-list-title" className="text-base font-semibold text-slate-900">
                {selectedChannel?.name || 'Bài viết cộng đồng'}
              </h2>
              {selectedChannel?.description && (
                <p className="mt-1 text-sm leading-5 text-slate-500">{selectedChannel.description}</p>
              )}
            </div>

            <div className="relative">
              <label htmlFor="community-search" className="sr-only">
                Tìm kiếm bài viết
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="community-search"
                type="search"
                placeholder="Tìm theo tiêu đề hoặc nội dung..."
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
              />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Lọc bài viết theo nhãn">
              <button
                type="button"
                aria-pressed={selectedPrefix === 'ALL'}
                onClick={() => setSelectedPrefix('ALL')}
                className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                  selectedPrefix === 'ALL'
                    ? 'bg-cyan-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-cyan-50 hover:text-cyan-700'
                }`}
              >
                Tất cả
              </button>
              {PREFIX_OPTIONS.map((prefix) => (
                <button
                  key={prefix}
                  type="button"
                  aria-pressed={selectedPrefix === prefix}
                  onClick={() => setSelectedPrefix(prefix)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 ${
                    selectedPrefix === prefix
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-cyan-50 hover:text-cyan-700'
                  }`}
                >
                  {prefix}
                </button>
              ))}
            </div>
          </div>

          {loadingThreads ? (
            <div className="flex items-center justify-center gap-2 px-4 py-14 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
              Đang tải bài viết...
            </div>
          ) : filteredThreads.length === 0 ? (
            <div className="px-4 py-14 text-center">
              <p className="text-sm font-medium text-slate-700">Chưa có bài viết phù hợp.</p>
              <p className="mt-1 text-sm text-slate-500">Bạn có thể đổi bộ lọc hoặc tạo bài viết mới.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredThreads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => router.push(`/community/thread/${thread.id}`)}
                  className="group flex w-full flex-col gap-3 px-4 py-4 text-left transition hover:bg-slate-50 focus-visible:bg-cyan-50 focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between sm:px-5"
                >
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      {thread.isPinned && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700">
                          <Pin className="h-3.5 w-3.5" aria-hidden="true" />
                          Đã ghim
                        </span>
                      )}
                      <span className="rounded-md bg-cyan-50 px-2 py-0.5 text-xs font-medium text-cyan-700">
                        {thread.prefix || '[Tư vấn]'}
                      </span>
                      <span className="min-w-0 text-sm font-semibold text-slate-900 group-hover:text-cyan-700">
                        {thread.title}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="flex h-5 w-5 items-center justify-center overflow-hidden rounded-full bg-cyan-100 text-[10px] font-semibold text-cyan-700">
                        {thread.authorAvatarUrl ? (
                          <img src={thread.authorAvatarUrl} alt="" className="h-full w-full object-cover" />
                        ) : (
                          <span aria-hidden="true">
                            {thread.authorFullName ? thread.authorFullName.charAt(0).toUpperCase() : 'U'}
                          </span>
                        )}
                      </span>
                      <span className="font-medium text-slate-700">{thread.authorFullName}</span>
                      <span aria-hidden="true">•</span>
                      <time dateTime={thread.createdAt}>
                        {new Date(thread.createdAt).toLocaleDateString('vi-VN')}
                      </time>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-4 text-xs text-slate-500 sm:justify-end">
                    <span className="inline-flex items-center gap-1.5">
                      <MessageCircle className="h-4 w-4" aria-hidden="true" />
                      {thread.commentCount || 0} trả lời
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Eye className="h-4 w-4" aria-hidden="true" />
                      {thread.viewCount || 0} lượt xem
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm leading-6 text-slate-500">
          <span className="font-semibold text-slate-700">Lưu ý:</span> Chọn đúng chuyên mục và nhãn, đặt tiêu đề rõ ràng,
          đồng thời mô tả đầy đủ tình trạng hoặc câu hỏi cần hỗ trợ.
        </aside>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-thread-title"
            className="relative max-h-[calc(100vh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl sm:p-6"
          >
            <div className="mb-5 pr-10">
              <h2 id="create-thread-title" className="text-lg font-semibold">
                Tạo bài viết mới
              </h2>
              <p className="mt-1 text-sm text-slate-500">Chia sẻ câu hỏi hoặc kinh nghiệm với cộng đồng.</p>
            </div>

            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              aria-label="Đóng hộp thoại"
              className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <form onSubmit={handleCreateThread} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="thread-channel" className="text-sm font-medium text-slate-700">
                    Chuyên mục <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="thread-channel"
                    value={selectedChannelId}
                    onChange={(event) => setSelectedChannelId(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                  >
                    {channels.map((channel) => (
                      <option key={channel.id} value={channel.id}>
                        {channel.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="thread-prefix" className="text-sm font-medium text-slate-700">
                    Nhãn <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="thread-prefix"
                    value={newPrefix}
                    onChange={(event) => setNewPrefix(event.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                  >
                    {PREFIX_OPTIONS.map((prefix) => (
                      <option key={prefix} value={prefix}>
                        {prefix}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="thread-title" className="text-sm font-medium text-slate-700">
                  Tiêu đề <span aria-hidden="true">*</span>
                </label>
                <input
                  id="thread-title"
                  type="text"
                  required
                  placeholder="Ví dụ: Nguồn 500W có phù hợp với RTX 3060 Ti?"
                  value={newTitle}
                  onChange={(event) => setNewTitle(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="thread-content" className="text-sm font-medium text-slate-700">
                  Nội dung <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="thread-content"
                  rows={6}
                  required
                  placeholder="Mô tả chi tiết câu hỏi, cấu hình hoặc tình trạng linh kiện..."
                  value={newContent}
                  onChange={(event) => setNewContent(event.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm leading-6 outline-none transition placeholder:text-slate-400 focus:border-cyan-600 focus:ring-2 focus:ring-cyan-100"
                />
              </div>

              <div className="space-y-1.5">
                <p className="text-sm font-medium text-slate-700">Ảnh đính kèm (không bắt buộc)</p>
                <ImageUpload images={newImages} onChange={setNewImages} maxFiles={1} />
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="rounded-xl px-4 py-2.5 text-sm font-medium text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submittingThread}
                  className="inline-flex min-w-28 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-cyan-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50"
                >
                  {submittingThread && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submittingThread ? 'Đang đăng...' : 'Đăng bài'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
