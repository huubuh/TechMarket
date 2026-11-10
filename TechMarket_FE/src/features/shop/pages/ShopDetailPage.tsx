import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Calendar, Loader2, MapPin, MessageCircle, Package, Phone, Settings, Star } from 'lucide-react';
import { useParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import Link from '@/components/ui/Link';
import { listingApi } from '@/features/listing/services/listingApi';
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import { reviewService } from '@/features/review/services/reviewService';
import { reviewQueryKeys } from '@/features/review/queryKeys';
import { formatProvinceAndWard, useProvinceDetails } from '@/features/address';
import {
  IdentityPublicListingGrid,
  IdentityPublicProfileCard,
  IdentityPublicProfileTabs,
  IdentityPublicReviewCard,
  type PublicListingCardData,
  type PublicReviewCardData,
} from '@/features/identity/components/IdentityPublicProfile';

interface ShopDetail {
  id: string;
  shopName: string;
  provinceCode?: string;
  districtCode?: string;
  wardCode?: string;
  addressDetail?: string;
  ownerFullName: string;
  avatarUrl: string;
  phone: string;
  bio: string;
  averageRating: number | null;
  totalReviews: number;
  totalProducts: number;
  createdAt: string;
}

interface PageData<T> {
  content: T[];
  page: number;
  totalElements: number;
  last: boolean;
}

const EMPTY_PAGE: PageData<never> = { content: [], page: 0, totalElements: 0, last: true };

const nextPageParam = <T,>(lastPage: PageData<T>) => (lastPage.last ? undefined : lastPage.page + 1);

export default function ShopStorefrontPage() {
  const { id: shopId = '' } = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const isOwnShop = user?.id === shopId;
  const directoryHref = '/shops';
  const shopQuery = useQuery({
    queryKey: shopQueryKeys.shop(shopId),
    enabled: Boolean(shopId),
    queryFn: async () => {
      const response = await shopService.getShop<ShopDetail>(shopId);
      return response.success ? response.data ?? null : null;
    },
  });
  const shop = shopQuery.data ?? null;
  const productsQuery = useInfiniteQuery({
    queryKey: shopQueryKeys.shopProducts(shopId, isOwnShop),
    enabled: Boolean(shopId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<PageData<PublicListingCardData>> => {
      if (isOwnShop) {
        // Chủ shop thấy cả tin đang bán và đã bán: lấy cùng một trang của hai trạng thái rồi gộp.
        const pages = await Promise.all(['ACTIVE', 'SOLD'].map(async (status) => {
          const params = new URLSearchParams({ listingScope: 'SHOP', status, page: String(pageParam), size: '20' });
          const response = await listingApi.getMyListings<PageData<PublicListingCardData>>(params, 'SHOP');
          return response.data ?? EMPTY_PAGE;
        }));
        const ownerProducts = pages.flatMap((page) => page.content);
        return {
          content: Array.from(new Map(ownerProducts.map((item) => [item.id, item])).values()),
          page: pageParam,
          totalElements: pages.reduce((total, page) => total + page.totalElements, 0),
          last: pages.every((page) => page.last),
        };
      }

      const params = new URLSearchParams({ sellerId: shopId, listingScope: 'SHOP', page: String(pageParam), size: '20' });
      const response = await listingApi.getListings<PageData<PublicListingCardData>>(params);
      return response.data ?? EMPTY_PAGE;
    },
    getNextPageParam: nextPageParam,
  });
  const reviewsQuery = useInfiniteQuery({
    queryKey: reviewQueryKeys.seller(shopId),
    enabled: Boolean(shopId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<PageData<PublicReviewCardData>> => {
      const response = await reviewService.getSellerReviews<PageData<PublicReviewCardData>>(shopId, 'SHOP', pageParam);
      return response.data ?? EMPTY_PAGE;
    },
    getNextPageParam: nextPageParam,
  });
  const shopLocationQuery = useProvinceDetails(shop?.provinceCode, Boolean(shop?.provinceCode));
  // Mã phường của địa chỉ cũ (còn cấp quận) không thuộc danh sách phường mới nên chỉ hiện tỉnh.
  const shopLocation = shopLocationQuery.province
    ? formatProvinceAndWard(shopLocationQuery.province, shop?.districtCode ? null : shop?.wardCode)
    : '';
  const products = productsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  const reviews = reviewsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  const productsTotal = productsQuery.data?.pages[0]?.totalElements ?? 0;
  const reviewsTotal = reviewsQuery.data?.pages[0]?.totalElements ?? 0;

  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const loadingShop = shopQuery.isPending;
  const loadingProducts = productsQuery.isPending;
  const loadingReviews = reviewsQuery.isPending;

  if (loadingShop) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
          Đang tải cửa hàng...
        </div>
      </main>
    );
  }

  const shopErrorStatus = shopQuery.error instanceof Error && 'status' in shopQuery.error
    ? shopQuery.error.status
    : undefined;
  if (shopQuery.isError && shopErrorStatus !== 404) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p role="alert" className="text-sm text-status-danger-strong">Không tải được thông tin cửa hàng.</p>
          <Button className="mt-5" variant="outline" onClick={() => void shopQuery.refetch()}>Thử lại</Button>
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
            href={directoryHref}
            className="mt-5 inline-flex rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-700"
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
        <IdentityPublicProfileCard
          headingId="shop-name"
          name={shop.shopName}
          avatarUrl={shop.avatarUrl}
          isVerified
          verificationLabel="Cửa hàng đã duyệt"
          subtitle={`Chủ gian hàng: ${shop.ownerFullName}`}
          metadata={
            <>
              <div className="flex items-center gap-1.5">
                <Star className="h-4 w-4 fill-status-rating-fill text-status-rating-fill" aria-hidden="true" />
                <dt className="sr-only">Đánh giá</dt>
                <dd>{shop.averageRating == null ? 'Chưa có đánh giá' : <>{shop.averageRating.toFixed(1)} <span className="text-slate-400">({shop.totalReviews} đánh giá)</span></>}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <Package className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <dt className="sr-only">Sản phẩm</dt>
                <dd>{shop.totalProducts} sản phẩm</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <dt className="sr-only">Khu vực</dt>
                <dd>{shopLocation || 'Toàn quốc'}</dd>
              </div>
              {shop.createdAt && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Tham gia</dt>
                  <dd>Tham gia {new Date(shop.createdAt).toLocaleDateString('vi-VN')}</dd>
                </div>
              )}
            </>
          }
          actions={user?.id === shop.id ? (
            <Link
              href="/shop/manage"
              aria-label="Chỉnh sửa hồ sơ cửa hàng"
              title="Chỉnh sửa hồ sơ cửa hàng"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </Link>
          ) : (
            <>
              <Link
                href={`/chat?sellerId=${shop.id}&scope=SHOP`}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-700 sm:flex-none"
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" />
                Nhắn tin
              </Link>
              {shop.phone && (
                <a
                  href={`tel:${shop.phone}`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
                >
                  <Phone className="h-4 w-4" aria-hidden="true" />
                  Gọi điện
                </a>
              )}
            </>
          )}
        >
          {shop.bio && <p className="mt-5 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600">{shop.bio}</p>}
          {shop.addressDetail && <p className="mt-4 flex items-start gap-2 text-sm text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0" /> {shop.addressDetail}{shopLocation ? `, ${shopLocation}` : ''}</p>}
        </IdentityPublicProfileCard>

        <IdentityPublicProfileTabs
          ariaLabel="Nội dung gian hàng"
          activeTab={activeTab === 'products' ? 'primary' : 'reviews'}
          onChange={(tab) => setActiveTab(tab === 'primary' ? 'products' : 'reviews')}
          primaryTabId="products-tab"
          primaryPanelId="products-panel"
          primaryLabel="Sản phẩm"
          primaryCount={productsTotal}
          reviewsTabId="reviews-tab"
          reviewsPanelId="reviews-panel"
          reviewsCount={reviewsTotal}
        />

        {activeTab === 'products' && (
          <section id="products-panel" role="tabpanel" aria-labelledby="products-tab">
            {loadingProducts ? (
              <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                Đang tải sản phẩm...
              </div>
            ) : (
              <>
                <IdentityPublicListingGrid listings={products} emptyMessage="Gian hàng chưa có sản phẩm." />
                {productsQuery.hasNextPage && (
                  <div className="mt-5 flex justify-center">
                    <Button variant="outline" disabled={productsQuery.isFetchingNextPage} onClick={() => void productsQuery.fetchNextPage()}>
                      {productsQuery.isFetchingNextPage ? 'Đang tải...' : 'Xem thêm sản phẩm'}
                    </Button>
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {activeTab === 'reviews' && (
          <section
            id="reviews-panel"
            role="tabpanel"
            aria-labelledby="reviews-tab"
            className={isOwnShop ? 'grid grid-cols-1 gap-5' : 'grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]'}
          >
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">Nhận xét từ người mua</h2>

              {loadingReviews ? (
                <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                  Đang tải nhận xét...
                </div>
              ) : reviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Chưa có nhận xét cho gian hàng này.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => <IdentityPublicReviewCard key={review.id} review={review} />)}
                  {reviewsQuery.hasNextPage && (
                    <div className="flex justify-center pt-2">
                      <Button variant="outline" disabled={reviewsQuery.isFetchingNextPage} onClick={() => void reviewsQuery.fetchNextPage()}>
                        {reviewsQuery.isFetchingNextPage ? 'Đang tải...' : 'Xem thêm nhận xét'}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!isOwnShop && (
              <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Đánh giá cửa hàng</h2>
                <p className="mt-3 text-sm text-slate-500">
                  Đánh giá được gửi từ đơn hàng đã hoàn tất.
                </p>
                <Link href="/my/orders?status=COMPLETED" className="mt-4 inline-flex font-medium text-cyan-700 hover:underline">
                  Đánh giá từ đơn đã mua
                </Link>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
