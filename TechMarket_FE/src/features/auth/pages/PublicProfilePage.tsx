import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  Share2,
  Star,
  UserRound,
} from "lucide-react";
import Link from "@/components/ui/Link";
import { message } from "@/components/ui/antd";
import { useParams } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { authApi } from "@/features/auth/services/authApi";
import { authQueryKeys } from "@/features/auth/queryKeys";
import EditProfileModal from "@/features/auth/components/EditProfileModal";
import ReportModal from "@/features/report/components/ReportModal";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { listingApi } from "@/features/listing/services/listingApi";
import { apiRequest } from "@/services/axiosClient";
import { reviewService } from "@/features/review/services/reviewService";
import SellerRatingSummary from "@/features/review/components/SellerRatingSummary";
import { reviewQueryKeys } from "@/features/review/queryKeys";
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
} from "@/features/identity/components/IdentityPublicProfile";

interface PublicProfile {
  id: string;
  fullName: string;
  avatarUrl?: string;
  city?: string;
  district?: string;
  bio?: string;
  createdAt?: string;
}

interface PagedData<T> {
  content: T[];
  totalElements?: number;
}

export default function PublicProfilePage() {
  const { id = "" } = useParams<{ id: string }>();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const scope = useActiveIdentityStore((state) => state.scope);
  const isShop = scope === "SHOP";
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const isOwnProfile = isAuthenticated && user?.id === id;

  const [activeTab, setActiveTab] = useState<"listings" | "sold" | "reviews">("listings");
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [reportModalOpen, setReportModalOpen] = useState(false);

  const profileQuery = useQuery({
    queryKey: authQueryKeys.publicProfile(id),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await authApi.getPublicProfile<PublicProfile>(id);
      return response.data ?? null;
    },
  });
  const profile = profileQuery.data ?? null;

  const listingsQuery = useQuery({
    queryKey: ["public-personal-listings", id, isOwnProfile],
    enabled: Boolean(profile),
    queryFn: async () => {
      if (isOwnProfile) {
        const responses = await Promise.all(
          (["ACTIVE", "SOLD"] as const).map((status) => {
            const params = new URLSearchParams({
              page: "0",
              size: "20",
              status,
              listingScope: "PERSONAL",
            });
            return listingApi.getMyListings<PagedData<PublicListingCardData>>(
              params,
              "PERSONAL",
            );
          }),
        );
        const listings = responses.flatMap((response) =>
          response.success ? response.data?.content ?? [] : [],
        );
        return Array.from(new Map(listings.map((listing) => [listing.id, listing])).values());
      }

      const params = new URLSearchParams({
        page: "0",
        size: "50",
        sellerId: id,
        listingScope: "PERSONAL",
        includeSold: "true",
      });
      const response = await listingApi.getListings<PagedData<PublicListingCardData>>(params);
      return response.success ? response.data?.content ?? [] : [];
    },
  });

  const soldItemsQuery = useQuery({
    queryKey: ["public-sold-items", id, "PERSONAL"],
    enabled: Boolean(profile),
    queryFn: async () => {
      const response = await apiRequest<PublicSoldItemData[]>({
        url: `/orders/public/seller/${id}/sold`,
        params: { scope: "PERSONAL" },
      });
      return response.success ? (response.data ?? []) : [];
    },
  });

  const reviewsQuery = useQuery({
    queryKey: reviewQueryKeys.seller(id, "PERSONAL"),
    enabled: Boolean(profile),
    queryFn: async () => {
      const response = await reviewService.getSellerReviews<PagedData<PublicReviewCardData>>(
        id,
        "PERSONAL",
      );
      return response.success
        ? response.data ?? { content: [], totalElements: 0 }
        : { content: [], totalElements: 0 };
    },
  });

  const listings = listingsQuery.data ?? [];
  const soldItems = soldItemsQuery.data ?? [];
  const activeListingCount = listings.filter((item) => item.status !== "SOLD").length;
  const soldListingCount =
    soldItems.length > 0
      ? soldItems.reduce((sum, item) => sum + (item.quantity || 1), 0)
      : listings.filter((item) => item.status === "SOLD").length;
  const reviews = reviewsQuery.data?.content ?? [];
  const reviewCount = reviewsQuery.data?.totalElements ?? reviews.length;
  const visibleReviews =
    selectedStar === null
      ? reviews
      : reviews.filter((r) => Math.round(r.rating) === selectedStar);

  const handleShareProfile = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      message.success("Đã sao chép liên kết trang cá nhân!");
    } catch {
      message.info("Bạn có thể sao chép trực tiếp đường dẫn trên thanh địa chỉ.");
    }
  };

  if (profileQuery.isPending) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
        Đang tải hồ sơ...
      </main>
    );
  }

  if (!profile) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 text-center text-sm text-slate-600">
        Không tìm thấy hồ sơ người dùng.
      </main>
    );
  }

  const areaText =
    [profile.district, profile.city].filter(Boolean).join(", ") || "Chưa cập nhật";

  return (
    <main className="marketplace-container pb-12 pt-4 text-slate-900">
      <div className="space-y-6">
        <IdentityPublicProfileCard
          headingId="profile-name"
          variant="personal"
          name={profile.fullName}
          avatarUrl={profile.avatarUrl}
          avatarFallback={<UserRound className="h-9 w-9" aria-hidden="true" />}
          subtitle={isOwnProfile ? "Trang cá nhân của bạn" : "Thành viên TechMarket"}
          stats={[
            {
              label: "Đánh giá uy tín",
              icon: <Star className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />,
              onClick: () => setActiveTab("reviews"),
              value: <SellerRatingSummary sellerId={profile.id} scope="PERSONAL" />,
            },
            {
              label: "Tin đang bán",
              icon: <Package className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />,
              onClick: () => setActiveTab("listings"),
              value: `${activeListingCount} sản phẩm`,
            },
            {
              label: "Đã bán thành công",
              icon: <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />,
              onClick: () => setActiveTab("sold"),
              value: `${soldListingCount} sản phẩm`,
            },
            {
              label: "Khu vực · Tham gia",
              icon: <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />,
              value: `${areaText}${
                profile.createdAt
                  ? ` · ${new Date(profile.createdAt).toLocaleDateString("vi-VN")}`
                  : ""
              }`,
            },
          ]}
          actions={
            isOwnProfile ? (
              <>
                <Link
                  href="/listings/create"
                  onClick={() => {
                    if (isShop) setScope("PERSONAL");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Đăng tin
                </Link>
                <button
                  type="button"
                  onClick={() => setEditModalOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  Chỉnh sửa hồ sơ
                </button>
                <Link
                  href="/my/listings?scope=PERSONAL"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Package className="h-3.5 w-3.5" aria-hidden="true" />
                  Quản lý tin
                </Link>
                <button
                  type="button"
                  onClick={() => void handleShareProfile()}
                  title="Sao chép liên kết trang cá nhân"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : (
              <>
                <Link
                  href={`/chat?sellerId=${profile.id}&scope=PERSONAL`}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                >
                  <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  Nhắn tin
                </Link>
                <button
                  type="button"
                  onClick={() => void handleShareProfile()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Chia sẻ
                </button>
                <button
                  type="button"
                  onClick={() => setReportModalOpen(true)}
                  title="Báo cáo người dùng vi phạm"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                >
                  <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                  Báo cáo
                </button>
              </>
            )
          }
        >
          {profile.bio && (
            <div className="mt-5 border-t border-slate-100 pt-4 text-sm leading-6 text-slate-700">
              <p className="text-xs font-semibold text-slate-500">Giới thiệu</p>
              <p className="mt-1 whitespace-pre-line">{profile.bio}</p>
            </div>
          )}
        </IdentityPublicProfileCard>

        <IdentityPublicProfileTabs
          ariaLabel="Nội dung cá nhân"
          activeTab={
            activeTab === "listings"
              ? "primary"
              : activeTab === "sold"
                ? "sold"
                : "reviews"
          }
          onChange={(tab) =>
            setActiveTab(
              tab === "primary"
                ? "listings"
                : tab === "sold"
                  ? "sold"
                  : "reviews",
            )
          }
          primaryTabId="listings-tab"
          primaryPanelId="listings-panel"
          primaryLabel="Tin đăng"
          primaryCount={listings.length}
          soldTabId="sold-tab"
          soldPanelId="sold-panel"
          soldLabel="Đã bán"
          soldCount={soldListingCount}
          reviewsTabId="reviews-tab"
          reviewsPanelId="reviews-panel"
          reviewsCount={reviewCount}
        />

        {activeTab === "listings" && (
          <section
            id="listings-panel"
            role="tabpanel"
            aria-labelledby="listings-tab"
          >
            {listingsQuery.isPending ? (
              <div
                className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500"
                role="status"
              >
                <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                Đang tải tin đăng...
              </div>
            ) : listingsQuery.isError ? (
              <div
                className="rounded-2xl border border-status-danger-border bg-status-danger-soft p-5 text-sm text-status-danger-strong"
                role="alert"
              >
                <p>Không tải được tin đăng cá nhân.</p>
                <button
                  type="button"
                  onClick={() => void listingsQuery.refetch()}
                  className="mt-3 rounded-lg border border-status-danger-border px-3 py-2 font-medium"
                >
                  Thử lại
                </button>
              </div>
            ) : (
              <IdentityPublicListingGrid
                listings={listings}
                soldLabel="Đã bán"
                searchPlaceholder="Tìm sản phẩm theo tên, danh mục, cấu hình..."
                emptyMessage={
                  isOwnProfile
                    ? "Bạn chưa có tin đăng cá nhân nào."
                    : "Người dùng chưa có tin đăng cá nhân."
                }
              />
            )}
          </section>
        )}

        {activeTab === "sold" && (
          <section
            id="sold-panel"
            role="tabpanel"
            aria-labelledby="sold-tab"
          >
            {soldItemsQuery.isPending ? (
              <div
                className="flex min-h-40 items-center justify-center gap-2 text-sm text-slate-500"
                role="status"
              >
                <Loader2 className="h-5 w-5 animate-spin text-slate-600" aria-hidden="true" />
                Đang tải danh sách sản phẩm đã bán...
              </div>
            ) : (
              <IdentityPublicSoldGrid
                items={soldItems}
                emptyMessage="Người bán này chưa có đơn hàng hoàn tất nào."
              />
            )}
          </section>
        )}

        {activeTab === "reviews" && (
          <section
            id="reviews-panel"
            role="tabpanel"
            aria-labelledby="reviews-tab"
            className={
              isOwnProfile
                ? "space-y-4"
                : "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"
            }
          >
            <div className="space-y-4">
              <IdentityPublicReviewSummary
                reviews={reviews}
                totalReviews={reviewCount}
                selectedStar={selectedStar}
                onSelectStar={setSelectedStar}
              />

              {reviewsQuery.isPending ? (
                <div
                  className="flex min-h-32 items-center justify-center gap-2 text-sm text-slate-500"
                  role="status"
                >
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-600" aria-hidden="true" />
                  Đang tải đánh giá...
                </div>
              ) : reviewsQuery.isError ? (
                <div
                  className="rounded-2xl border border-status-danger-border bg-status-danger-soft p-5 text-sm text-status-danger-strong"
                  role="alert"
                >
                  <p>Không tải được đánh giá.</p>
                  <button
                    type="button"
                    onClick={() => void reviewsQuery.refetch()}
                    className="mt-3 rounded-lg border border-status-danger-border px-3 py-2 font-medium"
                  >
                    Thử lại
                  </button>
                </div>
              ) : visibleReviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  {selectedStar !== null
                    ? `Chưa có đánh giá ${selectedStar} sao.`
                    : "Chưa có đánh giá cho hồ sơ này."}
                </div>
              ) : (
                <div className="space-y-3">
                  {visibleReviews.map((review) => (
                    <IdentityPublicReviewCard key={review.id} review={review} />
                  ))}
                </div>
              )}
            </div>

            {!isOwnProfile && (
              <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                <h2 className="text-base font-semibold text-slate-900">
                  Đánh giá người bán
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Để đảm bảo minh bạch, bạn chỉ có thể gửi đánh giá từ đơn hàng đã mua và hoàn tất.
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

      <EditProfileModal
        open={editModalOpen}
        onClose={() => setEditModalOpen(false)}
      />

      {!isOwnProfile && (
        <ReportModal
          open={reportModalOpen}
          onClose={() => setReportModalOpen(false)}
          target={{
            type: "shop",
            sellerId: profile.id,
            title: profile.fullName,
            subtitle: "Thành viên cá nhân TechMarket",
            imageUrl: profile.avatarUrl,
          }}
        />
      )}
    </main>
  );
}
