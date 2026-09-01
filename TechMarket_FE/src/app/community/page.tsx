'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Users,
  PlusCircle,
  Heart,
  Pin,
  Trash2,
  Image as ImageIcon,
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
  Share2,
  Filter,
  MessageCircle,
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

interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorFullName: string;
  authorAvatarUrl: string;
  content: string;
  createdAt: string;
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
  isLikedByCurrentUser?: boolean;
  commentCount?: number;
  createdAt: string;
}

export default function CommunityPage() {
  const { user, isAuthenticated } = useAuthStore();

  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [posts, setPosts] = useState<PostItem[]>([]);

  // Local state for expanded comments & comments map
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [postCommentsMap, setPostCommentsMap] = useState<Record<string, PostComment[]>>({});
  const [loadingCommentsMap, setLoadingCommentsMap] = useState<Record<string, boolean>>({});

  // Filter State
  const [activeFilter, setActiveFilter] = useState<'all' | 'popular' | 'latest' | 'images'>('all');
  const [searchKeyword, setSearchKeyword] = useState('');

  const [loadingChannels, setLoadingChannels] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(false);
  const [submittingPost, setSubmittingPost] = useState(false);

  // Share Toast State
  const [shareToast, setShareToast] = useState<string | null>(null);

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
      const res = await fetchApi<{ content: PostItem[] }>(`/community/channels/${channelId}/posts?size=40`);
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
        setActionSuccess('Đăng bài thảo luận thành công!');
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

  // Toggle Reaction: Real Backend Persistent Like & Unlike
  const handleToggleLike = async (postId: string) => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để thả cảm xúc bài viết.');
      return;
    }

    try {
      const res = await fetchApi<PostItem>(`/community/posts/${postId}/like`, { method: 'POST' });
      if (res.success && res.data) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  likeCount: res.data.likeCount,
                  isLikedByCurrentUser: res.data.isLikedByCurrentUser,
                }
              : p
          )
        );
      }
    } catch {
      // Revert if network error
    }
  };

  // Toggle & Fetch Persistent Comments from Backend
  const toggleComments = async (postId: string) => {
    const isOpening = !expandedComments[postId];
    setExpandedComments((prev) => ({ ...prev, [postId]: isOpening }));

    if (isOpening && !postCommentsMap[postId]) {
      setLoadingCommentsMap((prev) => ({ ...prev, [postId]: true }));
      try {
        const res = await fetchApi<PostComment[]>(`/community/posts/${postId}/comments`);
        if (res.success && res.data) {
          setPostCommentsMap((prev) => ({ ...prev, [postId]: res.data }));
        }
      } catch {
        // Ignore load comments error
      } fontFinally: {
        setLoadingCommentsMap((prev) => ({ ...prev, [postId]: false }));
      }
    }
  };

  // Submit Persistent Comment to Backend DB
  const handleAddComment = async (postId: string) => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để gửi bình luận.');
      return;
    }

    const commentText = commentInputs[postId]?.trim();
    if (!commentText) return;

    try {
      const res = await fetchApi<PostComment>(`/community/posts/${postId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: commentText }),
      });

      if (res.success && res.data) {
        setPostCommentsMap((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), res.data],
        }));

        // Increment comment count locally
        setPosts((prev) =>
          prev.map((p) => (p.id === postId ? { ...p, commentCount: (p.commentCount || 0) + 1 } : p))
        );

        setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
      }
    } catch {
      alert('Gửi bình luận thất bại.');
    }
  };

  // Share Post Link
  const handleSharePost = (postId: string) => {
    navigator.clipboard.writeText(`${window.location.origin}/community?post=${postId}`);
    setShareToast('Đã sao chép liên kết bài viết vào bộ nhớ tạm!');
    setTimeout(() => setShareToast(null), 2500);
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

  // Apply Filters
  const filteredPosts = posts
    .filter((p) => {
      if (searchKeyword) {
        const kw = searchKeyword.toLowerCase();
        return p.title.toLowerCase().includes(kw) || p.content.toLowerCase().includes(kw);
      }
      return true;
    })
    .filter((p) => {
      if (activeFilter === 'images') return !!p.imageUrl;
      return true;
    })
    .sort((a, b) => {
      if (activeFilter === 'popular') return b.likeCount - a.likeCount;
      if (activeFilter === 'latest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return 0;
    });

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Toast Notification */}
        {shareToast && (
          <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-700 animate-bounce">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{shareToast}</span>
          </div>
        )}

        {/* Hero Banner Header */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-extrabold border border-purple-200">
              <Users className="w-3.5 h-3.5" />
              Diễn Đàn Thảo Luận Linh Kiện PC & Gaming
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Cộng Đồng Yêu Công Nghệ PC</h1>
            <p className="text-xs text-slate-500 font-medium">
              Góc hỏi đáp tư vấn build PC, chia sẻ kinh nghiệm phần cứng, giao lưu trao đổi cùng cộng đồng.
            </p>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {user?.role === 'ADMIN' && (
              <button
                onClick={() => setShowAdminChannelModal(true)}
                className="px-4 py-2.5 bg-purple-600 hover:bg-purple-500 text-white font-extrabold text-xs rounded-2xl shadow-md transition flex items-center gap-1.5"
              >
                <PlusCircle className="w-4 h-4" />
                <span>+ Tạo Kênh Mới (Admin)</span>
              </button>
            )}
          </div>
        </div>

        {actionSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-bold shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* 3-Column Community Hub Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* COLUMN 1: LEFT CHANNELS SIDEBAR */}
          <div className="lg:col-span-3 space-y-4">
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <Hash className="w-4 h-4 text-purple-600" />
                  <span>Kênh Thảo Luận</span>
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                  {channels.length} Kênh
                </span>
              </div>

              {loadingChannels ? (
                <div className="p-6 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 text-purple-600 animate-spin" /> Đang tải danh sách...
                </div>
              ) : channels.length === 0 ? (
                <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100 text-center text-slate-500 text-xs font-bold">
                  Chưa có kênh nào.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {channels.map((channel) => (
                    <button
                      key={channel.id}
                      onClick={() => setSelectedChannelId(channel.id)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between group ${
                        selectedChannelId === channel.id
                          ? 'bg-purple-600 text-white border-purple-600 shadow-md shadow-purple-600/20 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden">
                        <span className={`font-black text-base ${selectedChannelId === channel.id ? 'text-amber-300' : 'text-purple-600'}`}>
                          #
                        </span>
                        <span className="text-xs font-extrabold truncate">{channel.name}</span>
                      </div>
                      {channel.isPinned && <Pin className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Quick Community Guidelines Box */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-3">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Quy Định Thảo Luận</span>
              </h3>
              <ul className="space-y-2 text-[11px] text-slate-600 font-medium">
                <li className="flex items-start gap-1.5">
                  <span className="text-purple-600 font-bold">•</span> Tôn trọng ý kiến cộng đồng và nói không với lừa đảo.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-purple-600 font-bold">•</span> Cấm spam bài viết hoặc quảng cáo dịch vụ độc hại.
                </li>
              </ul>
            </div>
          </div>

          {/* COLUMN 2: MAIN DISCUSSION FEED */}
          <div className="lg:col-span-6 space-y-5">
            {/* Filter Tabs & Keyword Search Bar */}
            <div className="p-4 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                  <Filter className="w-3.5 h-3.5 text-purple-600" />
                  <span>Bộ lọc bài viết:</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {[
                    { id: 'all', label: 'Tất cả' },
                    { id: 'popular', label: '🔥 Nổi bật' },
                    { id: 'latest', label: '🆕 Mới nhất' },
                    { id: 'images', label: '🖼️ Có hình ảnh' },
                  ].map((f) => (
                    <button
                      key={f.id}
                      onClick={() => setActiveFilter(f.id as any)}
                      className={`text-xs px-3 py-1 rounded-xl font-extrabold transition ${
                        activeFilter === f.id
                          ? 'bg-purple-600 text-white shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <input
                type="text"
                placeholder="Tìm kiếm nội dung bài thảo luận..."
                value={searchKeyword}
                onChange={(e) => setSearchKeyword(e.target.value)}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-purple-600"
              />
            </div>

            {/* Post Composer Widget */}
            {isAuthenticated ? (
              <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-md space-y-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white font-black flex items-center justify-center text-sm shadow-md overflow-hidden shrink-0">
                    {user?.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.fullName} className="w-full h-full object-cover" />
                    ) : (
                      <span>{user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}</span>
                    )}
                  </div>
                  <span className="text-xs font-bold text-slate-700">Tạo bài viết mới trong kênh #{selectedChannel?.name}</span>
                </div>

                <form onSubmit={handleCreatePost} className="space-y-3">
                  <input
                    type="text"
                    required
                    placeholder="Tiêu đề bài viết (VD: Hỏi cách ép xung RAM DDR4 3200MHz trên Main B760)..."
                    value={postTitle}
                    onChange={(e) => setPostTitle(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-extrabold text-slate-900 focus:outline-none focus:border-purple-600 focus:bg-white transition"
                  />

                  <textarea
                    rows={4}
                    required
                    placeholder="Viết nội dung bài thảo luận, câu hỏi hoặc chia sẻ góc máy PC của bạn..."
                    value={postContent}
                    onChange={(e) => setPostContent(e.target.value)}
                    className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:border-purple-600 focus:bg-white transition"
                  />

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                    <ImageUpload images={postImages} onChange={setPostImages} maxFiles={1} />

                    <button
                      type="submit"
                      disabled={submittingPost}
                      className="px-6 py-2.5 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-purple-600/25 flex items-center gap-2 transition disabled:opacity-50 shrink-0"
                    >
                      {submittingPost ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                      <span>Đăng bài ngay</span>
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="p-6 rounded-3xl bg-white border border-slate-200 text-center space-y-3 shadow-sm">
                <p className="text-xs font-bold text-slate-700">Đăng nhập ngay để thả cảm xúc & thảo luận cùng cộng đồng PC Market!</p>
                <Link href="/login" className="inline-block px-5 py-2 bg-purple-600 text-white text-xs font-extrabold rounded-xl shadow-md">
                  Đăng nhập
                </Link>
              </div>
            )}

            {/* Posts Feed Cards */}
            {loadingPosts ? (
              <div className="p-16 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" /> Đang tải bài viết thảo luận...
              </div>
            ) : filteredPosts.length === 0 ? (
              <div className="p-12 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 text-xs font-bold shadow-sm">
                Không tìm thấy bài viết nào phù hợp.
              </div>
            ) : (
              <div className="space-y-5">
                {filteredPosts.map((post) => {
                  const comments = postCommentsMap[post.id] || [];
                  const isCommentsOpen = !!expandedComments[post.id];
                  const isLoadingComments = !!loadingCommentsMap[post.id];
                  const isLiked = !!post.isLikedByCurrentUser;

                  return (
                    <div key={post.id} className="p-6 rounded-3xl bg-white border border-slate-200 shadow-md hover:shadow-lg transition space-y-4">
                      {/* Post Author Header */}
                      <div className="flex justify-between items-start gap-4 border-b border-slate-100 pb-3">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-2xl bg-purple-600 text-white font-black flex items-center justify-center text-xs overflow-hidden shrink-0 shadow-sm">
                            {post.authorAvatarUrl ? (
                              <img src={post.authorAvatarUrl} alt={post.authorFullName} className="w-full h-full object-cover" />
                            ) : (
                              <span>{post.authorFullName ? post.authorFullName.charAt(0).toUpperCase() : 'U'}</span>
                            )}
                          </div>
                          <div>
                            <div className="font-extrabold text-slate-900 text-xs flex items-center gap-1.5">
                              <span>{post.authorFullName}</span>
                              <span className="px-2 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-[10px] font-bold">
                                Thành viên
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-400 font-medium">
                              {new Date(post.createdAt).toLocaleString('vi-VN')}
                            </div>
                          </div>
                        </div>

                        {user?.role === 'ADMIN' && (
                          <button
                            onClick={() => handleAdminDeletePost(post.id)}
                            className="p-2 text-rose-600 hover:bg-rose-50 rounded-xl transition"
                            title="Xóa bài vi phạm (Admin)"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      {/* Post Content */}
                      <div className="space-y-2">
                        <h3 className="font-black text-base text-slate-900 leading-snug">{post.title}</h3>
                        <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">{post.content}</p>
                      </div>

                      {/* Post Image Attachment */}
                      {post.imageUrl && (
                        <div className="max-h-96 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                          <img src={post.imageUrl} alt={post.title} className="w-full h-full object-contain max-h-96" />
                        </div>
                      )}

                      {/* Interactive Action Bar (Like Toggle, Comments Toggle, Share) */}
                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          {/* Heart Like / Unlike Toggle (Persistent) */}
                          <button
                            onClick={() => handleToggleLike(post.id)}
                            className={`px-3.5 py-1.5 rounded-xl font-extrabold flex items-center gap-1.5 transition ${
                              isLiked
                                ? 'bg-rose-50 text-rose-600 border border-rose-200 shadow-sm'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${isLiked ? 'fill-rose-500 text-rose-500 animate-pulse' : 'text-slate-500'}`} />
                            <span>{post.likeCount} Thích</span>
                          </button>

                          {/* Comments Toggle */}
                          <button
                            onClick={() => toggleComments(post.id)}
                            className={`px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-1.5 transition ${
                              isCommentsOpen
                                ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200'
                            }`}
                          >
                            <MessageCircle className="w-4 h-4 text-purple-600" />
                            <span>{post.commentCount || comments.length} Bình luận</span>
                          </button>
                        </div>

                        {/* Share Button */}
                        <button
                          onClick={() => handleSharePost(post.id)}
                          className="px-3.5 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-bold flex items-center gap-1.5 transition"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Chia sẻ</span>
                        </button>
                      </div>

                      {/* REAL PERSISTENT COMMENTS DRAWER */}
                      {isCommentsOpen && (
                        <div className="pt-3 border-t border-slate-100 space-y-3 bg-slate-50/70 p-4 rounded-2xl border border-slate-100">
                          <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            <MessageSquare className="w-3.5 h-3.5 text-purple-600" />
                            <span>Bình luận ({post.commentCount || comments.length})</span>
                          </h4>

                          {/* Add Comment Input */}
                          {isAuthenticated ? (
                            <div className="flex gap-2">
                              <input
                                type="text"
                                placeholder="Viết bình luận của bạn..."
                                value={commentInputs[post.id] || ''}
                                onChange={(e) =>
                                  setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                                }
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleAddComment(post.id);
                                }}
                                className="flex-1 px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-purple-600"
                              />
                              <button
                                onClick={() => handleAddComment(post.id)}
                                className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs rounded-xl shadow-sm transition shrink-0"
                              >
                                Gửi
                              </button>
                            </div>
                          ) : (
                            <p className="text-[11px] text-slate-500 italic">Vui lòng đăng nhập để gửi bình luận.</p>
                          )}

                          {/* Comments List */}
                          {isLoadingComments ? (
                            <div className="p-4 text-center text-xs text-slate-500 flex items-center justify-center gap-1.5">
                              <Loader2 className="w-4 h-4 text-purple-600 animate-spin" /> Đang tải bình luận...
                            </div>
                          ) : comments.length === 0 ? (
                            <div className="p-4 text-center text-xs text-slate-400 italic bg-white rounded-xl border border-slate-200">
                              Chưa có bình luận nào. Hãy là người đầu tiên để lại ý kiến!
                            </div>
                          ) : (
                            <div className="space-y-2 pt-1">
                              {comments.map((c) => (
                                <div key={c.id} className="p-3 bg-white rounded-xl border border-slate-200 text-xs space-y-1">
                                  <div className="flex items-center justify-between">
                                    <span className="font-extrabold text-slate-900 text-[11px]">{c.authorFullName}</span>
                                    <span className="text-[10px] text-slate-400">
                                      {new Date(c.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                    </span>
                                  </div>
                                  <p className="text-slate-700 text-xs font-medium">{c.content}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* COLUMN 3: RIGHT SIDEBAR (HOT TOPICS & LEADERBOARD) */}
          <div className="lg:col-span-3 space-y-6">
            {/* Top Hot Discussions */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Flame className="w-4 h-4 text-orange-500" />
                <span>Chủ Đề Nổi Bật Hot</span>
              </h3>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200 space-y-1">
                  <span className="text-[10px] font-bold text-amber-700 uppercase">🔥 #vga-card-màn-hình</span>
                  <h4 className="font-bold text-slate-900 text-xs">So sánh RTX 3060 12GB vs RTX 4060 8GB mua loại nào tốt hơn năm 2026?</h4>
                  <span className="text-[10px] text-slate-400 font-medium">128 thảo luận • 45 lượt thích</span>
                </div>

                <div className="p-3 rounded-2xl bg-purple-50/70 border border-purple-200 space-y-1">
                  <span className="text-[10px] font-bold text-purple-700 uppercase">⚡ #cpu-mainboard</span>
                  <h4 className="font-bold text-slate-900 text-xs">Hướng dẫn ép xung RAM DDR5 6000MHz chạy chuẩn XMP 3.0 mượt nhất</h4>
                  <span className="text-[10px] text-slate-400 font-medium">89 thảo luận • 32 lượt thích</span>
                </div>
              </div>
            </div>

            {/* Community Top Contributors */}
            <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-100 pb-3">
                <Award className="w-4 h-4 text-amber-500" />
                <span>Top Thành Viên Tích Cực</span>
              </h3>

              <div className="space-y-3">
                {[
                  { name: 'Ngọc Hiển (Admin)', role: 'VIP Admin', score: '1,450 điểm' },
                  { name: 'Minh Tuấn (Hardware Pro)', role: 'Verified Seller', score: '980 điểm' },
                  { name: 'Hoàng Long (Overclocking)', role: 'VIP Member', score: '720 điểm' },
                ].map((item, idx) => (
                  <div key={item.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 font-black text-[10px] flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <div>
                        <div className="font-extrabold text-slate-900 text-xs">{item.name}</div>
                        <div className="text-[10px] text-slate-400 font-medium">{item.role}</div>
                      </div>
                    </div>
                    <span className="text-[10px] font-black text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-200">
                      {item.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>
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

            <div className="flex items-center gap-2 text-purple-700 font-extrabold text-lg">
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
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none"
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
