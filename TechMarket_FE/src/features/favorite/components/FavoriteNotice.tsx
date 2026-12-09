import { useEffect } from "react";

import { useFavoriteUiStore } from "@/features/favorite/favoriteUiStore";

/** Thông báo lỗi thêm/bỏ thích. Mount một lần ở gốc router. */
export default function FavoriteNotice() {
  const notice = useFavoriteUiStore((state) => state.notice);
  const setNotice = useFavoriteUiStore((state) => state.setNotice);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice, setNotice]);

  if (!notice) return null;
  return (
    <div
      role="alert"
      className="fixed bottom-4 left-1/2 z-50 max-w-[calc(100%-2rem)] -translate-x-1/2 rounded-lg border border-status-danger-border bg-status-danger-soft px-4 py-2.5 text-sm font-medium text-status-danger-strong shadow-lg"
    >
      {notice}
    </div>
  );
}
