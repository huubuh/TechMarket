import { type ChangeEvent, useEffect, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  Share2,
  Star,
  Store,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useParams } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { useActiveIdentityStore } from '@/features/identity/activeIdentityStore';
import { Button } from '@/components/ui/button';
import { Button as AntButton, Input, Modal, message } from '@/components/ui/antd';
import Link from '@/components/ui/Link';
import { listingApi } from '@/features/listing/services/listingApi';
import { apiRequest } from '@/services/axiosClient';
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import type { ShopData, ShopUpdatePayload } from '@/features/shop/types';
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
  IdentityPublicSoldGrid,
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
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const isOwnShop = user?.id === shopId;
  const directoryHref = '/shops';

  const [activeTab, setActiveTab] = useState<'products' | 'sold' | 'reviews'>('products');
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  // Quick edit shop form state
  const [shopNameDraft, setShopNameDraft] = useState('');
  const [contactPhoneDraft, setContactPhoneDraft] = useState('');
  const [addressDetailDraft, setAddressDetailDraft] = useState('');
  const [descDraft, setDescDraft] = useState('');
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const shopQuery = useQuery({
    queryKey: shopQueryKeys.shop(shopId),
    enabled: Boolean(shopId),
    queryFn: async () => {
      const response = await shopService.getShop<ShopDetail>(shopId);
      return response.success ? response.data ?? null : null;
    },
  });
  const shop = shopQuery.data ?? null;

  const myShopQuery = useQuery({
    queryKey: ['my-shop-quick-edit', user?.id ?? 'anonymous'],
    enabled: Boolean(isOwnShop && editModalOpen),
    queryFn: async () => {
      const response = await shopService.getMyShop<ShopData>();
      return response.data ?? null;
    },
  });

  useEffect(() => {
    if (!editModalOpen) return;
    const src = myShopQuery.data;
    if (src) {
      setShopNameDraft(src.shopName || '');
      setContactPhoneDraft(src.contactPhone || src.phone || '');
      setAddressDetailDraft(src.addressDetail || '');
      setDescDraft(src.description || src.bio || '');
      setAvatarFile(null);
      setAvatarPreview(src.avatarUrl || null);
    } else if (shop) {
      setShopNameDraft(shop.shopName || '');
      setContactPhoneDraft(shop.phone || '');
      setAddressDetailDraft(shop.addressDetail || '');
      setDescDraft(shop.bio || '');
      setAvatarFile(null);
      setAvatarPreview(shop.avatarUrl || null);
    }
  }, [editModalOpen, myShopQuery.data, shop]);

  useEffect(() => {
    if (!avatarFile) return;
    const url = URL.createObjectURL(avatarFile);
    setAvatarPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatarFile]);

  const updateShopMutation = useMutation({
    mutationFn: async () => {
      const existing = myShopQuery.data;
      const provinceCode = existing?.provinceCode ?? shop?.provinceCode ?? '';
      const wardCode = existing?.wardCode ?? shop?.wardCode ?? '';
      if (!provinceCode || !wardCode) {
        throw new Error('Vui lòng cập nhật đầy đủ Tỉnh/Phường trong phần Cài đặt nâng cao.');
      }
      const payload: ShopUpdatePayload = {
        shopName: shopNameDraft.trim(),
        description: descDraft.trim(),
        provinceCode,
        districtCode: existing?.districtCode ?? shop?.districtCode ?? '',
        wardCode,
        addressDetail: addressDetailDraft.trim(),
        contactPhone: contactPhoneDraft.trim(),
      };
      const response = await shopService.updateMyShop<ShopData>(payload, avatarFile);
      if (!response.success || !response.data) {
        throw new Error(response.message || 'Không thể cập nhật thông tin cửa hàng.');
      }
      return response.data;
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: shopQueryKeys.shop(shopId) }),
        queryClient.invalidateQueries({ queryKey: shopQueryKeys.shops() }),
        queryClient.invalidateQueries({ queryKey: ['my-shop-quick-edit'] }),
      ]);
      message.success('Đã cập nhật hồ sơ cửa hàng!');
      setEditModalOpen(false);
    },
    onError: (err) => {
      setEditError(err instanceof Error ? err.message : 'Cập nhật cửa hàng thất bại.');
    },
  });

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setEditError('Vui lòng chọn tệp hình ảnh (JPG, PNG, WebP).');
      return;
    }
    setAvatarFile(file);
    setEditError(null);
  };

  const handleSaveQuickShop = () => {
    if (!shopNameDraft.trim() || !addressDetailDraft.trim()) {
      setEditError('Tên cửa hàng và địa chỉ chi tiết không được để trống.');
      return;
    }
    if (!/^[0-9+() .-]{8,30}$/.test(contactPhoneDraft.trim())) {
      setEditError('Số điện thoại liên hệ không hợp lệ.');
      return;
    }
    setEditError(null);
    updateShopMutation.mutate();
  };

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
              onClick: () => setActiveTab('sold'),
              value: `${(soldItemsQuery.data ?? []).reduce((sum, item) => sum + (item.quantity || 1), 0)} sản phẩm`,
            },
            {
              label: 'Khu vực · Hoạt động',
              icon: <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />,
              value: `${shopLocation || 'Toàn quốc'}${
                shop.createdAt
                  ? ` · ${new Date(shop.createdAt).toLocaleDateString('vi-VN')}`
                  : ''
              }`,
            },
          ]}
          actions={
            isOwnShop ? (
              <>
                <Link
                  href="/seller-center/listings/create"
                  onClick={() => setScope('SHOP')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Đăng sản phẩm
                </Link>
                <Link
                  href="/seller-center"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-lavender-200 bg-lavender-100/70 px-3.5 py-2 text-xs font-semibold text-lavender-900 transition hover:bg-lavender-100"
                >
                  <Store className="h-3.5 w-3.5" aria-hidden="true" />
                  Kênh Cửa hàng
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setEditError(null);
                    setEditModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Chỉnh sửa
                </button>
                <button
                  type="button"
                  onClick={() => void handleShareShop()}
                  title="Sao chép liên kết gian hàng"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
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

        <IdentityPublicProfileTabs
          ariaLabel="Nội dung gian hàng"
          activeTab={
            activeTab === 'products'
              ? 'primary'
              : activeTab === 'sold'
                ? 'sold'
                : 'reviews'
          }
          onChange={(tab) =>
            setActiveTab(
              tab === 'primary'
                ? 'products'
                : tab === 'sold'
                  ? 'sold'
                  : 'reviews',
            )
          }
          primaryTabId="products-tab"
          primaryPanelId="products-panel"
          primaryLabel="Sản phẩm"
          primaryCount={productsTotal}
          soldTabId="shop-sold-tab"
          soldPanelId="shop-sold-panel"
          soldLabel="Đã bán"
          soldCount={(soldItemsQuery.data ?? []).reduce((sum, item) => sum + (item.quantity || 1), 0)}
          reviewsTabId="reviews-tab"
          reviewsPanelId="reviews-panel"
          reviewsCount={reviewsTotal}
        />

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
                      ? 'Gian hàng của bạn chưa có sản phẩm nào. Hãy bấm Đăng sản phẩm để bắt đầu bán.'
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

        {activeTab === 'sold' && (
          <section id="shop-sold-panel" role="tabpanel" aria-labelledby="shop-sold-tab">
            {soldItemsQuery.isPending ? (
              <div className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500" role="status">
                <Loader2 className="h-5 w-5 animate-spin text-slate-600" aria-hidden="true" />
                Đang tải lịch sử sản phẩm đã bán...
              </div>
            ) : (
              <IdentityPublicSoldGrid
                items={soldItemsQuery.data ?? []}
                emptyMessage="Gian hàng này chưa có đơn hàng hoàn tất nào."
              />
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

      {/* Modal Chỉnh sửa nhanh cửa hàng tại chỗ */}
      <Modal
        open={editModalOpen}
        centered
        width={540}
        title="Chỉnh sửa thông tin cửa hàng"
        okText="Lưu thay đổi"
        cancelText="Hủy"
        confirmLoading={updateShopMutation.isPending}
        okButtonProps={{ disabled: myShopQuery.isPending }}
        cancelButtonProps={{ disabled: updateShopMutation.isPending }}
        onCancel={() => {
          if (!updateShopMutation.isPending) setEditModalOpen(false);
        }}
        onOk={handleSaveQuickShop}
      >
        {myShopQuery.isPending ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Đang tải thông tin cửa hàng...
          </div>
        ) : (
          <div className="space-y-4 pt-2 text-sm">
            <div className="flex items-center gap-4">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-cyan-50 text-cyan-700">
                {avatarPreview ? (
                  <img src={avatarPreview} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Store className="h-7 w-7" />
                )}
              </div>
              <div className="space-y-1.5">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                  <Camera className="h-3.5 w-3.5" />
                  Đổi ảnh đại diện shop
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleAvatarChange}
                  />
                </label>
                <p className="text-[11px] text-slate-400">JPG, PNG hoặc WebP tối đa 5MB.</p>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="quick-shop-name" className="block font-medium text-slate-700">
                Tên cửa hàng *
              </label>
              <Input
                id="quick-shop-name"
                value={shopNameDraft}
                onChange={(e) => {
                  setShopNameDraft(e.target.value);
                  setEditError(null);
                }}
                maxLength={100}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="quick-shop-phone" className="block font-medium text-slate-700">
                Số điện thoại liên hệ *
              </label>
              <Input
                id="quick-shop-phone"
                value={contactPhoneDraft}
                onChange={(e) => {
                  setContactPhoneDraft(e.target.value);
                  setEditError(null);
                }}
                maxLength={30}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="quick-shop-address" className="block font-medium text-slate-700">
                Địa chỉ chi tiết (số nhà, tên đường) *
              </label>
              <Input
                id="quick-shop-address"
                value={addressDetailDraft}
                onChange={(e) => {
                  setAddressDetailDraft(e.target.value);
                  setEditError(null);
                }}
                maxLength={255}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="quick-shop-desc" className="block font-medium text-slate-700">
                Mô tả gian hàng
              </label>
              <Input.TextArea
                id="quick-shop-desc"
                rows={3}
                maxLength={500}
                showCount
                value={descDraft}
                placeholder="Giới thiệu chuyên môn, giờ mở cửa, chính sách bảo hành của gian hàng..."
                onChange={(e) => setDescDraft(e.target.value)}
              />
            </div>

            {editError && (
              <p role="alert" className="text-xs text-status-danger-strong">
                {editError}
              </p>
            )}

            <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
              <span>Cần thay đổi Tỉnh/Thành phố hoặc Phường/Xã?</span>
              <AntButton
                type="link"
                size="small"
                onClick={() => {
                  setEditModalOpen(false);
                  setScope('SHOP');
                  navigate('/seller-center/profile');
                }}
              >
                Cài đặt nâng cao →
              </AntButton>
            </div>
          </div>
        )}
      </Modal>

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
