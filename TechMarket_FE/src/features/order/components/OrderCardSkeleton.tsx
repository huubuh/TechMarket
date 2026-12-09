export default function OrderCardSkeleton() {
  return (
    <div aria-hidden="true" className="animate-pulse rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-4">
          <div className="h-20 w-20 rounded-xl bg-slate-100" />
          <div className="space-y-2 pt-1">
            <div className="h-4 w-40 rounded bg-slate-100" />
            <div className="h-3.5 w-56 rounded bg-slate-100" />
            <div className="h-3 w-32 rounded bg-slate-100" />
            <div className="h-5 w-20 rounded-full bg-slate-100" />
          </div>
        </div>
        <div className="flex flex-col items-end gap-3">
          <div className="h-4 w-24 rounded bg-slate-100" />
          <div className="h-9 w-28 rounded-full bg-slate-100" />
        </div>
      </div>
    </div>
  );
}
