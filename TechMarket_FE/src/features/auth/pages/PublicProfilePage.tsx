import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Calendar,
  Loader2,
  MapPin,
  MessageCircle,
  Settings,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Link from "@/components/ui/Link";
import { useParams } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { authApi } from "@/features/auth/services/authApi";
import { authQueryKeys } from "@/features/auth/queryKeys";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { listingApi } from "@/features/listing/services/listingApi";
import { reviewService } from "@/features/review/services/reviewService";
import SellerRatingSummary from "@/features/review/components/SellerRatingSummary";
import { reviewQueryKeys } from "@/features/review/queryKeys";
import {
  IdentityPublicListingGrid,
  IdentityPublicProfileCard,
  IdentityPublicProfileTabs,
  IdentityPublicReviewCard,
  type PublicListingCardData,
  type PublicReviewCardData,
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
  const navigate = useNavigate();
  const isOwnProfile = isAuthenticated && user?.id === id;
  const [activeTab, setActiveTab] = useState<"listings" | "reviews">("listings");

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
        size: "20",
        sellerId: id,
        listingScope: "PERSONAL",
      });
      const response = await listingApi.getListings<PagedData<PublicListingCardData>>(params);
      return response.success ? response.data?.content ?? [] : [];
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
  const reviews = reviewsQuery.data?.content ?? [];
  const reviewCount = reviewsQuery.data?.totalElements ?? reviews.length;

  const handleEditProfile = () => {
    if (isShop) setScope("PERSONAL");
    navigate("/profile");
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

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="mx-auto max-w-[900px] space-y-6">
        <IdentityPublicProfileCard
          headingId="profile-name"
          name={profile.fullName}
          avatarUrl={profile.avatarUrl}
          avatarFallback={<UserRound className="h-8 w-8" aria-hidden="true" />}
          subtitle="Thành viên"
          metadata={
            <>
              <div className="flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                <dt className="sr-only">Khu vực</dt>
                <dd>{[profile.city, profile.district].filter(Boolean).join(", ") || "Chưa cập nhật khu vực"}</dd>
              </div>
              <div className="flex items-center">
                <dt className="sr-only">Đánh giá</dt>
                <dd><SellerRatingSummary sellerId={profile.id} scope="PERSONAL" /></dd>
              </div>
              {profile.createdAt && (
                <div className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <dt className="sr-only">Tham gia</dt>
                  <dd>Tham gia {new Date(profile.createdAt).toLocaleDateString("vi-VN")}</dd>
                </div>
              )}
            </>
          }
          actions={isOwnProfile ? (
            <button
              type="button"
              onClick={handleEditProfile}
              aria-label="Hồ sơ"
              title="Hồ sơ"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
            >
              <Settings className="h-5 w-5" aria-hidden="true" />
            </button>
          ) : (
            <Link
              href={`/chat?sellerId=${profile.id}&scope=PERSONAL`}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-cyan-700"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              Nhắn tin
            </Link>
          )}
        >
          {profile.bio && (
            <p className="mt-5 border-t border-slate-100 pt-5 text-sm leading-6 text-slate-600">
              {profile.bio}
            </p>
          )}
        </IdentityPublicProfileCard>

        <IdentityPublicProfileTabs
          ariaLabel="Nội dung cá nhân"
          activeTab={activeTab === "listings" ? "primary" : "reviews"}
          onChange={(tab) => setActiveTab(tab === "primary" ? "listings" : "reviews")}
          primaryTabId="listings-tab"
          primaryPanelId="listings-panel"
          primaryLabel="Tin đăng"
          primaryCount={listings.length}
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
                emptyMessage="Người dùng chưa có tin đăng cá nhân."
              />
            )}
          </section>
        )}

        {activeTab === "reviews" && (
          <section
            id="reviews-panel"
            role="tabpanel"
            aria-labelledby="reviews-tab"
            className={isOwnProfile ? "grid grid-cols-1 gap-5" : "grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_320px]"}
          >
            <div className="space-y-3">
              <h2 className="text-lg font-semibold text-slate-900">
                Đánh giá từ người mua
              </h2>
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
              ) : reviews.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
                  Chưa có đánh giá cho hồ sơ này.
                </div>
              ) : (
                <div className="space-y-3">
                  {reviews.map((review) => <IdentityPublicReviewCard key={review.id} review={review} />)}
                </div>
              )}
            </div>

            {!isOwnProfile && (
              <div className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Đánh giá người bán</h2>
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
