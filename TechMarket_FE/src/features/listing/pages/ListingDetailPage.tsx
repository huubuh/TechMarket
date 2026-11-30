import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  Check,
  Cpu,
  Edit3,
  ExternalLink,
  Flag,
  ImageIcon,
  MapPin,
  MessageCircle,
  PackageCheck,
  Phone,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  Video,
} from "lucide-react";
import { useParams, useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import Link from "@/components/ui/Link";
import { requireAuth, useAuthModalStore } from "@/features/auth/authModalStore";
import FavoriteButton from "@/features/favorite/components/FavoriteButton";
import SellerRatingSummary from "@/features/review/components/SellerRatingSummary";
import { listingApi } from "@/features/listing/services/listingApi";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import { useChatRealtime } from "@/features/chat/realtime/ChatRealtimeContext";
import CheckoutModal from "@/features/order/components/CheckoutModal";
import { useCartMutations } from "@/features/cart/hooks/useCart";
import OrderSuccessModal from "@/features/order/components/OrderSuccessModal";
import SimilarListingsSection from "@/features/listing/components/SimilarListingsSection";
import RecentlyViewedSection from "@/features/listing/components/RecentlyViewedSection";
import { recordRecentlyViewedListing } from "@/features/listing/utils/recentlyViewed";
import type { OrderItemData } from "@/features/order/services/orderApi";
import ListingOfferBox from "@/features/offer/components/ListingOfferBox";
import type { Offer } from "@/features/offer/types";
import { formatProvinceAndWard, useProvinceDetails } from "@/features/address";
import { Button, Input, Modal, Select, message } from "@/components/ui/antd";
import { formatPrice } from "@/lib/format";
import { getSpecSummary } from "@/features/listing/utils/listingSearchUtils";
import { REPORT_REASON_OPTIONS } from "@/features/listing/config/reportReasonConfig";
import { conditionLabel } from "@/features/listing/config/listingFormConfig";
import {
  PC_PART_SLOT_LABELS,
  addPartToActiveBuild,
  resolvePcBuilderSlot,
} from "@/features/ai/utils/pcBuilderStorage";

interface SpecField {
  key: string;
  label: string;
}

interface ListingDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  itemCondition: string;
  status: string;
  listingScope?: "PERSONAL" | "SHOP";
  specifications?: Record<string, unknown>;
  quantity?: number;
  city: string;
  viewCount: number;
  createdAt: string;
  category: {
    id: number;
    name: string;
    slug: string;
    specTemplate?: { fields?: SpecField[] };
  };
  seller: {
    id: string;
    fullName: string;
    avatarUrl?: string;
    phone?: string;
    city?: string;
    district?: string;
    ward?: string;
    address?: string;
    fullAddress?: string;
    isVerified: boolean;
    hasShop: boolean;
    joinedAt: string;
  };
  shop?: {
    id: string;
    shopName: string;
    avatarUrl?: string;
    contactPhone?: string;
    provinceCode?: string;
    districtCode?: string;
    wardCode?: string;
    addressDetail?: string;
  };
  images: Array<{
    id: string;
    url: string;
    isPrimary: boolean;
  }>;
}

const FALLBACK_SPEC_LABELS: Record<string, string> = {
  brand: "Thương hiệu",
  model: "Model",
  socket: "Socket",
  vram: "Dung lượng VRAM",
  storageCapacity: "Dung lượng",
  busSpeed: "Bus / Chuẩn giao tiếp",
  cpuCoresClock: "Số nhân / Xung nhịp",
  additionalSpecs: "Thông số phụ khác",
  psuPower: "Công suất nguồn",
  warrantyText: "Bảo hành",
  distributor: "Nhà phân phối",
  testDaysText: "Bao test",
};

const HIDDEN_SPEC_KEYS = new Set([
  "contactPhone",
  "allowInPersonTest",
  "warrantyMonths",
  "testDays",
  "allowCodShipping",
  "warrantyText",
  "testDaysText",
]);

function formatSpecValue(value: unknown) {
  if (typeof value === "boolean") return value ? "Có" : "Không";
  return String(value);
}

function formatDisplayLocation(
  cityRaw?: string,
  seller?: { fullAddress?: string; city?: string },
) {
  const full = seller?.fullAddress || cityRaw || seller?.city;
  if (!full || full === "Toàn quốc") return "Khu vực người đăng";
  const parts = full
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  const uniqueParts = parts.filter(
    (part, idx) =>
      idx === 0 || part.toLowerCase() !== parts[idx - 1].toLowerCase(),
  );
  if (uniqueParts.length > 2) {
    return uniqueParts.slice(-2).join(", ");
  }
  return uniqueParts.join(", ");
}

function getYoutubeEmbedUrl(url: string) {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.includes("youtu.be"))
      return `https://www.youtube.com/embed/${parsed.pathname.slice(1)}`;
    if (parsed.hostname.includes("youtube.com")) {
      const videoId =
        parsed.searchParams.get("v") ||
        parsed.pathname.split("/").filter(Boolean).pop();
      return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
    }
  } catch {
    return "";
  }
  return "";
}

function withUnit(value: unknown, label: string, unit: string) {
  const text = String(value || "");
  return /^\d+$/.test(text) ? `${label} ${text} ${unit}` : text;
}

export default function ListingDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const router = useRouter();
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);
  // Phải về tài khoản cá nhân mới mua được.
  const actingAsShop = useActiveIdentityStore(
    (state) => state.scope === "SHOP",
  );
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const { openDock } = useChatRealtime();
  const listingQuery = useQuery({
    queryKey: listingQueryKeys.detail(id),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await listingApi.getListing<ListingDetail>(id);
      if (!response.data) throw new Error("Bài đăng không tồn tại.");
      return response.data;
    },
  });
  const listing = listingQuery.data ?? null;
  const trackedView = useRef<string | null>(null);
  const viewedListingId = listing?.id;
  const sellerId = listing?.seller.id;
  const viewerId = user?.id;
  useEffect(() => {
    if (!viewedListingId || sellerId === viewerId) return;
    const key = `${viewedListingId}:${viewerId ?? "guest"}`;
    if (trackedView.current === key) return;
    trackedView.current = key;
    // Lỗi thống kê không cản trở việc xem tin hoặc mua hàng.
    void listingApi.trackView(viewedListingId).catch(() => undefined);
  }, [viewedListingId, sellerId, viewerId]);
  const [activeImage, setActiveImage] = useState("");
  const [previewImage, setPreviewImage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState("");
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState("SCAM_FRAUD");
  const [reportDescription, setReportDescription] = useState("");
  const [reportSuccess, setReportSuccess] = useState(false);
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [checkoutOffer, setCheckoutOffer] = useState<Offer | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderItemData | null>(null);
  const [addedToBuilder, setAddedToBuilder] = useState(false);
  const reportMutation = useMutation({
    mutationFn: (payload: {
      listingId: string;
      sellerId: string;
      reason: string;
      description: string;
    }) => listingApi.reportListing(payload),
  });
  const submittingReport = reportMutation.isPending;
  const shop = listing?.listingScope === "SHOP" ? listing.shop : undefined;
  const shopLocationQuery = useProvinceDetails(
    shop?.provinceCode,
    Boolean(shop?.provinceCode && !shop.districtCode),
  );
  const shopLocation = shopLocationQuery.province
    ? formatProvinceAndWard(shopLocationQuery.province, shop?.wardCode)
    : "";
  const loading = listingQuery.isPending;
  const pageError =
    error ??
    (listingQuery.error instanceof Error
      ? listingQuery.error.message
      : listingQuery.isError
        ? "Không thể tải bài đăng."
        : null);

  const handleBuyClick = () => {
    if (!requireAuth()) return;
    setCheckoutOffer(null);
    setShowCheckoutModal(true);
  };

  const openOfferCheckout = (offer: Offer) => {
    setCheckoutOffer(offer);
    setShowCheckoutModal(true);
  };

  const closeCheckout = () => {
    setShowCheckoutModal(false);
    setCheckoutOffer(null);
  };

  useEffect(() => {
    setActiveImage("");
    setPreviewImage("");
    setAddedToBuilder(false);
  }, [id]);

  useEffect(() => {
    if (!listing) return;
    const primary =
      listing.images?.find((image) => image.isPrimary) ?? listing.images?.[0];
    setActiveImage((current) => current || primary?.url || "");
    setPreviewImage("");
    if (listing.status === "ACTIVE") {
      recordRecentlyViewedListing({
        id: listing.id,
        title: listing.title,
        price: listing.price,
        primaryImageUrl: primary?.url,
        categoryName: listing.category?.name,
        categorySlug: listing.category?.slug,
        itemCondition: listing.itemCondition,
        city: listing.city,
        listingScope: listing.listingScope,
        specifications: listing.specifications,
        sellerName:
          listing.listingScope === "SHOP"
            ? listing.shop?.shopName || listing.seller?.fullName
            : listing.seller?.fullName,
        createdAt: listing.createdAt,
      });
    }
  }, [listing]);

  const displayedImage = previewImage || activeImage;

  const specEntries = useMemo(() => {
    if (!listing?.specifications) return [];
    const labels = new Map(
      listing.category?.specTemplate?.fields?.map((field) => [
        field.key,
        field.label,
      ]) ?? [],
    );

    return Object.entries(listing.specifications)
      .filter(
        ([key, value]) =>
          !HIDDEN_SPEC_KEYS.has(key) &&
          key !== "customSpecs" &&
          key !== "videoUrl" &&
          value !== "" &&
          value !== null &&
          value !== undefined &&
          typeof value !== "object",
      )
      .map(([key, value]) => ({
        key,
        label:
          labels.get(key) ??
          FALLBACK_SPEC_LABELS[key] ??
          key.replace(/([A-Z])/g, " $1").trim(),
        value: formatSpecValue(value),
      }));
  }, [listing]);

  const handleShare = async () => {
    if (!listing) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: listing.title,
          url: window.location.href,
        });
        setShareStatus("Đã chia sẻ");
      } else {
        await navigator.clipboard.writeText(window.location.href);
        setShareStatus("Đã sao chép liên kết");
      }
    } catch {
      return;
    }
    window.setTimeout(() => setShareStatus(""), 1800);
  };

  const handleSendReport = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!listing || !isAuthenticated) return;

    try {
      const response = await reportMutation.mutateAsync({
        listingId: listing.id,
        sellerId: listing.seller.id,
        reason: reportReason,
        description: reportDescription.trim(),
      });
      if (response.success) {
        setReportSuccess(true);
        setReportDescription("");
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Không thể gửi báo cáo.",
      );
    }
  };

  const closeReport = () => {
    setShowReportModal(false);
    setReportSuccess(false);
  };

  const isOwnListing = Boolean(
    user && listing && user.id === listing.seller.id,
  );
  const listingLocation =
    listing?.listingScope === "SHOP" && listing.shop
      ? [listing.shop.addressDetail, shopLocation].filter(Boolean).join(", ")
      : listing?.city;

  const openListingChat = () => {
    if (!listing) return;
    if (!requireAuth()) return;
    openDock({
      listingId: listing.id,
      listing: {
        id: listing.id,
        title: listing.title,
        price: listing.price,
        imageUrl:
          listing.images?.find((image) => image.isPrimary)?.url ??
          listing.images?.[0]?.url,
      },
    });
  };

  const { addItem: addCartItem } = useCartMutations();
  const handleAddToCart = async () => {
    if (!listing) return;
    if (!requireAuth()) return;
    try {
      await addCartItem.mutateAsync({ listingId: listing.id, quantity: 1 });
      message.success("Đã thêm sản phẩm vào giỏ hàng!");
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Không thể thêm vào giỏ hàng.");
    }
  };

  const openEdit = () => {
    if (!listing) return;
    router.push(`/listings/${listing.id}/edit`);
  };

  const pcBuilderSlot = resolvePcBuilderSlot(listing?.category?.slug);

  const handleAddToPcBuilder = () => {
    if (!listing || !pcBuilderSlot) return;
    if (addedToBuilder) {
      router.push("/pc-builder");
      return;
    }
    const primary =
      listing.images?.find((image) => image.isPrimary) ?? listing.images?.[0];
    addPartToActiveBuild(pcBuilderSlot, {
      id: listing.id,
      title: listing.title,
      price: listing.price,
      primaryImageUrl: primary?.url,
      categoryName: listing.category?.name,
      categorySlug: pcBuilderSlot,
      itemCondition: listing.itemCondition,
      city: listing.city,
      listingScope: listing.listingScope,
      specifications: listing.specifications,
      sellerName:
        listing.listingScope === "SHOP"
          ? listing.shop?.shopName || listing.seller?.fullName
          : listing.seller?.fullName,
      createdAt: listing.createdAt,
    });
    setAddedToBuilder(true);
    message.success(
      `Đã thêm vào khe ${PC_PART_SLOT_LABELS[pcBuilderSlot]} trong Tự Build PC.`,
    );
  };

  if (loading) {
    return (
      <div className="px-4 py-24 mx-auto text-sm text-center max-w-7xl text-slate-500">
        Đang tải bài đăng...
      </div>
    );
  }

  if (pageError || !listing) {
    return (
      <div className="max-w-xl px-4 py-20 mx-auto text-center">
        <div className="p-8 bg-white border rounded-2xl border-slate-200">
          <p className="text-sm font-medium text-slate-700">
            {pageError || "Bài đăng không tồn tại."}
          </p>
          <div className="flex justify-center gap-3 mt-4">
            <button
              type="button"
              onClick={() => void listingQuery.refetch()}
              className="px-4 py-2 text-sm font-medium border rounded-lg border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              Thử lại
            </button>
            <Link
              href="/listings"
              className="px-4 py-2 text-sm font-semibold text-white rounded-lg bg-cyan-600 hover:bg-cyan-700"
            >
              Về danh sách
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (listing.seller.id === user?.id && listing.status !== "ACTIVE") {
    return <Navigate to={`/listings/${listing.id}/edit`} replace />;
  }

  const contactPhone = String(
    (listing.listingScope === "SHOP"
      ? listing.shop?.contactPhone
      : listing.seller.phone) || "",
  );
  const displayName =
    listing.listingScope === "SHOP"
      ? listing.shop?.shopName || listing.seller.fullName
      : listing.seller.fullName;
  const displayAvatar =
    listing.listingScope === "SHOP"
      ? listing.shop?.avatarUrl
      : listing.seller.avatarUrl;
  const condition = conditionLabel(listing.itemCondition);
  const videoUrl =
    typeof listing.specifications?.videoUrl === "string"
      ? listing.specifications.videoUrl
      : "";
  const warrantyInfo = withUnit(
    listing.specifications?.warrantyText ||
      listing.specifications?.warrantyMonths,
    "Bảo hành",
    "tháng",
  );
  const testInfo = withUnit(
    listing.specifications?.testDaysText || listing.specifications?.testDays,
    "Bao test",
    "ngày",
  );
  const customSpecs =
    listing.specifications?.customSpecs &&
    typeof listing.specifications.customSpecs === "object"
      ? Object.entries(
          listing.specifications.customSpecs as Record<string, unknown>,
        )
          .filter(
            ([, value]) =>
              value !== "" && value !== null && value !== undefined,
          )
          .map(([key, value]) => ({
            key: `custom-${key}`,
            label: key,
            value: formatSpecValue(value),
          }))
      : [];
  const allSpecs = [...specEntries, ...customSpecs];
  const specSummary = getSpecSummary(
    listing.category.slug,
    listing.specifications,
  );
  const shortLocation =
    listing.listingScope === "SHOP"
      ? shopLocation || "Địa chỉ gian hàng"
      : formatDisplayLocation(listing.city, listing.seller);
  const canOffer =
    !actingAsShop &&
    listing.status === "ACTIVE" &&
    (listing.quantity === undefined || listing.quantity > 0);

  return (
    <div className="pt-2 pb-6 marketplace-container">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(320px,0.8fr)]">
        <div className="min-w-0 space-y-6">
          <div className="@container flex flex-col gap-3 lg:flex-row lg:items-start">
            {listing.images?.length > 1 && (
              <div className="order-2 flex max-w-full gap-2 overflow-x-auto pb-1 lg:order-1 lg:max-h-[calc((75cqw_-_45px)*4/4.75_+_36px)] lg:w-[calc((75cqw_-_45px)/4.75)] lg:shrink-0 lg:flex-col lg:gap-3 lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0 lg:[scrollbar-width:thin]">
                {listing.images.map((image, index) => {
                  const isActive = activeImage === image.url;
                  return (
                    <button
                      key={image.id}
                      type="button"
                      aria-label={`Xem ảnh ${index + 1} của sản phẩm`}
                      aria-current={isActive ? "true" : undefined}
                      onClick={() => {
                        setActiveImage(image.url);
                        setPreviewImage("");
                      }}
                      onMouseEnter={() => setPreviewImage(image.url)}
                      onMouseLeave={() => setPreviewImage("")}
                      onFocus={() => setPreviewImage(image.url)}
                      onBlur={() => setPreviewImage("")}
                      className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-600/30 lg:h-[calc((75cqw_-_45px)/4.75)] lg:w-full`}
                    >
                      <img
                        src={image.url}
                        alt={`Ảnh ${index + 1} của ${listing.title}`}
                        className="object-cover w-full h-full"
                      />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="flex-1 order-1 min-w-0 overflow-hidden bg-white border rounded-2xl border-slate-200 lg:order-2">
              <div className="relative aspect-[4/3] bg-slate-100">
                {displayedImage ? (
                  <img
                    src={displayedImage}
                    alt={listing.title}
                    onError={() => {
                      if (previewImage) {
                        setPreviewImage("");
                      } else {
                        setActiveImage("");
                      }
                    }}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-2 text-slate-400">
                    <ImageIcon className="w-10 h-10" strokeWidth={1.4} />
                    <span className="text-sm">Tin đăng chưa có ảnh</span>
                  </div>
                )}
                <div className="absolute flex gap-2 right-3 top-3">
                  <button
                    type="button"
                    onClick={() => void handleShare()}
                    aria-label={shareStatus || "Chia sẻ tin"}
                    title={shareStatus || "Chia sẻ tin"}
                    className="flex items-center justify-center rounded-full shadow-sm h-9 w-9 bg-white/90 text-slate-700 hover:bg-white"
                  >
                    {shareStatus ? (
                      <Check className="w-4 h-4 text-status-success" />
                    ) : (
                      <Share2 className="w-4 h-4" />
                    )}
                  </button>
                  {!isOwnListing && (
                    <button
                      type="button"
                      onClick={() => setShowReportModal(true)}
                      aria-label="Báo cáo tin"
                      title="Báo cáo tin"
                      className="flex items-center justify-center rounded-full shadow-sm h-9 w-9 bg-white/90 text-slate-700 hover:bg-white hover:text-status-danger"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>

          <section className="p-5 bg-white border rounded-2xl border-slate-200 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">Mô tả</h2>
            <p className="mt-4 text-sm leading-7 whitespace-pre-line text-slate-700">
              {listing.description}
            </p>
          </section>

          <section className="p-5 bg-white border rounded-2xl border-slate-200 sm:p-6">
            <h2 className="text-base font-semibold text-slate-900">
              Thông tin sản phẩm
            </h2>
            {allSpecs.length > 0 ? (
              <dl className="grid mt-2 text-sm gap-x-8 sm:grid-cols-2">
                {allSpecs.map((spec) => (
                  <div
                    key={spec.key}
                    className="flex justify-between gap-4 py-3 border-b border-slate-100"
                  >
                    <dt className="text-slate-500">{spec.label}</dt>
                    <dd className="font-medium text-right text-slate-800">
                      {spec.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm text-slate-500">
                Người đăng chưa bổ sung thông số chi tiết.
              </p>
            )}
          </section>

          {videoUrl && (
            <section className="p-5 bg-white border rounded-2xl border-slate-200 sm:p-6">
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Video className="w-5 h-5 text-cyan-600" /> Video sản phẩm
              </h2>
              <div className="mt-4 overflow-hidden rounded-xl bg-slate-100">
                {getYoutubeEmbedUrl(videoUrl) ? (
                  <div className="aspect-video">
                    <iframe
                      title="Video sản phẩm"
                      src={getYoutubeEmbedUrl(videoUrl)}
                      className="w-full h-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                ) : (
                  <video controls className="w-full max-h-96">
                    <source src={videoUrl} />
                    Trình duyệt không hỗ trợ video.
                  </video>
                )}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="p-5 bg-white border rounded-2xl border-slate-200 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl font-semibold leading-snug text-slate-900">
                {listing.title}
              </h1>
              {!isOwnListing && (
                <FavoriteButton listingId={listing.id} className="shrink-0" />
              )}
            </div>
            {specSummary && (
              <p className="mt-1.5 text-sm text-slate-500">{specSummary}</p>
            )}
            <p className="mt-4 text-2xl font-semibold tm-price">
              {formatPrice(listing.price)}
            </p>

            <dl className="pt-4 mt-5 space-y-3 text-sm border-t border-slate-100">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Tình trạng</dt>
                <dd className="font-medium text-slate-800">{condition}</dd>
              </div>
              <div className="flex items-start justify-between gap-4">
                <dt className="text-slate-500 shrink-0">Khu vực</dt>
                <dd className="font-medium text-right text-slate-800">
                  {shortLocation}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Đăng ngày</dt>
                <dd className="font-medium text-slate-800">
                  {new Date(listing.createdAt).toLocaleDateString("vi-VN")}
                </dd>
              </div>
              {isOwnListing && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Lượt xem</dt>
                  <dd className="font-medium text-slate-800">
                    {(listing.viewCount ?? 0).toLocaleString("vi-VN")}
                  </dd>
                </div>
              )}
              {listing.quantity !== undefined && (
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Số lượng</dt>
                  <dd className="font-medium text-slate-800">
                    {listing.quantity}
                  </dd>
                </div>
              )}
            </dl>

            {isOwnListing ? (
              <div className="mt-5 space-y-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={openEdit}
                  className="flex items-center justify-center w-full gap-2 px-4 py-3 text-sm font-semibold text-white rounded-lg bg-cyan-600 hover:bg-cyan-700"
                >
                  <Edit3 className="w-4 h-4" /> Chỉnh sửa tin
                </button>
              </div>
            ) : (
              <div className="mt-5 space-y-2">
                {actingAsShop ? (
                  <button
                    type="button"
                    onClick={() => setScope("PERSONAL")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-status-danger px-4 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-status-danger-strong transition"
                  >
                    <ShoppingBag className="w-5 h-5" /> Chuyển sang cá nhân để
                    mua
                  </button>
                ) : canOffer ? (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={handleBuyClick}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-status-danger px-4 py-3.5 text-sm font-semibold text-white shadow-md hover:bg-status-danger-strong transition"
                    >
                      <ShoppingBag className="w-5 h-5" /> Đặt mua ngay
                    </button>
                    <button
                      type="button"
                      disabled={addCartItem.isPending}
                      onClick={() => void handleAddToCart()}
                      className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition hover:bg-slate-50 disabled:opacity-50"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      {addCartItem.isPending ? "Đang thêm..." : "Thêm vào giỏ hàng"}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-200 px-4 py-3.5 text-sm font-semibold text-slate-500 cursor-not-allowed"
                  >
                    <ShoppingBag className="w-5 h-5" /> Sản phẩm đã hết hàng
                  </button>
                )}
                <div className="grid grid-cols-2 gap-2 has-[[data-offer-state]]:grid-cols-1">
                  {canOffer && (
                    <ListingOfferBox
                      listing={listing}
                      onOpenChat={openListingChat}
                      onBuy={openOfferCheckout}
                    />
                  )}
                  <button
                    type="button"
                    onClick={openListingChat}
                    className={`flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 ${canOffer ? "" : "col-span-2"}`}
                  >
                    <MessageCircle className="w-4 h-4" /> Chat
                  </button>
                </div>
                {pcBuilderSlot && listing.status === "ACTIVE" && (
                  <button
                    type="button"
                    onClick={handleAddToPcBuilder}
                    className={`flex w-full items-center justify-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition ${
                      addedToBuilder
                        ? "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                        : "border-slate-200 bg-slate-50 text-slate-800 hover:border-slate-300 hover:bg-slate-100"
                    }`}
                  >
                    {addedToBuilder ? (
                      <>
                        <Check className="w-4 h-4" /> Đã thêm vào Build PC · Mở ngay
                      </>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" /> Thêm vào Build PC (
                        {PC_PART_SLOT_LABELS[pcBuilderSlot]})
                      </>
                    )}
                  </button>
                )}
                {contactPhone && (
                  <a
                    href={`tel:${contactPhone}`}
                    className="flex items-center justify-center gap-1.5 pt-1 text-sm text-slate-600 hover:text-slate-900"
                  >
                    <Phone className="w-4 h-4" /> {contactPhone}
                  </a>
                )}
              </div>
            )}

            {(warrantyInfo || testInfo) && (
              <ul className="pt-4 mt-4 space-y-2 text-sm border-t border-slate-100 text-slate-600">
                {warrantyInfo && (
                  <li className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 shrink-0 text-slate-400" />
                    {warrantyInfo}
                  </li>
                )}
                {testInfo && (
                  <li className="flex items-center gap-2">
                    <PackageCheck className="w-4 h-4 shrink-0 text-slate-400" />
                    {testInfo}
                  </li>
                )}
              </ul>
            )}
          </div>

          <div className="p-5 bg-white border rounded-2xl border-slate-200">
            <p className="mb-3 text-xs font-medium text-slate-500">
              Người đăng
            </p>
            <div className="flex items-center gap-3">
              <span className="flex items-center justify-center overflow-hidden font-semibold h-11 w-11 shrink-0 rounded-xl bg-cyan-50 text-cyan-700">
                {displayAvatar ? (
                  <img
                    src={displayAvatar}
                    alt=""
                    className="object-cover w-full h-full"
                  />
                ) : (
                  displayName?.charAt(0).toUpperCase() || "U"
                )}
              </span>
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-slate-900">
                  {displayName}
                  {listing.seller.isVerified && (
                    <ShieldCheck
                      aria-label="Đã xác thực"
                      className="w-4 h-4 shrink-0 text-status-success"
                    />
                  )}
                </p>
                <p
                  className="mt-0.5 text-xs text-slate-500 flex items-center gap-1 truncate"
                  title={listingLocation || listing.seller.city}
                >
                  <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                  <span className="truncate">
                    {listingLocation ||
                      listing.seller.city ||
                      "Thành viên TechMarket"}
                  </span>
                </p>
                <SellerRatingSummary
                  sellerId={listing.seller.id}
                  scope={listing.listingScope === "SHOP" ? "SHOP" : "PERSONAL"}
                  className="mt-1 text-xs"
                />
              </div>
            </div>
            <Link
              href={
                listing.listingScope === "SHOP"
                  ? `/shops/${listing.seller.id}`
                  : `/users/${listing.seller.id}`
              }
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700"
            >
              {listing.listingScope === "SHOP" ? (
                <>
                  <Store className="w-4 h-4" /> Xem gian hàng
                </>
              ) : (
                <>Xem hồ sơ người đăng</>
              )}{" "}
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>
        </aside>
      </div>

      <SimilarListingsSection
        currentListingId={listing.id}
        categorySlug={listing.category?.slug}
        categoryName={listing.category?.name}
        price={listing.price}
      />

      <RecentlyViewedSection excludeListingId={listing.id} className="mt-10" />

      {showReportModal && (
        <Modal
          open
          onCancel={closeReport}
          title={
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Báo cáo tin đăng
              </h2>
              <p className="text-xs font-normal text-slate-500">
                Thông tin của bạn sẽ được gửi tới quản trị viên.
              </p>
            </div>
          }
          footer={null}
          width={448}
          centered
        >
          {reportSuccess ? (
            <div className="p-4 mt-5 text-sm rounded-xl bg-status-success-soft text-status-success">
              Báo cáo đã được gửi. Cảm ơn bạn đã hỗ trợ cộng đồng.
            </div>
          ) : !isAuthenticated ? (
            <div className="p-4 mt-5 text-sm rounded-xl bg-slate-50 text-slate-600">
              Vui lòng{" "}
              <button
                type="button"
                onClick={() => openAuthModal()}
                className="font-medium underline text-slate-900 underline-offset-2"
              >
                đăng nhập
              </button>{" "}
              để gửi báo cáo.
            </div>
          ) : (
            <form onSubmit={handleSendReport} className="pt-2 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Lý do
                <Select
                  className="mt-1.5 block w-full"
                  value={reportReason}
                  onChange={(reason: string) => setReportReason(reason)}
                  options={REPORT_REASON_OPTIONS}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Mô tả
                <Input.TextArea
                  required
                  minLength={10}
                  rows={4}
                  value={reportDescription}
                  onChange={(event) => setReportDescription(event.target.value)}
                  placeholder="Nêu ngắn gọn vấn đề bạn gặp phải..."
                />
              </label>
              <div className="flex justify-end gap-2 pt-1">
                <Button htmlType="button" onClick={closeReport}>
                  Hủy
                </Button>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={submittingReport}
                >
                  {submittingReport ? "Đang gửi..." : "Gửi báo cáo"}
                </Button>
              </div>
            </form>
          )}
        </Modal>
      )}

      {showCheckoutModal && listing && (
        <CheckoutModal
          listing={listing}
          offer={checkoutOffer ?? undefined}
          onClose={closeCheckout}
          onSuccess={(createdOrder) => {
            closeCheckout();
            setCreatedOrder(createdOrder);
          }}
        />
      )}

      {createdOrder && (
        <OrderSuccessModal
          order={createdOrder}
          onClose={() => setCreatedOrder(null)}
          onViewOrder={() =>
            router.push(`/my/orders?orderId=${createdOrder.id}`)
          }
        />
      )}
    </div>
  );
}
