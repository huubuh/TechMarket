import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Loader2, Store } from "lucide-react";

export interface IdentitySwitchTarget {
  name: string;
  avatarUrl?: string | null;
  isShop: boolean;
}

// Màn hình chờ ngắn khi chuyển giữa tài khoản cá nhân và cửa hàng.
export default function IdentitySwitchOverlay({
  target,
}: {
  target: IdentitySwitchTarget | null;
}) {
  const shouldReduceMotion = useReducedMotion();

  return createPortal(
    <AnimatePresence>
      {target && (
        <motion.div
          key="identity-switch"
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-white"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: shouldReduceMotion ? 0 : 0.2,
            ease: "easeOut",
          }}
        >
          <span className="flex items-center justify-center w-16 h-16 overflow-hidden text-xl font-semibold rounded-full bg-cyan-50 text-cyan-700">
            {target.avatarUrl ? (
              <img
                src={target.avatarUrl}
                alt=""
                className="object-cover w-full h-full"
              />
            ) : target.isShop ? (
              <Store className="h-7 w-7" aria-hidden="true" />
            ) : (
              target.name.charAt(0).toUpperCase()
            )}
          </span>
          <p className="text-sm text-slate-600">
            {target.isShop ? "Đang chuyển sang " : "Đang chuyển về "}
            <span className="font-semibold text-slate-900">{target.name}</span>
          </p>
          <Loader2
            className="w-5 h-5 animate-spin text-slate-400"
            aria-hidden="true"
          />
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
