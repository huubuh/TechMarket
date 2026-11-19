import { useState } from "react";
import { ImageIcon, TriangleAlert } from "lucide-react";
import Link from "@/components/ui/Link";
import { getProvinceDisplayName, useProvinceDetails } from "@/features/address";
import { CONDITION_OPTIONS } from "@/features/listing/config/listingSearchConfig";
import { formatPrice } from "@/lib/format";
import type { BuildCard, BuildCardItem } from "../services/aiApi";

const CONDITION_LABELS = Object.fromEntries(
  CONDITION_OPTIONS.map((option) => [option.value, option.label]),
);

// Thẻ cấu hình gợi ý hiện dưới câu trả lời của trợ lý.
export default function AiBuildCard({ build }: { build: BuildCard }) {
  const total = build.total;
  const overBudget = total !== null && total > build.budget;
  const used = total !== null && build.budget > 0 ? Math.min(100, (total / build.budget) * 100) : 0;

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
