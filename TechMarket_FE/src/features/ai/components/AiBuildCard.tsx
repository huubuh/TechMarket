import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Cpu, ImageIcon, Loader2, Share2, ShoppingCart, TriangleAlert } from "lucide-react";
import Link from "@/components/ui/Link";
import { message } from "@/components/ui/antd";
import { useAuthStore } from "@/features/auth/authStore";
import { useAuthModalStore } from "@/features/auth/authModalStore";
import { useCartMutations } from "@/features/cart/hooks/useCart";
import { getProvinceDisplayName, useProvinceDetails } from "@/features/address";
import { CONDITION_OPTIONS } from "@/features/listing/config/listingSearchConfig";
import { formatPrice } from "@/lib/format";
import type { BuildCard, BuildCardItem } from "../services/aiApi";
import { importBuildFromAiCard, resolvePcBuilderSlot } from "../utils/pcBuilderStorage";

const COMMUNITY_DRAFT_KEY = "techmarket:community-ai-draft";

const CONDITION_LABELS = Object.fromEntries(
  CONDITION_OPTIONS.map((option) => [option.value, option.label]),
);

// Thẻ cấu hình gợi ý hiện dưới câu trả lời của trợ lý.
export default function AiBuildCard({ build }: { build: BuildCard }) {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const { addItemsBatch } = useCartMutations();
  const total = build.total;
  const overBudget = total !== null && total > build.budget;
  const used = total !== null && build.budget > 0 ? Math.min(100, (total / build.budget) * 100) : 0;
  const hasPcParts =
    total !== null && build.items.some((item) => resolvePcBuilderSlot(item.category) !== null);

  const handleAddBuildToCart = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    try {
      const res = await addItemsBatch.mutateAsync(
        build.items.map((item) => ({ listingId: item.listing.id, quantity: 1 })),
      );
      const data = res.data;
      const okCount = (data?.addedCount ?? 0) + (data?.updatedCount ?? 0);
      if (okCount > 0) {
        message.success(
          data?.skippedCount
            ? `Đã thêm ${okCount} sản phẩm vào giỏ (bỏ qua ${data.skippedCount} món không khả dụng).`
            : `Đã thêm ${okCount} sản phẩm vào giỏ hàng!`,
        );
        navigate("/cart");
      } else {
        message.warning(data?.skippedReasons?.[0] || "Không thể thêm các sản phẩm này vào giỏ.");
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : "Không thể thêm vào giỏ hàng.");
    }
  };

  const handleCustomizeInPcBuilder = () => {
    const imported = importBuildFromAiCard(build);
    if (imported > 0) {
      navigate("/pc-builder?from=ai");
    }
  };

  const handleShareToCommunity = () => {
    const budgetText = formatPrice(total ?? build.budget);
    const title = total !== null
      ? `Nhờ cộng đồng góp ý cấu hình ${build.platform ? `${build.platform} ` : ""}tầm ${budgetText}`
      : `Nhờ góp ý lựa chọn ${build.items[0]?.categoryLabel ?? "linh kiện"} tầm ${budgetText}`;

    const lines: string[] = [
      total !== null
        ? `Mình vừa nhờ trợ lý AI Mortal gợi ý cấu hình${build.platform ? ` (${build.platform})` : ""} với ngân sách ${formatPrice(build.budget)}:`
        : `Mình vừa nhờ trợ lý AI Mortal gợi ý một số lựa chọn sản phẩm trên sàn:`,
      "",
      ...build.items.map((item, idx) => {
        const reason = item.reason ? ` — ${item.reason}` : "";
        return `${idx + 1}. [${item.categoryLabel}] ${item.listing.title} (${formatPrice(item.listing.price)})${reason}`;
      }),
    ];

    if (total !== null) {
      lines.push("", `Tổng chi phí dự kiến: ${formatPrice(total)} / ngân sách ${formatPrice(build.budget)}.`);
    }
    if (build.warnings.length > 0) {
      lines.push("", "Lưu ý từ AI:", ...build.warnings.map((w) => `- ${w}`));
    }
    lines.push("", "Mọi người xem giúp mình cấu hình này đã hợp lý về hiệu năng và giá thành chưa nhé!");

    const first = build.items[0]?.listing;
    const draft = {
      channelCategory: "BUILD_PC",
      title,
      content: lines.join("\n"),
      linkedListing: first
        ? {
            id: first.id,
            title: first.title,
            price: first.price,
            imageUrl: first.primaryImageUrl ?? null,
            condition: first.itemCondition ?? null,
            status: "ACTIVE",
            city: first.city ?? null,
            categoryName: build.items[0]?.categoryLabel ?? null,
          }
        : null,
    };

    try {
      sessionStorage.setItem(COMMUNITY_DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Ignore storage quota errors
    }
    navigate("/community?compose=ai-build");
  };

  return (
    <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-white">
      <div className="flex items-baseline justify-between gap-2 px-3.5 py-2.5">
        <span className="text-sm font-semibold text-slate-900">{total === null ? "Gợi ý cho bạn" : "Cấu hình gợi ý"}</span>
        {build.platform && <span className="text-xs text-slate-500">{build.platform}</span>}
      </div>

      <ul className="divide-y divide-slate-100 border-t border-slate-100">
        {build.items.map((item) => (
          <li key={item.listing.id}>
            <BuildRow item={item} />
          </li>
        ))}
      </ul>

      {total !== null && <div className="border-t border-slate-200 px-3.5 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-slate-500">Tổng {build.items.length} món</span>
          <span>
            <span className={`text-base font-semibold ${overBudget ? "text-status-danger" : "tm-price"}`}>
              {formatPrice(total)}
            </span>
            <span className="text-xs text-slate-500"> / {formatPrice(build.budget)}</span>
          </span>
        </div>
        {/* Mức đã dùng so với ngân sách, chỉ đổi màu khi vượt. */}
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${overBudget ? "bg-status-danger" : "bg-cyan-600"}`}
            style={{ width: `${used}%` }}
          />
        </div>
      </div>}

      {build.warnings.length > 0 && (
        <div className="border-t border-slate-200 px-3.5 py-2.5 text-xs">
          <p className="flex items-center gap-1.5 font-semibold text-status-warning-strong">
            <TriangleAlert className="h-3.5 w-3.5" />
            Lưu ý
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 leading-5 text-slate-600">
            {build.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}

      {build.items.length > 0 && (
        <div className="space-y-1.5 border-t border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
          <button
            type="button"
            disabled={addItemsBatch.isPending}
            onClick={() => void handleAddBuildToCart()}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {addItemsBatch.isPending ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {total !== null ? "Thêm cả bộ vào giỏ hàng" : "Thêm tất cả vào giỏ hàng"}
          </button>
          {hasPcParts && (
            <button
              type="button"
              onClick={handleCustomizeInPcBuilder}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-50"
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              Tùy chỉnh trong Tự Build PC
            </button>
          )}
          <button
            type="button"
            onClick={handleShareToCommunity}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Chia sẻ cấu hình lên Cộng đồng
          </button>
        </div>
      )}
    </div>
  );
}

function BuildRow({ item }: { item: BuildCardItem }) {
  const [imageFailed, setImageFailed] = useState(false);
  const { listing } = item;
  // Tin cửa hàng lấy tỉnh theo mã tỉnh của cửa hàng, tin cá nhân lấy từ địa chỉ tin.
  const shopProvinceCode = listing.listingScope === "SHOP" ? listing.shop?.provinceCode : null;
  const { province: shopProvince } = useProvinceDetails(shopProvinceCode, Boolean(shopProvinceCode));
  const listingProvince = listing.city?.split(",").pop()?.trim();
  const province = shopProvince?.name ?? listingProvince;
  const meta = [
    listing.itemCondition ? CONDITION_LABELS[listing.itemCondition] ?? listing.itemCondition : "",
    listing.sellerName,
    province ? getProvinceDisplayName(province) : "",
  ].filter(Boolean);

  return (
    <Link
      href={`/listings/${listing.id}`}
      className="flex gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-50 focus-visible:bg-slate-50 focus-visible:outline-none"
    >
      <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
        {listing.primaryImageUrl && !imageFailed ? (
          <img
            src={listing.primaryImageUrl}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-slate-300">
            <ImageIcon className="h-4 w-4" />
          </div>
        )}
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs text-slate-500">{item.categoryLabel}</span>
          <span className="tm-price shrink-0 text-sm font-semibold">{formatPrice(listing.price)}</span>
        </div>
        <p className="line-clamp-2 text-sm font-medium leading-5 text-slate-900">{listing.title}</p>
        {meta.length > 0 && <p className="mt-0.5 truncate text-xs text-slate-500">{meta.join(" · ")}</p>}
        {item.reason && <p className="mt-1 text-xs leading-5 text-slate-600">{item.reason}</p>}
      </div>
    </Link>
  );
}
