import { Cpu } from 'lucide-react';
import Link from '@/components/ui/Link';

const FOOTER_LINKS = [
  { label: 'Tin đăng', href: '/listings' },
  { label: 'Gian hàng', href: '/shops' },
  { label: 'Cộng đồng', href: '/community' },
  { label: 'Bản đồ', href: '/map' },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-5 px-4 py-7 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div>
          <Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-600 text-white">
              <Cpu className="h-4 w-4" />
            </span>
            TechMarket.AI
          </Link>
          <p className="mt-2 text-xs text-slate-500">Mua bán linh kiện PC rõ ràng, thuận tiện và an toàn hơn.</p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <nav aria-label="Liên kết cuối trang" className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600">
            {FOOTER_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="transition hover:text-cyan-700">
                {item.label}
              </Link>
            ))}
          </nav>
          <p className="text-xs text-slate-400">© 2026 TechMarket.AI</p>
        </div>
      </div>
    </footer>
  );
}
