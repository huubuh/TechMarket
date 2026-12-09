import type { ReactNode } from 'react';

interface OrderSectionCardProps {
  title: string;
  icon: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}

export default function OrderSectionCard({ title, icon, aside, children }: OrderSectionCardProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
          {icon}{title}
        </h3>
        {aside}
      </div>
      {children}
    </section>
  );
}
