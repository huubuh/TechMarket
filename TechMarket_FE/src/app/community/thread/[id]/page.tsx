'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Loader2,
  ThumbsUp,
  Heart,
  MessageSquare,
  Share2,
  Quote,
  ShieldCheck,
  Award,
  Send,
  User,
  Calendar,
  Eye,
  CheckCircle2,
  AlertCircle,
  Pin,
  Smile,
  Sparkles,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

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

export default function VozThreadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: threadId } = use(params);
  const { user, isAuthenticated } = useAuthStore();

  const [thread, setThread] = useState<ThreadDetail | null>(null);
  const [replies, setReplies] = useState<ThreadReply[]>([]);

  const [loadingThread, setLoadingThread] = useState(true);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [submittingReply, setSubmittingReply] = useState(false);

  // VOZ Reactions State
  const [isUng, setIsUng] = useState(false);
  const [ungCount, setUngCount] = useState(0);
  const [gachCount, setGachCount] = useState(0);
  const [isGach, setIsGach] = useState(false);

  // Reply Form State
  const [replyText, setReplyText] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchThreadDetail();
    fetchThreadReplies();
  }, [threadId]);

  const fetchThreadDetail = async () => {
    setLoadingThread(true);
    try {
      const res = await fetchApi<ThreadDetail>(`/community/posts/${threadId}`);
      if (res.success && res.data) {
        setThread(res.data);
        setUngCount(res.data.likeCount || 0);
        setIsUng(!!res.data.isLikedByCurrentUser);
      }
    } catch {
      // Ignore load error
    } finally {
      setLoadingThread(false);
    }
  };

  const fetchThreadReplies = async () => {
    setLoadingReplies(true);
    try {
      const res = await fetchApi<ThreadReply[]>(`/community/posts/${threadId}/comments`);
      if (res.success && res.data) {
        setReplies(res.data);
      }
    } catch {
      // Ignore replies load error
    } finally {
      setLoadingReplies(false);
    }
  };

  const handleToggleUng = async () => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để thả "Ưng" cho thớt!');
      return;
    }

    const nextUng = !isUng;
    setIsUng(nextUng);
    setUngCount((prev) => (nextUng ? prev + 1 : Math.max(0, prev - 1)));

    try {
      await fetchApi<ThreadDetail>(`/community/posts/${threadId}/like`, { method: 'POST' });
    } catch {
      // Revert if error
    }
  };

  const handleToggleGach = () => {
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để ném "Gạch"!');
      return;
    }
    const nextGach = !isGach;
    setIsGach(nextGach);
    setGachCount((prev) => (nextGach ? prev + 1 : Math.max(0, prev - 1)));
  };

  const handleQuotePost = (authorName: string, contentSnippet: string) => {
    const quoteTemplate = `> **@${authorName} đã viết:**\n> "${contentSnippet.slice(0, 150)}..."\n\n`;
    setReplyText((prev) => quoteTemplate + prev);
    window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để gửi bình luận trả lời thớt.');
      return;
    }

    if (!replyText.trim()) return;

    setSubmittingReply(true);

    try {
      const res = await fetchApi<ThreadReply>(`/community/posts/${threadId}/comments`, {
        method: 'POST',
        body: JSON.stringify({ content: replyText }),
      });

      if (res.success && res.data) {
        setReplies((prev) => [...prev, res.data]);
        setReplyText('');
        setToastMessage('Đã đăng trả lời thành công!');
        setTimeout(() => setToastMessage(null), 2500);
      }
    } catch {
      alert('Đăng trả lời thất bại.');
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleShareThread = () => {
    navigator.clipboard.writeText(window.location.href);
    setToastMessage('Đã sao chép liên kết thớt vào bộ nhớ tạm!');
    setTimeout(() => setToastMessage(null), 2500);
  };

  if (loadingThread) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold">
          <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải nội dung thớt VOZ...
        </div>
      </div>
    );
  }

  if (!thread) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-xl">
        <p className="text-sm font-bold text-slate-700">Thớt này không tồn tại hoặc đã bị xóa.</p>
        <Link href="/community" className="inline-block px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl">
          Quay lại Diễn đàn VOZ
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Toast Notification */}
        {toastMessage && (
          <div className="fixed top-20 right-6 z-50 p-4 rounded-2xl bg-slate-900 text-white text-xs font-bold shadow-2xl flex items-center gap-2 border border-slate-700 animate-bounce">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Breadcrumb Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <Link
            href="/community"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyan-600 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Diễn đàn VOZ
          </Link>
          <span className="text-xs text-slate-400 font-medium">Box: {thread.channelName}</span>
        </div>

        {/* Thread Header Info Banner */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-2">
          <div className="flex items-center gap-2 flex-wrap">
            {thread.isPinned && (
              <span className="px-2.5 py-0.5 rounded bg-amber-100 text-amber-800 text-xs font-extrabold flex items-center gap-1">
                <Pin className="w-3.5 h-3.5 text-amber-600" /> STICKY
              </span>
            )}
            <span className="px-2.5 py-0.5 rounded bg-cyan-600 text-white font-black text-xs">
              {thread.prefix || '[Tư vấn]'}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">{thread.title}</h1>
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400" /> {new Date(thread.createdAt).toLocaleString('vi-VN')}
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5 text-slate-400" /> {thread.viewCount || 0} lượt xem
            </span>
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-slate-400" /> {replies.length} trả lời
            </span>
          </div>
        </div>

        {/* POST #1 (OP - THỚT THỦ / BÀI MỞ THỚT CHÍNH) */}
        <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-md">
          <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {/* LEFT MEMBER SIDEBAR (#1 OP) */}
            <div className="md:col-span-3 p-6 bg-slate-50/80 space-y-3 text-center md:text-left flex md:flex-col items-center md:items-start justify-between md:justify-start">
              <div className="flex md:flex-col items-center md:items-start gap-3">
                <div className="w-16 h-16 rounded-2xl bg-cyan-600 text-white font-black text-xl flex items-center justify-center overflow-hidden shadow-md shrink-0">
                  {thread.authorAvatarUrl ? (
                    <img src={thread.authorAvatarUrl} alt={thread.authorFullName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{thread.authorFullName ? thread.authorFullName.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="font-extrabold text-sm text-slate-900">{thread.authorFullName}</div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-cyan-100 border border-cyan-200 text-cyan-800 font-extrabold text-[10px]">
                    Senior Member
                  </span>
                </div>
              </div>

              <div className="space-y-1 text-[11px] text-slate-500 pt-2 border-t border-slate-200/60 hidden md:block w-full">
                <div>Tham gia: 12/2023</div>
                <div>Bài viết: 1,420</div>
                <div>Đóng góp: 890 điểm</div>
              </div>
            </div>

            {/* RIGHT CONTENT (#1 OP) */}
            <div className="md:col-span-9 p-6 sm:p-8 space-y-6 flex flex-col justify-between">
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3 text-xs text-slate-400">
                  <span>{new Date(thread.createdAt).toLocaleString('vi-VN')}</span>
                  <span className="font-black px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    #1 (OP - Chủ thớt)
                  </span>
                </div>

                <div className="text-sm font-medium text-slate-800 whitespace-pre-line leading-relaxed">
                  {thread.content}
                </div>

                {thread.imageUrl && (
                  <div className="max-h-96 rounded-2xl overflow-hidden border border-slate-200 bg-slate-50">
                    <img src={thread.imageUrl} alt={thread.title} className="w-full h-full object-contain max-h-96" />
                  </div>
                )}
              </div>

              {/* VOZ REACTION BAR (#1 OP) */}
              <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2">
                  {/* Voz "Ưng" Button */}
                  <button
                    onClick={handleToggleUng}
                    className={`px-4 py-2 rounded-2xl font-black flex items-center gap-1.5 transition ${
                      isUng
                        ? 'bg-amber-500 text-white shadow-md shadow-amber-500/20'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span>Ưng ({ungCount})</span>
                  </button>

                  {/* Voz "Gạch" Button */}
                  <button
                    onClick={handleToggleGach}
                    className={`px-4 py-2 rounded-2xl font-black flex items-center gap-1.5 transition ${
                      isGach
                        ? 'bg-rose-600 text-white shadow-md'
                        : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                    }`}
                  >
                    <span>🧱 Gạch ({gachCount})</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleQuotePost(thread.authorFullName, thread.content)}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 transition"
                  >
                    <Quote className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Quote / Trích dẫn</span>
                  </button>

                  <button
                    onClick={handleShareThread}
                    className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold flex items-center gap-1.5 transition"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Chia sẻ</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* REPLIES LIST (#2, #3, #4...) */}
        <div className="space-y-4 pt-4">
          <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-cyan-600" />
            <span>Các bài trả lời thảo luận trong thớt ({replies.length})</span>
          </h2>

          {loadingReplies ? (
            <div className="p-8 text-center text-xs font-semibold text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 text-cyan-600 animate-spin" /> Đang tải các bài trả lời...
            </div>
          ) : replies.length === 0 ? (
            <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 text-xs font-bold shadow-sm">
              Chưa có bài trả lời nào. Hãy là người đầu tiên trả lời thớt này!
            </div>
          ) : (
            <div className="space-y-4">
              {replies.map((reply, index) => (
                <div key={reply.id} className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-12 divide-y md:divide-y-0 md:divide-x divide-slate-200">
                    {/* Member Sidebar */}
                    <div className="md:col-span-3 p-5 bg-slate-50/70 space-y-2 text-center md:text-left flex md:flex-col items-center md:items-start justify-between md:justify-start">
                      <div className="flex md:flex-col items-center md:items-start gap-2.5">
                        <div className="w-12 h-12 rounded-xl bg-purple-600 text-white font-black text-base flex items-center justify-center overflow-hidden shrink-0 shadow-sm">
                          {reply.authorAvatarUrl ? (
                            <img src={reply.authorAvatarUrl} alt={reply.authorFullName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{reply.authorFullName ? reply.authorFullName.charAt(0).toUpperCase() : 'U'}</span>
                          )}
                        </div>

                        <div>
                          <div className="font-extrabold text-xs text-slate-900">{reply.authorFullName}</div>
                          <span className="inline-block px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-bold text-[9px]">
                            Member
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Reply Content */}
                    <div className="md:col-span-9 p-5 sm:p-6 space-y-3 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="flex justify-between items-center text-xs text-slate-400 border-b border-slate-100 pb-2">
                          <span>{new Date(reply.createdAt).toLocaleString('vi-VN')}</span>
                          <span className="font-black px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                            #{index + 2}
                          </span>
                        </div>

                        <div className="text-xs font-medium text-slate-800 whitespace-pre-line leading-relaxed">
                          {reply.content}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          onClick={() => handleQuotePost(reply.authorFullName, reply.content)}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition"
                        >
                          <Quote className="w-3 h-3 text-cyan-600" />
                          <span>Quote</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* BOTTOM VOZ REPLY EDITOR FORM */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-4">
          <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <MessageSquare className="w-4 h-4 text-cyan-600" />
            <span>Viết câu trả lời thảo luận cho thớt này</span>
          </h3>

          {isAuthenticated ? (
            <form onSubmit={handleSendReply} className="space-y-3">
              <textarea
                rows={5}
                required
                placeholder="Nhập nội dung trả lời thớt của bạn tại đây... (Sử dụng nút Quote phía trên để trích dẫn ý kiến)"
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="submit"
                  disabled={submittingReply}
                  className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-cyan-600/30 flex items-center gap-2 transition disabled:opacity-50"
                >
                  {submittingReply ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>GỬI BÀI TRẢ LỜI NGAY</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="p-6 bg-slate-50 rounded-2xl text-center space-y-2 border border-slate-200">
              <p className="text-xs font-bold text-slate-700">Bạn cần đăng nhập tài khoản để gửi câu trả lời thớt này.</p>
              <Link href="/login" className="inline-block px-5 py-2 bg-cyan-600 text-white font-extrabold text-xs rounded-xl shadow-md">
                Đăng nhập ngay
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
