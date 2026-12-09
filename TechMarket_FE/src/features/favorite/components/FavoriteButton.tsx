import type { MouseEvent } from "react";
import { Heart } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

import { useAuthStore } from "@/features/auth/authStore";
import { useFavoriteUiStore } from "@/features/favorite/favoriteUiStore";
import {
  useFavoriteIds,
  useIsFavorite,
  useToggleFavorite,
} from "@/features/favorite/hooks/useFavorites";

interface FavoriteButtonProps {
  listingId: string;
  /** `icon`: nút tròn trên card; `labeled`: nút có chữ ở trang chi tiết. */
  variant?: "icon" | "labeled";
  className?: string;
  /** Trạng thái đã biết từ dữ liệu khác (vd. trang yêu thích), dùng khi danh sách IDs chưa tải được. */
  knownFavorited?: boolean;
}

export default function FavoriteButton({
  listingId,
  variant = "icon",
  className = "",
  knownFavorited,
}: FavoriteButtonProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const navigate = useNavigate();
  const location = useLocation();
  const idsQuery = useFavoriteIds();
  const favorited = useIsFavorite(listingId) ?? knownFavorited;
  const pending = useFavoriteUiStore((state) =>
    Boolean(state.pending[listingId]),
  );
  const toggle = useToggleFavorite();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Nút nằm trong thẻ <Link>, không được điều hướng sang trang chi tiết.
    event.preventDefault();
    event.stopPropagation();
    if (!isAuthenticated) {
      navigate("/login", { state: { from: location } });
      return;
    }
    if (pending) return;
    if (favorited === undefined) {
      // Chưa biết trạng thái: tải lại danh sách IDs thay vì đoán, rồi người dùng bấm lại.
      void idsQuery.refetch();
      return;
    }
    toggle.mutate({ listingId, favorited });
  };

  const isFavorited = favorited === true;
  const label = isFavorited ? "Bỏ yêu thích" : "Thêm vào yêu thích";
  const heart = (
    <Heart
      className={`h-4 w-4 transition-colors ${isFavorited ? "fill-status-danger text-status-danger" : "text-slate-600"}`}
      aria-hidden="true"
    />
  );

  if (variant === "labeled") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-pressed={isFavorited}
        aria-busy={pending}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 aria-busy:opacity-60 ${className}`}
      >
        {heart}
        {isFavorited ? "Đã yêu thích" : "Yêu thích"}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-pressed={isFavorited}
      aria-busy={pending}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition hover:scale-105 hover:bg-slate-50 aria-busy:opacity-60 ${className}`}
    >
      {heart}
    </button>
  );
}
