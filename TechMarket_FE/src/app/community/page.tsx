'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Users,
  PlusCircle,
  ThumbsUp,
  Pin,
  Trash2,
  Image as ImageIcon,
  Loader2,
  ShieldAlert,
  Send,
  Sparkles,
  Bot,
  Hash,
  X,
  CheckCircle2,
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

interface PostItem {
  id: string;
  channelId: string;
  channelName: string;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string;
  title: string;
  content: string;
  imageUrl: string;
  likeCount: number;
  isPinned: boolean;
  createdAt: string;
}

export default function CommunityPage() {
  const { user, isAuthenticated } = useAuthStore();

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [posts, setPosts] = useState<PostItem[]>([]);

  const [loadingChannels, setLoadingChannels] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // New Post Form State
  const [postTitle, setPostTitle] = useState('');
  const [postContent, setPostContent] = useState('');
  const [postImages, setPostImages] = useState<Array<{ url: string; publicId: string }>>([]);

  // Admin Create Channel Modal State
  const [showAdminChannelModal, setShowAdminChannelModal] = useState(false);
  const [newChannelName, setNewChannelName] = useState('');
  const [newChannelDesc, setNewChannelDesc] = useState('');
  const [newChannelCategory, setNewChannelCategory] = useState('BUILD PC & TƯ VẤN');
  const [creatingChannel, setCreatingChannel] = useState(false);

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    loadChannels();
  }, []);

  useEffect(() => {
    if (selectedChannelId) {
      loadPosts(selectedChannelId);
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

  const loadPosts = async (channelId: string) => {
    setLoadingPosts(true);
    try {
      const res = await fetchApi<{ content: PostItem[] }>(`/community/channels/${channelId}/posts?size=30`);
      if (res.success && res.data?.content) {
        setPosts(res.data.content);
      }
    } catch {
      // Ignore post load error
    } finally {
      setLoadingPosts(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để tạo bài viết thảo luận.');
      return;
    }

    if (!selectedChannelId) {
      alert('Vui lòng chọn kênh thảo luận.');
      return;
    }

    setSubmittingPost(true);
    setActionSuccess(null);

    try {
      const res = await fetchApi<PostItem>('/community/posts', {
        method: 'POST',
        body: JSON.stringify({
          channelId: selectedChannelId,
          title: postTitle,
          content: postContent,
          imageUrl: postImages.length > 0 ? postImages[0].url : null,
        }),
      });

      if (res.success && res.data) {
        setActionSuccess('Đăng bài viết lên cộng đồng thành công!');
        setPostTitle('');
        setPostContent('');
        setPostImages([]);
        loadPosts(selectedChannelId);
      }
    } catch {
      alert('Đăng bài thất bại.');
    } finally {
      setSubmittingPost(false);
    }
  };

  const handleLikePost = async (postId: string) => {
    try {
      const res = await fetchApi<PostItem>(`/community/posts/${postId}/like`, { method: 'POST' });
      if (res.success && res.data) {
        setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likeCount: res.data.likeCount } : p)));
      }
    } catch {
      // Ignore like error
    }
  };

  const handleAdminCreateChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingChannel(true);

    try {
      const res = await fetchApi<ChannelItem>('/admin/community/channels', {
        method: 'POST',
        body: JSON.stringify({
          name: newChannelName,
          description: newChannelDesc,
          categoryName: newChannelCategory,
        }),
      });

      if (res.success && res.data) {
        setActionSuccess('Tạo kênh thảo luận mới thành công!');
        setShowAdminChannelModal(false);
        setNewChannelName('');
        setNewChannelDesc('');
        loadChannels();
      }
    } catch {
      alert('Tạo kênh thất bại.');
    } finally {
      setCreatingChannel(false);
    }
  };

  const handleAdminDeletePost = async (postId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bài viết vi phạm này?')) return;

    try {
      const res = await fetchApi<void>(`/admin/community/posts/${postId}`, { method: 'DELETE' });
      if (res.success) {
        setActionSuccess('Xóa bài viết vi phạm thành công!');
        setPosts((prev) => prev.filter((p) => p.id !== postId));
      }
    } catch {
      alert('Xóa bài viết thất bại.');
    }
  };

  const selectedChannel = channels.find((c) => c.id === selectedChannelId);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header Hero */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-200 pb-6">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-md">
                <Users className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-black text-slate-900">Cộng Đồng Thảo Luận PC & Gaming Gear</h1>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Chia sẻ cấu hình, giải đáp thắc mắc ép xung, tư vấn linh kiện và kết nối cộng đồng yêu công nghệ.
            </p>
          </div>

          {user?.role === 'ADMIN' && (
            <button
              onClick={() => setShowAdminChannelModal(true)}
              className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
            >
              <PlusCircle className="w-4 h-4" />
              <span>+ Tạo Kênh Thảo Luận Mới (Admin)</span>
            </button>
          )}
        </div>

        {actionSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Sidebar: Channels */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wider px-1">Các Kênh Thảo Luận</h2>

            {loadingChannels ? (
              <div className="p-6 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 text-purple-600 animate-spin" /> Đang tải kênh...
              </div>
            ) : channels.length === 0 ? (
              <div className="p-6 bg-white rounded-2xl border border-slate-200 text-center text-slate-500 text-xs">
                Chưa có kênh nào.
              </div>
            ) : (
              <div className="space-y-2">
                {channels.map((channel) => (
                  <button
                    key={channel.id}
                    onClick={() => setSelectedChannelId(channel.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition flex items-start gap-3 ${
                      selectedChannelId === channel.id
                        ? 'bg-purple-50 border-purple-200 text-purple-900 shadow-sm'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-purple-100 text-purple-600 shrink-0">
                      <Hash className="w-4 h-4" />
                    </div>
                    <div className="space-y-0.5">
                      <div className="font-bold text-xs flex items-center gap-1.5">
                        <span>{channel.name}</span>
                        {channel.isPinned && <Pin className="w-3 h-3 text-amber-500" />}
                      </div>
                      <p className="text-[11px] text-slate-500 line-clamp-1">{channel.description || 'Kênh thảo luận công nghệ'}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right Main Feed */}
          <div className="lg:col-span-8 space-y-6">
            {/* Selected Channel Header */}
            {selectedChannel && (
              <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-1">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Hash className="w-5 h-5 text-purple-600" />
                  <span>{selectedChannel.name}</span>
                </h2>
                <p className="text-xs text-slate-500">{selectedChannel.description}</p>
              </div>
            )}

            {/* Create Discussion Post Form */}
            {isAuthenticated && (
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-4">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-purple-600" />
                  <span>Đăng bài thảo luận mới</span>
                </h3>

                <form onSubmit={handleCreatePost} className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Tiêu đề bài viết (VD: Tư vấn cấu hình PC gaming 15 triệu chơi Valorant)..."
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-purple-600 focus:bg-white transition"
                  />

                  <textarea
                    rows={3}
                    required
                    placeholder="Nội dung bài viết chi tiết, thắc mắc cần giải đáp..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-purple-600 focus:bg-white transition"
                  />

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                    <ImageUpload
                      images={postImages}
                      onChange={setPostImages}
                      maxFiles={1}
                    />

                    <button
                      type="submit"
                      disabled={submittingPost}
                      className="px-6 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-md transition flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                    >
                      {submittingPost ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>Đăng bài ngay</span>
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Posts Feed */}
            {loadingPosts ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" /> Đang tải bài thảo luận...
              </div>
            ) : posts.length === 0 ? (
              <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 text-xs shadow-sm">
                Chưa có bài viết nào trong kênh này. Hãy là người đầu tiên mở chủ đề!
              </div>
            ) : (
              <div className="space-y-4">
                {posts.map((post) => (
                  <div key={post.id} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
                    <div className="flex justify-between items-start gap-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-purple-50 text-purple-700 font-bold flex items-center justify-center text-xs overflow-hidden shrink-0">
                          {post.authorAvatarUrl ? (
                            <img src={post.authorAvatarUrl} alt={post.authorFullName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{post.authorFullName ? post.authorFullName.charAt(0).toUpperCase() : 'U'}</span>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 text-xs">{post.authorFullName}</div>
                          <div className="text-[10px] text-slate-400">
                            {new Date(post.createdAt).toLocaleString('vi-VN')}
                          </div>
                        </div>
                      </div>

                      {user?.role === 'ADMIN' && (
                        <button
                          onClick={() => handleAdminDeletePost(post.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Xóa bài vi phạm (Admin)"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <h3 className="font-extrabold text-sm text-slate-900">{post.title}</h3>
                    <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{post.content}</p>

                    {post.imageUrl && (
                      <div className="max-h-80 rounded-2xl overflow-hidden border border-slate-200">
                        <img src={post.imageUrl} alt={post.title} className="w-full h-full object-cover" />
                      </div>
                    )}

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                      <button
                        onClick={() => handleLikePost(post.id)}
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-purple-600 transition"
                      >
                        <ThumbsUp className="w-4 h-4" />
                        <span>{post.likeCount} Thích</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ADMIN CREATE CHANNEL MODAL */}
      {showAdminChannelModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative text-slate-900">
            <button
              onClick={() => setShowAdminChannelModal(false)}
              className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-purple-700 font-bold text-lg">
              <ShieldAlert className="w-6 h-6 text-purple-600" />
              <span>Tạo Kênh Thảo Luận Mới (Admin)</span>
            </div>

            <form onSubmit={handleAdminCreateChannel} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Chủ đề phân loại *</label>
                <select
                  value={newChannelCategory}
                  onChange={(e) => setNewChannelCategory(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none"
                >
                  <option value="BUILD PC & TƯ VẤN">BUILD PC & TƯ VẤN</option>
                  <option value="GAMING GEAR">GAMING GEAR & PHÍM CƠ</option>
                  <option value="SHOWCASE GÓC MÁY">SHOWCASE GÓC MÁY GAMING</option>
                  <option value="ÉP XUNG & BENCHMARK">ÉP XUNG & BENCHMARK</option>
                  <option value="THẢO LUẬN CHUNG">THẢO LUẬN CHUNG</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tên Kênh Thảo Luận *</label>
                <input
                  type="text"
                  required
                  placeholder="VD: Tư Vấn Build PC 15-20 Triệu..."
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Mô tả kênh</label>
                <textarea
                  rows={3}
                  placeholder="Mô tả mục đích kênh thảo luận..."
                  value={newChannelDesc}
                  onChange={(e) => setNewChannelDesc(e.target.value)}
                  className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdminChannelModal(false)}
                  className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={creatingChannel}
                  className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-md transition"
                >
                  {creatingChannel ? 'Đang tạo...' : 'Tạo Kênh ngay'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
