'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Users,
  PlusCircle,
  Pin,
  Trash2,
  Loader2,
  ShieldAlert,
  Send,
  Sparkles,
  Hash,
  X,
  CheckCircle2,
  Flame,
  Award,
  ShieldCheck,
  Eye,
  MessageCircle,
  Search,
  Filter,
  ExternalLink,
  ChevronRight,
  Monitor,
  Cpu,
  ShoppingCart,
  Headphones,
  FileText,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import ImageUpload from '@/components/common/ImageUpload';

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

const VOZ_BOXES = [
  { id: 'f68', code: 'f68', name: 'Máy Tính Để Bàn & Phần Cứng', desc: 'Hỏi đáp bắt bệnh, tư vấn cấu hình PC, ép xung RAM/CPU', icon: Monitor, color: 'text-cyan-600 bg-cyan-50 border-cyan-200' },
  { id: 'f17', code: 'f17', name: 'Chuyện Trò Công Nghệ & Tin Tức', desc: 'Đánh giá linh kiện mới, tin tức phần cứng hot, thảo luận chung', icon: Cpu, color: 'text-purple-600 bg-purple-50 border-purple-200' },
  { id: 'f368', code: 'f368', name: 'Chợ VOZ - Mua Bán Linh Kiện PC', desc: 'Rao vặt thanh lý đồ cũ, trao đổi linh kiện giá tốt', icon: ShoppingCart, color: 'text-amber-600 bg-amber-50 border-amber-200' },
  { id: 'f31', code: 'f31', name: 'Gaming Gear & Bàn Phím Cơ', desc: 'Bàn phím cơ custom, chuột gaming, tai nghe, màn hình', icon: Headphones, color: 'text-emerald-600 bg-emerald-50 border-emerald-200' },
];

const PREFIX_OPTIONS = ['[Tư vấn]', '[Review]', '[Hỏi ngu]', '[Tin tức]', '[Thanh lý]', '[Thắc mắc]'];

export default function VozCommunityPage() {
  const { user, isAuthenticated } = useAuthStore();

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [threads, setThreads] = useState<ThreadItem[]>([]);

  const [activeBoxCode, setActiveBoxCode] = useState<string>('f68');
  const [selectedPrefix, setSelectedPrefix] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const [loadingChannels, setLoadingChannels] = useState(true);
  const [loadingThreads, setLoadingThreads] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [submittingThread, setSubmittingThread] = useState(false);

  // New Thread Form State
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
      const res = await fetchApi<ChannelItem[]>('/community/channels');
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
      const res = await fetchApi<{ content: ThreadItem[] }>(`/community/channels/${channelId}/posts?size=40`);
      if (res.success && res.data?.content) {
        setThreads(res.data.content);
      }
    } catch {
      // Ignore thread load error
    } finally {
      setLoadingThreads(false);
    }
  };

  const handleCreateThread = async (e: React.FormEvent) => {
    e.preventDefault();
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
      const res = await fetchApi<ThreadItem>('/community/posts', {
        method: 'POST',
        body: JSON.stringify({
          channelId: selectedChannelId,
          prefix: newPrefix,
          title: newTitle,
          content: newContent,
          imageUrl: newImages.length > 0 ? newImages[0].url : null,
        }),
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

  const selectedChannel = channels.find((c) => c.id === selectedChannelId);

  // Filter threads by Prefix and Search Query
  const filteredThreads = threads
    .filter((t) => {
      if (selectedPrefix === 'ALL') return true;
      return t.prefix === selectedPrefix;
    })
    .filter((t) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return t.title.toLowerCase().includes(q) || t.content.toLowerCase().includes(q);
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* VOZ Header Banner */}
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-cyan-700 via-blue-800 to-indigo-900 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2 z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-black uppercase tracking-wider text-cyan-200">
              <Sparkles className="w-4 h-4 text-cyan-300" />
              Diễn Đàn Công Nghệ VOZ Tech Hub
            </div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Nơi Lập Thớt & Thảo Luận Linh Kiện PC</h1>
            <p className="text-xs text-cyan-100 max-w-2xl font-medium">
              Chuyên mục hỏi đáp tư vấn build PC, bắt bệnh phần cứng, trao đổi linh kiện cũ và chia sẻ trải nghiệm công nghệ.
            </p>
          </div>

          <div className="flex items-center gap-3 z-10 shrink-0">
            <button
              onClick={() => {
                if (!isAuthenticated) {
                  alert('Vui lòng đăng nhập để lập thớt mới!');
                  return;
                }
                setShowCreateModal(true);
              }}
              className="px-5 py-3 bg-amber-500 hover:bg-amber-400 text-white font-extrabold text-xs rounded-2xl shadow-xl shadow-amber-500/30 transition flex items-center gap-2 transform active:scale-95"
            >
              <PlusCircle className="w-4 h-4" />
              <span>➕ LẬP THỚT MỚI</span>
            </button>
          </div>
        </div>

        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-bold shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* VOZ Box Category Grid Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {VOZ_BOXES.map((box) => {
            const Icon = box.icon;
            const isActive = activeBoxCode === box.code;
            return (
              <button
                key={box.id}
                onClick={() => setActiveBoxCode(box.code)}
                className={`p-4 rounded-3xl border text-left transition flex items-start gap-3.5 ${
                  isActive
                    ? 'bg-white border-cyan-600 shadow-md ring-2 ring-cyan-600/20'
                    : 'bg-white border-slate-200 hover:bg-slate-100/80 shadow-sm'
                }`}
              >
                <div className={`p-3 rounded-2xl border ${box.color} shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 uppercase">
                      {box.code}
                    </span>
                    <h3 className="font-extrabold text-xs text-slate-900 line-clamp-1">{box.name}</h3>
                  </div>
                  <p className="text-[11px] text-slate-500 line-clamp-2">{box.desc}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main Forum Directory Layout (Left: Box & Thread List, Right: VOZ Stats) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT: THREAD LIST TABLE */}
          <div className="lg:col-span-9 space-y-4">
            {/* Box Header & Prefix Filters */}
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-xl bg-cyan-600 text-white font-black text-xs">
                    {activeBoxCode}
                  </span>
                  <h2 className="text-base font-black text-slate-900">
                    {selectedChannel?.name || 'Máy Tính Để Bàn & Phần Cứng'}
                  </h2>
                </div>

                {/* Prefix Filters */}
                <div className="flex flex-wrap gap-1.5">
                  <button
                    onClick={() => setSelectedPrefix('ALL')}
                    className={`text-[11px] px-3 py-1 rounded-xl font-bold transition ${
                      selectedPrefix === 'ALL'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                    }`}
                  >
                    Tất cả thớt
                  </button>
                  {PREFIX_OPTIONS.map((pf) => (
                    <button
                      key={pf}
                      onClick={() => setSelectedPrefix(pf)}
                      className={`text-[11px] px-2.5 py-1 rounded-xl font-bold transition ${
                        selectedPrefix === pf
                          ? 'bg-cyan-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {pf}
                    </button>
                  ))}
                </div>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <input
                  type="text"
                  placeholder="Tìm kiếm tiêu đề thớt, nội dung thảo luận trong box..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600"
                />
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              </div>
            </div>

            {/* VOZ THREAD LIST TABLE */}
            {loadingThreads ? (
              <div className="p-16 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2 bg-white rounded-3xl border border-slate-200">
                <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải danh sách thớt...
              </div>
            ) : filteredThreads.length === 0 ? (
              <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 text-xs font-bold shadow-sm">
                Chưa có thớt nào trong chuyên mục này. Hãy là người đầu tiên mở thớt!
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm divide-y divide-slate-100">
                {/* Table Header */}
                <div className="hidden sm:grid grid-cols-12 gap-4 px-6 py-3 bg-slate-50 text-[11px] font-black text-slate-500 uppercase tracking-wider">
                  <div className="col-span-7">Chủ đề / Tiêu đề thớt</div>
                  <div className="col-span-2 text-center">Trả lời / Xem</div>
                  <div className="col-span-3 text-right">Bài cuối</div>
                </div>

                {/* Thread Items */}
                {filteredThreads.map((thread) => (
                  <div
                    key={thread.id}
                    className="p-4 sm:px-6 sm:py-4 hover:bg-slate-50/80 transition flex flex-col sm:grid sm:grid-cols-12 gap-3 items-start sm:items-center"
                  >
                    {/* Title & Author Info */}
                    <div className="sm:col-span-7 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        {thread.isPinned && (
                          <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold flex items-center gap-1">
                            <Pin className="w-3 h-3 text-amber-600" /> STICKY
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 font-black text-[10px]">
                          {thread.prefix || '[Tư vấn]'}
                        </span>
                        <Link
                          href={`/community/thread/${thread.id}`}
                          className="font-extrabold text-sm text-slate-900 hover:text-cyan-600 transition line-clamp-1"
                        >
                          {thread.title}
                        </Link>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-500">
                        <div className="w-4 h-4 rounded-full bg-cyan-600 text-white text-[9px] font-bold flex items-center justify-center overflow-hidden shrink-0">
                          {thread.authorAvatarUrl ? (
                            <img src={thread.authorAvatarUrl} alt={thread.authorFullName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{thread.authorFullName ? thread.authorFullName.charAt(0).toUpperCase() : 'U'}</span>
                          )}
                        </div>
                        <span className="font-bold text-slate-700">{thread.authorFullName}</span>
                        <span>•</span>
                        <span>{new Date(thread.createdAt).toLocaleDateString('vi-VN')}</span>
                      </div>
                    </div>

                    {/* Replies & Views Stats */}
                    <div className="sm:col-span-2 flex sm:flex-col items-center justify-center text-center text-xs gap-4 sm:gap-0 font-bold text-slate-700">
                      <span className="text-cyan-700 font-extrabold flex items-center gap-1 sm:block">
                        <MessageCircle className="w-3.5 h-3.5 sm:hidden" /> {thread.commentCount || 0} <span className="text-[10px] text-slate-400 font-normal">Trả lời</span>
                      </span>
                      <span className="text-slate-500 text-[11px] font-medium flex items-center gap-1 sm:block">
                        <Eye className="w-3.5 h-3.5 sm:hidden" /> {thread.viewCount || 0} <span className="text-[10px] text-slate-400 font-normal">Xem</span>
                      </span>
                    </div>

                    {/* Last Reply Info / Direct Link */}
                    <div className="sm:col-span-3 text-right space-y-1 w-full sm:w-auto flex sm:block justify-between items-center border-t sm:border-t-0 border-slate-100 pt-2 sm:pt-0">
                      <Link
                        href={`/community/thread/${thread.id}`}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-cyan-50 hover:text-cyan-600 text-xs font-bold text-slate-700 transition"
                      >
                        <span>Xem thớt</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: VOZ COMMUNITY STATS & GUIDELINES */}
          <div className="lg:col-span-3 space-y-5">
            {/* VOZ Forum Rules */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Nội Quy Box Diễn Đàn</span>
              </h3>
              <ul className="space-y-2.5 text-[11px] text-slate-600 font-medium">
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-extrabold">•</span> Đặt tiêu đề thớt rõ ràng, kèm Prefix phù hợp.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-extrabold">•</span> Không chửi đổng, cãi lộn mất văn hóa.
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-cyan-600 font-extrabold">•</span> Thanh lý đồ cũ ghi rõ Tình trạng & Giá mong muốn.
                </li>
              </ul>
            </div>

            {/* Hot Member Leaderboard */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Top Thớt Thủ Tích Cực</span>
              </h3>

              <div className="space-y-3">
                {[
                  { name: 'Ngọc Hiển (Admin)', role: 'VIP Mod', points: '1,890 bài' },
                  { name: 'Minh Tuấn (Hardware)', role: 'Senior Member', points: '1,120 bài' },
                  { name: 'Hoàng Long (Overclock)', role: 'Đã Tốn Tiền', points: '850 bài' },
                ].map((m, idx) => (
                  <div key={m.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-black text-[10px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-extrabold text-slate-900 text-xs">{m.name}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{m.role}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-full border border-cyan-200">
                      {m.points}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* LẬP THỚT MỚI MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative text-slate-900">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-cyan-700 font-black text-lg">
              <PlusCircle className="w-6 h-6 text-cyan-600" />
              <span>Lập Thớt Mới Diễn Đàn VOZ</span>
            </div>

            <form onSubmit={handleCreateThread} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chọn Box Chuyên Mục *</label>
                  <select
                    value={selectedChannelId}
                    onChange={(e) => setSelectedChannelId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-cyan-600"
                  >
                    {channels.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chọn Nhãn Prefix *</label>
                  <select
                    value={newPrefix}
                    onChange={(e) => setNewPrefix(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-cyan-600"
                  >
                    {PREFIX_OPTIONS.map((pf) => (
                      <option key={pf} value={pf}>
                        {pf}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tiêu đề thớt *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: [Tư vấn] Nguồn 500W gánh RTX 3060ti có ổn không các bác?..."
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs font-extrabold text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Nội dung thớt chi tiết *</label>
                <textarea
                  rows={5}
                  required
                  placeholder="Mô tả chi tiết câu hỏi, cấu hình máy tính hiện tại hoặc tình trạng linh kiện..."
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Ảnh đính kèm (nếu có)</label>
                <ImageUpload images={newImages} onChange={setNewImages} maxFiles={1} />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submittingThread}
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-xl shadow-md transition"
                >
                  {submittingThread ? 'Đang gửi...' : 'ĐĂNG THỚT NGAY'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
