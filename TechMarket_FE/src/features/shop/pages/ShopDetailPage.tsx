import { useState } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Share2,
  Star,
  Store,
} from 'lucide-react';
import { useParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { message } from '@/components/ui/antd';
import Link from '@/components/ui/Link';
import { listingApi } from '@/features/listing/services/listingApi';
import { apiRequest } from '@/services/axiosClient';
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import { reviewService } from '@/features/review/services/reviewService';
import { reviewQueryKeys } from '@/features/review/queryKeys';
import { formatProvinceAndWard, useProvinceDetails } from '@/features/address';
import ReportModal from '@/features/report/components/ReportModal';
import {
  IdentityPublicListingGrid,
  IdentityPublicProfileCard,
  IdentityPublicProfileTabs,
  IdentityPublicReviewCard,
  IdentityPublicReviewSummary,
  type PublicListingCardData,
  type PublicReviewCardData,
  type PublicSoldItemData,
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

  const [activeTab, setActiveTab] = useState<'products' | 'reviews'>('products');
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [reportModalOpen, setReportModalOpen] = useState(false);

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
        const pages = await Promise.all(
          ['ACTIVE', 'SOLD'].map(async (status) => {
            const params = new URLSearchParams({
              listingScope: 'SHOP',
              status,
              page: String(pageParam),
              size: '20',
            });
            const response = await listingApi.getMyListings<PageData<PublicListingCardData>>(
              params,
              'SHOP',
            );
            return response.data ?? EMPTY_PAGE;
          }),
        );
        const ownerProducts = pages.flatMap((page) => page.content);
        return {
          content: Array.from(new Map(ownerProducts.map((item) => [item.id, item])).values()),
          page: pageParam,
          totalElements: pages.reduce((total, page) => total + page.totalElements, 0),
          last: pages.every((page) => page.last),
        };
      }

      const params = new URLSearchParams({
        sellerId: shopId,
        listingScope: 'SHOP',
        includeSold: 'true',
        page: String(pageParam),
        size: '40',
      });
      const response = await listingApi.getListings<PageData<PublicListingCardData>>(params);
      return response.data ?? EMPTY_PAGE;
    },
    getNextPageParam: nextPageParam,
  });

  const soldItemsQuery = useQuery({
    queryKey: ['public-sold-items', shopId, 'SHOP'],
    enabled: Boolean(shopId),
    queryFn: async () => {
      const response = await apiRequest<PublicSoldItemData[]>({
        url: `/orders/public/seller/${shopId}/sold`,
        params: { scope: 'SHOP' },
      });
      return response.success ? (response.data ?? []) : [];
    },
  });

  const reviewsQuery = useInfiniteQuery({
    queryKey: reviewQueryKeys.seller(shopId),
    enabled: Boolean(shopId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }): Promise<PageData<PublicReviewCardData>> => {
      const response = await reviewService.getSellerReviews<PageData<PublicReviewCardData>>(
        shopId,
        'SHOP',
        pageParam,
      );
      return response.data ?? EMPTY_PAGE;
    },
    getNextPageParam: nextPageParam,
  });

  const shopLocationQuery = useProvinceDetails(shop?.provinceCode, Boolean(shop?.provinceCode));
  const shopLocation = shopLocationQuery.province
    ? formatProvinceAndWard(shopLocationQuery.province, shop?.districtCode ? null : shop?.wardCode)
    : '';
  const products = productsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  const reviews = reviewsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  const productsTotal = productsQuery.data?.pages[0]?.totalElements ?? 0;
  const reviewsTotal = reviewsQuery.data?.pages[0]?.totalElements ?? 0;
  const visibleReviews =
    selectedStar === null
      ? reviews
      : reviews.filter((r) => Math.round(r.rating) === selectedStar);

  const handleShareShop = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      message.success('Đã sao chép liên kết gian hàng!');
    } catch {
      message.info('Bạn có thể sao chép trực tiếp đường dẫn trên thanh địa chỉ.');
    }
  };

  if (shopQuery.isPending) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
        <div className="flex items-center gap-2 text-sm text-slate-600" role="status">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
          Đang tải cửa hàng...
        </div>
      </main>
    );
  }

  const shopErrorStatus =
    shopQuery.error instanceof Error && 'status' in shopQuery.error
      ? shopQuery.error.status
      : undefined;
  if (shopQuery.isError && shopErrorStatus !== 404) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p role="alert" className="text-sm text-status-danger-strong">
            Không tải được thông tin cửa hàng.
          </p>
          <Button className="mt-5" variant="outline" onClick={() => void shopQuery.refetch()}>
            Thử lại
          </Button>
        </div>
      </main>
    );
  }

  if (!shop) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-slate-700">
            Gian hàng không tồn tại hoặc đã ngừng hoạt động.
          </p>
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

  const fullShopAddress = [shop.addressDetail, shopLocation].filter(Boolean).join(', ');
  const mapsQueryUrl = fullShopAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fullShopAddress)}`
    : null;

  return (
    <main className="marketplace-container pb-12 pt-4 text-slate-900">
      <div className="space-y-6">
        <IdentityPublicProfileCard
          headingId="shop-name"
          variant="shop"
          name={shop.shopName}
          avatarUrl={shop.avatarUrl}
          avatarFallback={<Store className="h-9 w-9" aria-hidden="true" />}
          isVerified
          verificationLabel="Cửa hàng đã duyệt"
          subtitle={
            <span>
              Chủ gian hàng:{' '}
              <Link href={`/users/${shop.id}`} className="font-medium text-slate-700 hover:text-cyan-700 hover:underline">
                {shop.ownerFullName}
              </Link>
            </span>
          }
          stats={[
            {
              label: 'Đánh giá gian hàng',
              icon: <Star className="h-3.5 w-3.5 fill-status-rating-fill text-status-rating-fill" aria-hidden="true" />,
              onClick: () => setActiveTab('reviews'),
              value:
                shop.averageRating == null ? (
                  'Chưa có đánh giá'
                ) : (
                  <>
                    {shop.averageRating.toFixed(1)}{' '}
                    <span className="font-normal text-slate-400">({shop.totalReviews})</span>
                  </>
                ),
            },
            {
              label: 'Sản phẩm đang bán',
              icon: <Package className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />,
              onClick: () => setActiveTab('products'),
              value: `${shop.totalProducts} sản phẩm`,
            },
            {
              label: 'Đã bán thành công',
              icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />,
              value: `${(soldItemsQuery.data ?? []).reduce((sum, item) => sum + (item.quantity || 1), 0)} sản phẩm`,
            },
            {
              label: 'Hoạt động từ',
              icon: <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />,
              value: shop.createdAt
                ? new Date(shop.createdAt).toLocaleDateString('vi-VN')
                : 'Đang hoạt động',
            },
          ]}
          footer={
            <IdentityPublicProfileTabs
              ariaLabel="Nội dung gian hàng"
              activeTab={activeTab === 'products' ? 'primary' : 'reviews'}
              onChange={(tab) =>
                setActiveTab(tab === 'primary' ? 'products' : 'reviews')
              }
              primaryTabId="products-tab"
              primaryPanelId="products-panel"
              primaryLabel="Sản phẩm"
              primaryCount={productsTotal}
              reviewsTabId="reviews-tab"
              reviewsPanelId="reviews-panel"
              reviewsCount={reviewsTotal}
            />
          }
          actions={
            isOwnShop ? (
              <button
                type="button"
                onClick={() => void handleShareShop()}
                title="Sao chép liên kết gian hàng"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                Chia sẻ
              </button>
            ) : (
              <>
                <Link
                  href={`/chat?sellerId=${shop.id}&scope=SHOP`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Nhắn tin Shop
                </Link>
                {shop.phone && (
                  <a
                    href={`tel:${shop.phone}`}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    {shop.phone}
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void handleShareShop()}
                  title="Chia sẻ gian hàng"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  title="Báo cáo cửa hàng vi phạm"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Báo cáo
                </button>
              </>
            )
          }
        >
          {(shop.bio || fullShopAddress || shop.phone) && (
            <div className="mt-5 grid gap-5 border-t border-slate-100 pt-4 text-sm sm:grid-cols-2">
              {shop.bio && (
                <div>
                  <p className="text-xs font-semibold text-slate-500">Giới thiệu gian hàng</p>
                  <p className="mt-1 whitespace-pre-line leading-6 text-slate-700">{shop.bio}</p>
                </div>
              )}
              {(fullShopAddress || shop.phone) && (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-500">Liên hệ & Địa chỉ cửa hàng</p>
                  {shop.phone && (
                    <a
                      href={`tel:${shop.phone}`}
                      className="flex w-fit items-center gap-1.5 font-medium text-slate-800 hover:text-slate-950 hover:underline"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      <span>{shop.phone}</span>
                    </a>
                  )}
                  {fullShopAddress && (
                    <div>
                      <p className="flex items-start gap-1.5 leading-6 text-slate-700">
                        <MapPin className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span>{fullShopAddress}</span>
                      </p>
                      {mapsQueryUrl && (
                        <a
                          href={mapsQueryUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-700 underline underline-offset-2 hover:text-slate-900"
                        >
                          Mở trên Google Maps
                          <ExternalLink className="h-3 w-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </IdentityPublicProfileCard>

        {activeTab === 'products' && (
          <section id="products-panel" role="tabpanel" aria-labelledby="products-tab">
            {productsQuery.isPending ? (
              <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                Đang tải sản phẩm...
              </div>
            ) : (
              <>
                <IdentityPublicListingGrid
                  listings={products}
                  soldLabel="Hết hàng"
                  searchPlaceholder="Tìm sản phẩm theo tên, danh mục, cấu hình..."
                  emptyMessage={
                    isOwnShop
                      ? 'Gian hàng của bạn chưa có sản phẩm nào. Hãy bấm "+ Đăng tin" ở thanh trên để bắt đầu bán.'
                      : 'Gian hàng chưa có sản phẩm.'
                  }
                />
                {productsQuery.hasNextPage && (
                  <div className="mt-5 flex justify-center">
                    <Button
                      variant="outline"
                      disabled={productsQuery.isFetchingNextPage}
                      onClick={() => void productsQuery.fetchNextPage()}
                    >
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
            className={
              isOwnShop
                ? 'space-y-4'
                : 'grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]'
            }
          >
            <div className="space-y-4">
              <IdentityPublicReviewSummary
                reviews={reviews}
                averageRating={shop.averageRating}
                totalReviews={reviewsTotal}
                selectedStar={selectedStar}
                onSelectStar={setSelectedStar}
              />

              {reviewsQuery.isPending ? (
                <div className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                  Đang tải nhận xét...
                </div>
              ) : visibleReviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  {selectedStar !== null
                    ? `Chưa có nhận xét ${selectedStar} sao.`
                    : 'Chưa có nhận xét cho gian hàng này.'}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleReviews.map((review) => (
                    <IdentityPublicReviewCard key={review.id} review={review} />
                  ))}
                  {reviewsQuery.hasNextPage && (
                    <div className="flex justify-center pt-2">
                      <Button
                        variant="outline"
                        disabled={reviewsQuery.isFetchingNextPage}
                        onClick={() => void reviewsQuery.fetchNextPage()}
                      >
                        {reviewsQuery.isFetchingNextPage ? 'Đang tải...' : 'Xem thêm nhận xét'}
                      </Button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {!isOwnShop && (
              <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-base font-semibold text-slate-900">Đánh giá cửa hàng</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Để đảm bảo đánh giá xác thực, bạn có thể gửi nhận xét sau khi đơn hàng mua từ gian hàng này hoàn tất.
                </p>
                <Link
                  href="/my/orders?status=COMPLETED"
                  className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:underline"
                >
                  Đánh giá từ đơn đã mua
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        )}
      </div>

      {!isOwnShop && (
        <ReportModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          target={{
            type: 'shop',
            sellerId: shop.id,
            title: shop.shopName,
            subtitle: `Chủ cửa hàng: ${shop.ownerFullName}`,
            imageUrl: shop.avatarUrl,
          }}
        />
      )}
    </main>
  );
}
