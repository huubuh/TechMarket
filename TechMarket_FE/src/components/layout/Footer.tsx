import Link from 'next/link';
import { Cpu, ShieldCheck, Zap, Sparkles } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800 text-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          {/* Brand Col */}
          <div className="space-y-4 md:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-bold text-xl tracking-wide text-white">
              <div className="p-2 rounded-lg bg-cyan-600 text-white">
                <Cpu className="w-5 h-5" />
              </div>
              <span>
                TechMarket<span className="text-cyan-400">.AI</span>
              </span>
            </Link>
            <p className="text-xs text-slate-400 leading-relaxed">
              Nền tảng Thương mại Điện tử Ngách dành riêng cho cộng đồng máy tính & linh kiện phần cứng, tích hợp AI tư vấn cấu hình chuẩn xác.
            </p>
            <div className="flex items-center gap-2 text-xs text-cyan-400 font-medium">
              <Sparkles className="w-4 h-4" />
              <span>Powered by Gemini 2.0 & LangChain4j</span>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Danh mục hot</h3>
            <ul className="space-y-2 text-xs">
              <li><Link href="/categories/cpu" className="hover:text-cyan-400 transition">CPU - Bộ vi xử lý</Link></li>
              <li><Link href="/categories/vga" className="hover:text-cyan-400 transition">VGA - Card màn hình</Link></li>
              <li><Link href="/categories/mainboard" className="hover:text-cyan-400 transition">Bo mạch chủ (Mainboard)</Link></li>
              <li><Link href="/categories/ram" className="hover:text-cyan-400 transition">RAM & Ổ cứng SSD</Link></li>
              <li><Link href="/categories/pc-nguyen-bo" className="hover:text-cyan-400 transition">PC nguyên bộ cũ/mới</Link></li>
            </ul>
          </div>

          {/* AI Features */}
          <div>
            <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Tính năng AI</h3>
            <ul className="space-y-2 text-xs">
              <li><Link href="/ai-assistant" className="hover:text-cyan-400 transition flex items-center gap-1.5"><Zap className="w-3.5 h-3.5 text-amber-400"/>Tư vấn PC theo ngân sách</Link></li>
              <li><Link href="/ai-assistant" className="hover:text-cyan-400 transition flex items-center gap-1.5"><ShieldCheck className="w-3.5 h-3.5 text-emerald-400"/>Kiểm tra tương thích linh kiện</Link></li>
              <li><Link href="/ai-assistant" className="hover:text-cyan-400 transition">Định giá linh kiện cũ AI</Link></li>
              <li><Link href="/map" className="hover:text-cyan-400 transition">Bản đồ giao dịch quanh bạn</Link></li>
            </ul>
          </div>

          {/* Support / Thesis info */}
          <div>
            <h3 className="text-white font-semibold mb-3 text-xs uppercase tracking-wider">Khóa luận Tốt nghiệp</h3>
            <p className="text-xs text-slate-400 mb-2">
              Đề tài: Xây dựng hệ thống TMĐT tích hợp AI gợi ý sản phẩm theo nhu cầu và ngân sách.
            </p>
            <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-[11px] text-slate-300 space-y-1">
              <div><strong className="text-slate-200">Kiến trúc:</strong> Spring Boot 3 + Next.js 15</div>
              <div><strong className="text-slate-200">Database:</strong> PostgreSQL + MongoDB + Redis</div>
              <div><strong className="text-slate-200">Deploy:</strong> Docker & Cloud</div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-slate-800 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-500 gap-4">
          <p>© 2026 TechMarket.AI — Đồ án Khóa luận Tốt nghiệp.</p>
          <div className="flex gap-4">
            <Link href="#" className="hover:text-slate-400">Bảo mật</Link>
            <Link href="#" className="hover:text-slate-400">Điều khoản</Link>
            <Link href="#" className="hover:text-slate-400">API Docs</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
