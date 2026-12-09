import { ArrowRight, Check, ShieldAlert, Store, X } from "lucide-react";
import { Link } from "react-router-dom";
import { Skeleton } from "@/components/ui/antd";
import type { OverviewRecentActivity as Activity } from "../../types";

const eventConfig = {
  SELLER_REGISTERED: {
    verb: "đăng ký cửa hàng",
    icon: Store,
    path: "/admin/sellers",
    color: "text-slate-500 bg-slate-100",
  },
  SELLER_APPROVED: {
    verb: "duyệt cửa hàng",
    icon: Check,
    path: "/admin/sellers",
    color: "text-status-success-strong bg-status-success-soft",
  },
  SELLER_REJECTED: {
    verb: "từ chối đăng ký cửa hàng",
    icon: X,
    path: "/admin/sellers",
    color: "text-status-warning-strong bg-status-warning-soft",
  },
  REPORT_CREATED: {
    verb: "báo cáo",
    icon: ShieldAlert,
    path: "/admin/reports",
    color: "text-status-warning-strong bg-status-warning-soft",
  },
} as const;
export function OverviewRecentActivity({
  events,
  loading,
}: {
  events?: Activity[];
  loading: boolean;
}) {
  return (
    <section
      aria-labelledby="overview-recent-title"
      className="rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6"
    >
      <h2
        id="overview-recent-title"
        className="text-base font-semibold text-slate-900"
      >
        Hoạt động gần đây
      </h2>
      {loading ? (
        <div className="mt-5">
          <Skeleton active paragraph={{ rows: 6 }} title={false} />
        </div>
      ) : events?.length ? (
        <ul className="mt-3 divide-y divide-slate-100">
          {events.map((event) => {
            const config = eventConfig[event.type];
            if (!config) return null;
            const Icon = config.icon;
            const date = new Date(event.occurredAt);
            return (
              <li key={`${event.type}-${event.id}`}>
                <Link
                  to={config.path}
                  className="admin-focus group flex items-center gap-3 rounded-lg py-4"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${config.color}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm leading-6 text-slate-600">
                      <span className="font-medium text-slate-900">
                        {event.actorName || "Tài khoản"}
                      </span>{" "}
                      {config.verb}{" "}
                      <span className="font-medium text-slate-900">
                        {event.targetName || "nội dung vi phạm"}
                      </span>
                    </p>
                    <time
                      dateTime={event.occurredAt}
                      className="mt-1 block text-xs text-slate-500"
                    >
                      {date.toLocaleString("vi-VN", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </time>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-700"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-10 text-center text-sm text-slate-500">
          {events ? "Chưa có hoạt động gần đây." : "Chưa có dữ liệu hoạt động."}
        </p>
      )}
    </section>
  );
}
