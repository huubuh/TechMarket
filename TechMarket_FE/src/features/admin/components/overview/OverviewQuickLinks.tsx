import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { adminNavigation } from "../../config/adminNavigation";

export function OverviewQuickLinks() {
  return (
    <section aria-labelledby="overview-shortcuts-title">
      <h2
        id="overview-shortcuts-title"
        className="mb-4 text-base font-semibold text-slate-900"
      >
        Truy cập nhanh
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
        {adminNavigation.slice(1).map(({ path, label, icon: Icon }) => (
          <Link
            key={path}
            to={path}
            className="admin-focus group flex items-center gap-3 rounded-[12px] border border-slate-200 bg-white p-4 transition-colors hover:border-slate-300"
          >
            <Icon
              className="h-5 w-5 shrink-0 text-slate-400"
              strokeWidth={1.6}
              aria-hidden="true"
            />
            <span className="flex-1 text-sm font-medium text-slate-800">
              {label}
            </span>
            <ArrowRight
              className="h-4 w-4 shrink-0 text-slate-300 group-hover:text-slate-700"
              aria-hidden="true"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}
