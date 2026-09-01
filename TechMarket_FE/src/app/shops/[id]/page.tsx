'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import {
  Store,
  Star,
  MapPin,
  Package,
  ShieldCheck,
  Phone,
  MessageSquare,
  ArrowLeft,
  Loader2,
  Calendar,
  Send,
  UserCheck,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface ShopDetail {
  id: string;
  shopName: string;
  ownerFullName: string;
  avatarUrl: string;
  phone: string;
  city: string;
  district: string;
  bio: string;
  averageRating: number;
  totalReviews: number;
  totalProducts: number;
  isVerified: boolean;
  createdAt: string;
}

interface ListingItem {
  id: string;
  title: string;
  price: number;
  itemCondition: string;
  city: string;
  images: Array<{ url: string; isPrimary: boolean }>;
}

interface ReviewItem {
  id: string;
  reviewerFullName: string;
  reviewerAvatarUrl: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export default function ShopStorefrontPage({ params }: { params: Promise<{ id: string }> }) {
  const { id: shopId } = use(params);
  const { user, isAuthenticated } = useAuthStore();

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [products, setProducts] = useState<ListingItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const [loadingShop, setLoadingShop] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);

  // Review Form State
  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchShopDetail();
    fetchShopProducts();
    fetchShopReviews();
  }, [shopId]);

  const fetchShopDetail = async () => {
    setLoadingShop(true);
    try {
      const res = await fetchApi<ShopDetail>(`/shops/${shopId}`);
      if (res.success && res.data) {
        setShop(res.data);
      }
    } catch {
      // Ignore load error
    } finally {
      setLoadingShop(false);
    }
  };

  const fetchShopProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await fetchApi<{ content: ListingItem[] }>(`/listings?sellerId=${shopId}&size=20`);
      if (res.success && res.data?.content) {
        setProducts(res.data.content);
      }
    } catch {
      // Ignore product load error
    } finally {
      setLoadingProducts(false);
    }
  };

  const fetchShopReviews = async () => {
    setLoadingReviews(true);
    try {
      const res = await fetchApi<{ content: ReviewItem[] }>(`/reviews/seller/${shopId}?size=20`);
      if (res.success && res.data?.content) {
        setReviews(res.data.content);
      }
    } catch {
      // Ignore review load error
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để viết nhận xét.');
      return;
    }

    setSubmittingReview(true);
    setReviewSuccess(null);

    try {
      const res = await fetchApi<ReviewItem>('/reviews', {
        method: 'POST',
        body: JSON.stringify({
          sellerId: shopId,
          rating: newRating,
          comment: newComment,
        }),
      });

      if (res.success) {
        setReviewSuccess('Đã đăng nhận xét thành công! Cảm ơn ý kiến của bạn.');
        setNewComment('');
        fetchShopReviews();
        fetchShopDetail();
      }
    } catch {
      alert('Đăng nhận xét thất bại.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  if (loadingShop) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold">
          <Loader2 className="w-5 h-5 text-amber-500 animate-spin" /> Đang tải cửa hàng...
        </div>
      </div>
    );
  }

  if (!shop) {
    return (
      <div className="max-w-md mx-auto my-16 p-8 rounded-3xl bg-white border border-slate-200 text-center space-y-4 shadow-xl">
        <p className="text-sm font-bold text-slate-700">Gian hàng không tồn tại hoặc đã ngừng hoạt động.</p>
        <Link href="/shops" className="inline-block px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl">
          Quay lại danh bạ cửa hàng
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Navigation */}
        <Link
          href="/shops"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-amber-600 transition"
        >
          <ArrowLeft className="w-4 h-4" /> Quay lại Danh bạ Gian hàng
        </Link>

        {/* Shop Banner & Hero Card */}
        <div className="rounded-3xl bg-white border border-slate-200 shadow-xl overflow-hidden">
          <div className="h-40 bg-gradient-to-r from-amber-500 via-orange-500 to-yellow-500 relative" />

          <div className="px-6 sm:px-8 pb-6 pt-0 relative flex flex-col md:flex-row items-center md:items-end justify-between gap-6 -mt-14">
            <div className="flex flex-col md:flex-row items-center md:items-end gap-5 text-center md:text-left">
              <div className="w-28 h-28 rounded-3xl bg-white p-1 border-4 border-white shadow-xl overflow-hidden shrink-0">
                <div className="w-full h-full rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-3xl overflow-hidden">
                  {shop.avatarUrl ? (
                    <img src={shop.avatarUrl} alt={shop.shopName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{shop.shopName ? shop.shopName.charAt(0).toUpperCase() : 'S'}</span>
                  )}
                </div>
              </div>

              <div className="space-y-1.5 pb-2">
                <div className="flex items-center justify-center md:justify-start gap-2">
                  <h1 className="text-2xl font-black text-slate-900">{shop.shopName}</h1>
                  {shop.isVerified && (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Verified Shop
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 font-medium">Chủ sở hữu: {shop.ownerFullName}</p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-slate-600 pt-1">
                  <div className="flex items-center gap-1 text-amber-600 font-bold">
                    <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    <span>{shop.averageRating.toFixed(1)} / 5.0</span>
                    <span className="text-slate-400 font-normal">({shop.totalReviews} đánh giá)</span>
                  </div>
                  <span className="flex items-center gap-1 font-semibold">
                    <Package className="w-3.5 h-3.5 text-slate-400" /> {shop.totalProducts} Sản phẩm
                  </span>
                  <span className="flex items-center gap-1 font-semibold">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {shop.city || 'Toàn quốc'}
                  </span>
                </div>
              </div>
            </div>

            {/* Direct Contact Buttons / Owner Actions */}
            <div className="flex flex-wrap items-center gap-2 pb-2">
              {user?.id === shop.id ? (
                <Link
                  href="/listings/create"
                  className="px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white font-extrabold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-2 transition"
                >
                  <Package className="w-4 h-4" /> ➕ Đăng sản phẩm mới vào Shop
                </Link>
              ) : (
                <>
                  <Link
                    href={`/chat?sellerId=${shop.id}`}
                    className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs rounded-xl shadow-lg shadow-cyan-600/20 flex items-center gap-2 transition"
                  >
                    <MessageSquare className="w-4 h-4" /> Chat với Cửa hàng
                  </Link>
                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone}`}
                      className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 font-bold text-xs rounded-xl transition flex items-center gap-1.5"
                    >
                      <Phone className="w-4 h-4 text-cyan-600" /> Gọi điện
                    </a>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Shop Bio */}
          {shop.bio && (
            <div className="px-6 sm:px-8 pb-6 border-t border-slate-100 pt-4">
              <p className="text-xs text-slate-600 leading-relaxed italic bg-slate-50 p-4 rounded-2xl border border-slate-100">
                &ldquo;{shop.bio}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 gap-4">
          <button
            onClick={() => setActiveTab('products')}
            className={`pb-3 px-4 font-bold text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'products' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Sản phẩm của Cửa hàng ({products.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reviews')}
            className={`pb-3 px-4 font-bold text-sm flex items-center gap-2 border-b-2 transition ${
              activeTab === 'reviews' ? 'border-amber-500 text-amber-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Star className="w-4 h-4 text-amber-500" />
            <span>Đánh giá từ Khách hàng ({reviews.length})</span>
          </button>
        </div>

        {/* TAB 1: SHOP PRODUCTS */}
        {activeTab === 'products' && (
          <div>
            {loadingProducts ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-amber-500 animate-spin" /> Đang tải danh sách sản phẩm...
              </div>
            ) : products.length === 0 ? (
              <div className="p-12 text-center bg-white rounded-3xl border border-slate-200 shadow-sm text-slate-500 text-xs">
                Cửa hàng hiện chưa đăng bán sản phẩm nào.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {products.map((item) => (
                  <Link
                    key={item.id}
                    href={`/listings/${item.id}`}
                    className="group rounded-3xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between p-4 space-y-3 hover:-translate-y-1"
                  >
                    <div className="space-y-2">
                      <div className="w-full h-44 bg-slate-100 rounded-2xl overflow-hidden relative">
                        <img
                          src={
                            item.images && item.images.length > 0
                              ? item.images[0].url
                              : 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=800&q=80'
                          }
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                        />
                      </div>
                      <h3 className="font-bold text-sm text-slate-900 group-hover:text-amber-600 transition line-clamp-2">
                        {item.title}
                      </h3>
                      <p className="text-cyan-700 font-black text-base">{formatPrice(item.price)}</p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500 font-medium">
                      <span>{item.itemCondition}</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-cyan-600" /> {item.city}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SHOP REVIEWS */}
        {activeTab === 'reviews' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left: Review List */}
            <div className="lg:col-span-2 space-y-4">
              <h3 className="text-base font-bold text-slate-900">Ý kiến đánh giá thực tế</h3>

              {loadingReviews ? (
                <div className="p-8 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                  <Loader2 className="w-5 h-5 text-amber-500 animate-spin" /> Đang tải nhận xét...
                </div>
              ) : reviews.length === 0 ? (
                <div className="p-8 bg-white rounded-3xl border border-slate-200 text-center text-slate-500 text-xs shadow-sm">
                  Chưa có nhận xét nào cho cửa hàng này. Hãy là người đầu tiên đánh giá!
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-2">
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center font-bold text-xs shrink-0 overflow-hidden">
                            {rev.reviewerAvatarUrl ? (
                              <img src={rev.reviewerAvatarUrl} alt={rev.reviewerFullName} className="w-full h-full object-cover" />
                            ) : (
                              <span>{rev.reviewerFullName ? rev.reviewerFullName.charAt(0).toUpperCase() : 'U'}</span>
                            )}
                          </div>
                          <span className="font-bold text-slate-900 text-xs">{rev.reviewerFullName}</span>
                        </div>

                        <div className="flex items-center gap-1 text-amber-500">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`}
                            />
                          ))}
                        </div>
                      </div>

                      <p className="text-xs text-slate-700">{rev.comment || 'Khách hàng không để lại nhận xét chữ.'}</p>
                      <span className="text-[10px] text-slate-400 block pt-1">
                        {new Date(rev.createdAt).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right: Submit Review Form */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-4 h-fit">
              <h3 className="text-base font-bold text-slate-900">Viết nhận xét & Đánh giá</h3>

              {reviewSuccess && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl text-emerald-700 text-xs font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{reviewSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSendReview} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Chọn số sao đánh giá *</label>
                  <div className="flex items-center gap-2 pt-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        className="p-1 hover:scale-125 transition"
                      >
                        <Star
                          className={`w-6 h-6 ${star <= newRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`}
                        />
                      </button>
                    ))}
                    <span className="text-xs font-bold text-amber-600 pl-2">{newRating} Sao</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Nhận xét chi tiết *</label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Chia sẻ trải nghiệm mua hàng, chất lượng linh kiện, thái độ phục vụ..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-amber-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition"
                >
                  {submittingReview ? 'Đang gửi...' : 'Gửi nhận xét ngay'}
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
