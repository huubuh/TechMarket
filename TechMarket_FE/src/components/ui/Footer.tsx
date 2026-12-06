import Link from '@/components/ui/Link';

const FOOTER_LINKS = [
  { label: 'Sản phẩm', href: '/listings' },
  { label: 'Build PC', href: '/pc-builder' },
  { label: 'Cửa hàng', href: '/shops' },
  { label: 'Cộng đồng', href: '/community' },
  { label: 'Gần bạn', href: '/map' },
];

export default function Footer() {
  return (
    <footer className="border-t border-slate-200/80 bg-white">
      <div className="marketplace-container flex flex-col gap-5 py-7 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <Link href="/" className="inline-flex items-center">
            <img src="/TechMarket.svg" alt="Tech Market" className="h-8 w-auto" />
          </Link>
          <p className="mt-2 text-xs text-slate-500">
            Sàn mua bán linh kiện PC &amp; tư vấn cấu hình thông minh với Trợ lý AI.
          </p>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
          <nav
            aria-label="Liên kết cuối trang"
            className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-600"
          >
            {FOOTER_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="transition hover:text-slate-900"
              >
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
