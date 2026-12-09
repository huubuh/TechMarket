import Link from 'next/link';
import {
  Bot,
  Search,
  Cpu,
  Monitor,
  HardDrive,
  Zap,
  MapPin,
  Sparkles,
  ArrowRight,
  PlusCircle,
  Clock,
  Tag,
} from 'lucide-react';

const CATEGORIES = [
  { name: 'CPU - Vi xử lý', slug: 'cpu', icon: Cpu, count: '120+ bài đăng' },
  { name: 'VGA - Card màn hình', slug: 'vga', icon: Zap, count: '250+ bài đăng' },
  { name: 'Mainboard', slug: 'mainboard', icon: HardDrive, count: '90+ bài đăng' },
  { name: 'Màn hình', slug: 'man-hinh', icon: Monitor, count: '180+ bài đăng' },
];

const SAMPLE_LISTINGS = [
  {
    id: '1',
    title: 'VGA ASUS ROG Strix RTX 3070 8GB GDDR6 (Fullbox còn bảo hành 6 tháng)',
    price: '6.800.000 ₫',
    condition: 'LIKE_NEW',
    conditionLabel: 'Như mới (99%)',
    seller: 'Nguyễn Văn A',
    city: 'Hà Nội',
    time: '15 phút trước',
    image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80',
    type: 'SELL',
  },
  {
    id: '2',
    title: 'Combo CPU AMD Ryzen 5 5600X + Mainboard B550 GAMING X',
    price: '4.500.000 ₫',
    condition: 'GOOD',
    conditionLabel: 'Tốt (90%)',
    seller: 'Trần Minh B',
    city: 'TP. Hồ Chí Minh',
    time: '1 giờ trước',
    image: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=600&q=80',
    type: 'SELL',
  },
  {
    id: '3',
    title: 'Cần mua RAM Kingston Fury 16GB (1x16GB) DDR4 3200MHz bus',
    price: '750.000 ₫',
    condition: 'FAIR',
    conditionLabel: 'Cần mua',
    seller: 'Lê Hoàng C',
    city: 'Đà Nẵng',
    time: '3 giờ trước',
    image: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=600&q=80',
    type: 'BUY',
  },
];

export default function Home() {
  return (
    <div className="space-y-12 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-900 border-b border-slate-800 pt-12 pb-16">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-900/20 via-cyan-900/20 to-slate-900 pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs font-semibold">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <span>Thương mại Điện tử Niche & AI RAG 2026</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-black text-white leading-tight tracking-tight">
                Chợ Linh Kiện Máy Tính & <br />
                <span className="bg-gradient-to-r from-cyan-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">
                  Trợ Lý AI Tư Vấn PC
                </span>
              </h1>

              <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-2xl">
                Nền tảng mua bán, trao đổi linh kiện máy tính C2C & B2C chuyên biệt. Tự động kiểm tra tương thích phần cứng, định giá linh kiện cũ và gợi ý cấu hình tối ưu theo ngân sách bằng AI.
              </p>

              {/* Search Bar */}
              <div className="p-2 bg-slate-800/90 border border-slate-700 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-2">
                <div className="flex-1 flex items-center gap-2 px-3 py-1.5">
                  <Search className="w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Nhập linh kiện bạn tìm (VD: RTX 3060, Ryzen 5...)"
                    className="w-full bg-transparent text-sm text-white placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm rounded-xl transition shadow-lg shadow-cyan-600/30">
                  Tìm kiếm
                </button>
              </div>

              {/* CTAs */}
              <div className="flex flex-wrap items-center gap-4 pt-2">
                <Link
                  href="/ai-assistant"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-sm font-semibold shadow-lg shadow-purple-500/25 transition"
                >
                  <Bot className="w-5 h-5 text-cyan-300" />
                  <span>Thử Trợ lý AI Build PC</span>
                </Link>
                <Link
                  href="/listings/create"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-sm font-semibold transition"
                >
                  <PlusCircle className="w-5 h-5 text-cyan-400" />
                  <span>Đăng tin Mua/Bán</span>
                </Link>
              </div>
            </div>

            {/* Right Interactive AI Banner */}
            <div className="lg:col-span-5">
              <div className="p-6 rounded-2xl bg-gradient-to-b from-slate-800/90 to-slate-900/90 border border-purple-500/30 shadow-2xl backdrop-blur-xl space-y-4">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-purple-600/30 border border-purple-500/50 flex items-center justify-center">
                      <Bot className="w-5 h-5 text-purple-300" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">AI Hardware Assistant</div>
                      <div className="text-[10px] text-emerald-400 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Online & Sẵn sàng
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-400 border border-slate-700">Gemini 2.0</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-slate-300">
                    💡 <strong>Hỏi AI:</strong> &quot;Tôi có 15 triệu, cần build PC thiết kế 3D và dựng video Premier. Hãy chọn linh kiện tối ưu nhất.&quot;
                  </div>
                  <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/30 text-purple-200">
                    ⚡ <strong>AI Trả lời:</strong> Cấu hình đề xuất: CPU i5-13400F + Main B760M + RAM 32GB DDR4 + VGA RTX 3060 12GB VRAM. Tất cả tương thích 100%!
                  </div>
                </div>

                <Link
                  href="/ai-assistant"
                  className="block text-center w-full py-2.5 bg-purple-600/30 hover:bg-purple-600/40 border border-purple-500/40 text-purple-300 text-xs font-semibold rounded-xl transition"
                >
                  Bắt đầu trò chuyện với AI &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">Danh Mục Phần Cứng</h2>
            <p className="text-xs text-slate-400">Tìm kiếm linh kiện theo từng chuẩn loại sản phẩm</p>
          </div>
          <Link href="/categories" className="text-xs font-semibold text-cyan-400 hover:underline flex items-center gap-1">
            Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="p-5 rounded-2xl bg-slate-900 hover:bg-slate-800/90 border border-slate-800 hover:border-cyan-500/50 transition group"
              >
                <div className="w-10 h-10 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-3 group-hover:scale-110 transition">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-semibold text-white group-hover:text-cyan-300 transition">{cat.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{cat.count}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Listings */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-xl font-bold text-white">Bài Đăng Mới Nhất</h2>
            <p className="text-xs text-slate-400">Tin mua bán & trao đổi từ cộng đồng người dùng</p>
          </div>
          <Link href="/listings" className="text-xs font-semibold text-cyan-400 hover:underline flex items-center gap-1">
            Xem thêm tin <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAMPLE_LISTINGS.map((item) => (
            <Link
              key={item.id}
              href={`/listings/${item.id}`}
              className="rounded-2xl bg-slate-900 border border-slate-800 hover:border-slate-700 overflow-hidden transition group flex flex-col"
            >
              <div className="h-48 bg-slate-800 relative overflow-hidden">
                {/* eslint-disable-next-html-element-suppression */}
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                <span
                  className={`absolute top-3 left-3 px-2.5 py-1 rounded-full text-[10px] font-bold text-white shadow-md ${
                    item.type === 'SELL' ? 'bg-cyan-600' : 'bg-purple-600'
                  }`}
                >
                  {item.type === 'SELL' ? 'CẦN BÁN' : 'CẦN MUA'}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <Tag className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{item.conditionLabel}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-white line-clamp-2 group-hover:text-cyan-300 transition">
                    {item.title}
                  </h3>
                </div>

                <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                  <div className="text-base font-extrabold text-cyan-400">{item.price}</div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-400">
                    <MapPin className="w-3 h-3 text-slate-500" />
                    <span>{item.city}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span>Người đăng: {item.seller}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{item.time}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
