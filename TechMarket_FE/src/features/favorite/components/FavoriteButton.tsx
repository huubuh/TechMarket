import type { MouseEvent } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Heart } from "lucide-react";
import { requireAuth } from "@/features/auth/authModalStore";
import { useFavoriteUiStore } from "@/features/favorite/favoriteUiStore";
import {
  useFavoriteIds,
  useIsFavorite,
  useToggleFavorite,
} from "@/features/favorite/hooks/useFavorites";

interface FavoriteButtonProps {
  listingId: string;
  className?: string;
  /** Trạng thái đã biết từ dữ liệu khác (vd. trang yêu thích), dùng khi danh sách IDs chưa tải được. */
  knownFavorited?: boolean;
}

export default function FavoriteButton({
  listingId,
  className = "",
  knownFavorited,
}: FavoriteButtonProps) {
  const idsQuery = useFavoriteIds();
  const favorited = useIsFavorite(listingId) ?? knownFavorited;
  const pending = useFavoriteUiStore((state) =>
    Boolean(state.pending[listingId]),
  );
  const toggle = useToggleFavorite();
  const shouldReduceMotion = useReducedMotion();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    // Nút nằm trong thẻ <Link>, không được điều hướng sang trang chi tiết.
    event.preventDefault();
    event.stopPropagation();
    if (!requireAuth()) return;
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
      <motion.span
        className="inline-flex"
        initial={false}
        animate={{ scale: isFavorited && !shouldReduceMotion ? [1, 1.3, 1] : 1 }}
        transition={{ duration: 0.3, ease: "easeOut" }}
      >
        <Heart
          className={`h-4 w-4 transition-colors ${isFavorited ? "fill-status-danger text-status-danger" : "text-slate-600"}`}
          aria-hidden="true"
        />
      </motion.span>
    </button>
  );
}
