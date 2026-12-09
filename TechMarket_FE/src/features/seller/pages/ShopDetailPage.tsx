import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Loader2, MapPin, MessageCircle, Package, Phone, ShieldCheck, Star } from 'lucide-react';
import { useAuth, useParams } from '@/app/hooks';
import Link from '@/components/ui/Link';
import { listingApi } from '@/features/listing/listingApi';
import { sellerApi } from '@/features/seller/sellerApi';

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
  primaryImageUrl?: string;
  images?: Array<{ url: string; isPrimary?: boolean }>;
}

interface ReviewItem {
  id: string;
  reviewerFullName: string;
  reviewerAvatarUrl: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export default function ShopStorefrontPage() {
  const { id: shopId = '' } = useParams<{ id: string }>();
  const { user, isAuthenticated } = useAuth();

  const [shop, setShop] = useState<ShopDetail | null>(null);
  const [products, setProducts] = useState<ListingItem[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);

  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const [loadingShop, setLoadingShop] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const [newRating, setNewRating] = useState(5);
  const [newComment, setNewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);

  const fetchShopDetail = useCallback(async () => {
    setLoadingShop(true);
    try {
      const res = await sellerApi.getShop<ShopDetail>(shopId);
      if (res.success && res.data) {
        setShop(res.data);
      }
    } catch {
      // Ignore load error
    } finally {
      setLoadingShop(false);
    }
  }, [shopId]);

  const fetchShopProducts = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const params = new URLSearchParams({ sellerId: shopId, size: '20' });
      const res = await listingApi.getListings<{ content: ListingItem[] }>(params);
      if (res.success && res.data?.content) {
        setProducts(res.data.content);
      }
    } catch {
      // Ignore product load error
    } finally {
      setLoadingProducts(false);
    }
  }, [shopId]);

  const fetchShopReviews = useCallback(async () => {
    setLoadingReviews(true);
    try {
      const res = await sellerApi.getReviews<{ content: ReviewItem[] }>(shopId);
      if (res.success && res.data?.content) {
        setReviews(res.data.content);
      }
    } catch {
      // Ignore review load error
    } finally {
      setLoadingReviews(false);
    }
  }, [shopId]);

  useEffect(() => {
    fetchShopDetail();
    fetchShopProducts();
    fetchShopReviews();
  }, [fetchShopDetail, fetchShopProducts, fetchShopReviews]);

  const handleSendReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      alert('Vui lòng đăng nhập để viết nhận xét.');
      return;
    }

    setSubmittingReview(true);
    setReviewSuccess(null);

    try {
      const res = await sellerApi.createReview<ReviewItem>({
        sellerId: shopId,
        rating: newRating,
        comment: newComment,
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

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
  };

  if (loadingShop) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
          Đang tải cửa hàng...
        </div>
      </main>
    );
  }

  if (!shop) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-700">Gian hàng không tồn tại hoặc đã ngừng hoạt động.</p>
          <Link
            href="/shops"
            className="mt-5 inline-flex rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
          >
            Quay lại danh bạ
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[900px] space-y-6">
        <Link
          href="/shops"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 transition hover:text-indigo-700"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Danh bạ gian hàng
        </Link>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6" aria-labelledby="shop-name">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-indigo-50 text-2xl font-semibold text-indigo-700">
              {shop.avatarUrl ? (
                <img src={shop.avatarUrl} alt={`Ảnh đại diện ${shop.shopName}`} className="h-full w-full object-cover" />
              ) : (
                <span aria-hidden="true">{shop.shopName ? shop.shopName.charAt(0).toUpperCase() : 'S'}</span>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 id="shop-name" className="text-2xl font-semibold text-slate-900">
                  {shop.shopName}
                </h1>
                {shop.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã xác minh
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500">Chủ gian hàng: {shop.ownerFullName}</p>

              <dl className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Star className="h-4 w-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  <dt className="sr-only">Đánh giá</dt>
                  <dd>
                    {shop.averageRating.toFixed(1)} <span className="text-slate-400">({shop.totalReviews} đánh giá)</span>
                  </dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <Package className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Sản phẩm</dt>
                  <dd>{shop.totalProducts} sản phẩm</dd>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Khu vực</dt>
                  <dd>{shop.city || 'Toàn quốc'}</dd>
                </div>
              </dl>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
              {user?.id === shop.id ? (
                <Link
                  href="/listings/create"
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 sm:flex-none"
                >
                  <Package className="h-4 w-4" aria-hidden="true" />
                  Đăng sản phẩm
                </Link>
              ) : (
                <>
                  <Link
                    href={`/chat?sellerId=${shop.id}`}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 sm:flex-none"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Nhắn tin
                  </Link>
                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone}`}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                    >
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Gọi điện
                    </a>
                  )}
                </>
              )}
            </div>
          </div>

          {shop.bio && <p className="mt-5 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600">{shop.bio}</p>}
        </section>

        <div className="border-b border-slate-200" role="tablist" aria-label="Nội dung gian hàng">
          <button
            id="products-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'products'}
            aria-controls="products-panel"
            onClick={() => setActiveTab('products')}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
              activeTab === 'products'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Sản phẩm ({products.length})
          </button>
          <button
            id="reviews-tab"
            type="button"
            role="tab"
            aria-selected={activeTab === 'reviews'}
            aria-controls="reviews-panel"
            onClick={() => setActiveTab('reviews')}
            className={`border-b-2 px-4 py-3 text-sm font-medium transition ${
              activeTab === 'reviews'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Đánh giá ({reviews.length})
          </button>
        </div>

        {activeTab === 'products' && (
          <section id="products-panel" role="tabpanel" aria-labelledby="products-tab">
            {loadingProducts ? (
              <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
                Đang tải sản phẩm...
              </div>
            ) : products.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white px-5 py-10 text-center text-sm text-slate-500">
                Gian hàng chưa có sản phẩm.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {products.map((item) => {
                  const imageUrl = item.primaryImageUrl
                    ?? item.images?.find((image) => image.isPrimary)?.url
                    ?? item.images?.[0]?.url;

                  return (
                    <Link
                      key={item.id}
                      href={`/listings/${item.id}`}
                      className="group overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-indigo-200"
                    >
                      <div className="flex h-44 items-center justify-center overflow-hidden bg-slate-100 text-slate-400">
                        {imageUrl ? (
                          <img
                            src={imageUrl}
                            alt={item.title}
                            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <Package className="h-8 w-8" aria-hidden="true" />
                        )}
                      </div>
                      <div className="space-y-2 p-4">
                        <h2 className="line-clamp-2 min-h-10 text-sm font-medium text-slate-900">{item.title}</h2>
                        <p className="font-semibold text-rose-600">{formatPrice(item.price)}</p>
                        <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                          <span className="truncate">{item.itemCondition}</span>
                          <span className="flex shrink-0 items-center gap-1">
                            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                            {item.city}
                          </span>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {activeTab === 'reviews' && (
          <section
            id="reviews-panel"
            role="tabpanel"
            aria-labelledby="reviews-tab"
            className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
          >
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">Nhận xét từ người mua</h2>

              {loadingReviews ? (
                <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-600" aria-hidden="true" />
                  Đang tải nhận xét...
                </div>
              ) : reviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Chưa có nhận xét cho gian hàng này.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => (
                    <article key={review.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-indigo-50 text-xs font-medium text-indigo-700">
                            {review.reviewerAvatarUrl ? (
                              <img
                                src={review.reviewerAvatarUrl}
                                alt={`Ảnh đại diện ${review.reviewerFullName}`}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <span aria-hidden="true">
                                {review.reviewerFullName ? review.reviewerFullName.charAt(0).toUpperCase() : 'U'}
                              </span>
                            )}
                          </div>
                          <span className="truncate text-sm font-medium text-slate-900">{review.reviewerFullName}</span>
                        </div>

                        <div className="flex shrink-0" aria-label={`${review.rating} trên 5 sao`}>
                          {Array.from({ length: 5 }).map((_, index) => (
                            <Star
                              key={index}
                              className={`h-3.5 w-3.5 ${
                                index < review.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-200'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                      </div>

                      <p className="mt-3 text-sm leading-6 text-slate-700">
                        {review.comment || 'Khách hàng không để lại nhận xét.'}
                      </p>
                      <time dateTime={review.createdAt} className="mt-2 block text-xs text-slate-400">
                        {new Date(review.createdAt).toLocaleDateString('vi-VN')}
                      </time>
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Viết nhận xét</h2>

              {reviewSuccess && (
                <div
                  className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
                  role="status"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{reviewSuccess}</span>
                </div>
              )}

              <form onSubmit={handleSendReview} className="mt-4 space-y-4">
                <fieldset>
                  <legend className="text-sm font-medium text-slate-700">Số sao</legend>
                  <div className="mt-1 flex items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewRating(star)}
                        className="flex h-9 w-9 items-center justify-center rounded-lg transition hover:bg-amber-50"
                        aria-label={`${star} sao`}
                        aria-pressed={newRating === star}
                      >
                        <Star
                          className={`h-6 w-6 ${
                            star <= newRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-sm text-slate-500">{newRating}/5</span>
                  </div>
                </fieldset>

                <div>
                  <label htmlFor="review-comment" className="text-sm font-medium text-slate-700">
                    Nhận xét
                  </label>
                  <textarea
                    id="review-comment"
                    rows={4}
                    required
                    placeholder="Chia sẻ trải nghiệm của bạn"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="mt-1.5 w-full resize-y rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submittingReview}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {submittingReview && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                  {submittingReview ? 'Đang gửi...' : 'Gửi nhận xét'}
                </button>
              </form>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
