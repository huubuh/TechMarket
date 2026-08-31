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
  ShieldCheck,
  MemoryStick,
  Disc,
  Headphones,
  Box,
  TrendingUp,
} from 'lucide-react';

const CATEGORIES = [
  { name: 'CPU - Vi xử lý', slug: 'cpu', icon: Cpu, count: '140+ bài đăng', color: 'bg-cyan-50 text-cyan-600 border-cyan-200' },
  { name: 'VGA - Card màn hình', slug: 'vga', icon: Zap, count: '280+ bài đăng', color: 'bg-indigo-50 text-indigo-600 border-indigo-200' },
  { name: 'RAM - Bộ nhớ trong', slug: 'ram', icon: MemoryStick, count: '110+ bài đăng', color: 'bg-purple-50 text-purple-600 border-purple-200' },
  { name: 'Mainboard - Bo mạch', slug: 'mainboard', icon: HardDrive, count: '95+ bài đăng', color: 'bg-blue-50 text-blue-600 border-blue-200' },
  { name: 'Ổ cứng SSD / HDD', slug: 'storage', icon: Disc, count: '130+ bài đăng', color: 'bg-emerald-50 text-emerald-600 border-emerald-200' },
  { name: 'Màn hình PC', slug: 'man-hinh', icon: Monitor, count: '210+ bài đăng', color: 'bg-amber-50 text-amber-600 border-amber-200' },
  { name: 'Vỏ Case & Nguồn PSU', slug: 'case-psu', icon: Box, count: '85+ bài đăng', color: 'bg-rose-50 text-rose-600 border-rose-200' },
  { name: 'Gaming Gear', slug: 'gear', icon: Headphones, count: '160+ bài đăng', color: 'bg-teal-50 text-teal-600 border-teal-200' },
];

const SAMPLE_LISTINGS = [
  {
    id: '1',
    title: 'VGA ASUS ROG Strix RTX 3070 8GB GDDR6 (Fullbox còn bảo hành 6 tháng)',
    price: 6800000,
    conditionLabel: 'Như mới (99%)',
    seller: 'Nguyễn Văn A',
    isVerified: true,
    city: 'Hà Nội',
    time: '15 phút trước',
    image: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=600&q=80',
    type: 'SELL',
  },
  {
    id: '2',
    title: 'Combo CPU AMD Ryzen 5 5600X + Mainboard B550 GAMING X (Hàng chính hãng)',
    price: 4500000,
    conditionLabel: 'Tốt (90%)',
    seller: 'Trần Minh B',
    isVerified: true,
    city: 'TP. Hồ Chí Minh',
    time: '1 giờ trước',
    image: 'https://images.unsplash.com/photo-1555680202-c86f0e12f086?auto=format&fit=crop&w=600&q=80',
    type: 'SELL',
  },
  {
    id: '3',
    title: 'Cần mua RAM Corsair Vengeance RGB Pro 32GB (2x16GB) DDR4 3600MHz',
    price: 1850000,
    conditionLabel: 'Cần mua',
    seller: 'Lê Hoàng C',
    isVerified: false,
    city: 'Đà Nẵng',
    time: '3 giờ trước',
    image: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=600&q=80',
    type: 'BUY',
  },
];

export default function Home() {
  return (
    <div className="bg-slate-50 min-h-screen space-y-12 pb-16 text-slate-900">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-white border-b border-slate-200 pt-10 pb-16 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Main Content */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-bold shadow-sm">
                <Sparkles className="w-4 h-4 text-cyan-600" />
                <span>Chợ Linh Kiện PC C2C & B2C Tích Hợp AI 2026</span>
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 leading-tight tracking-tight">
                Sàn Mua Bán Linh Kiện PC & <br />
                <span className="bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  Trợ Lý AI Tư Vấn Phần Cứng
                </span>
              </h1>

              <p className="text-slate-600 text-sm sm:text-base leading-relaxed max-w-2xl">
                Mua bán linh kiện máy tính uy tín, giao dịch trực tiếp gần bạn. Tự động kiểm tra tương thích CPU - VGA - Mainboard và gợi ý cấu hình tối ưu ngân sách bằng Trợ lý AI.
              </p>

              {/* Search Bar */}
              <div className="p-2 bg-white border border-slate-300 rounded-2xl shadow-xl flex flex-col sm:flex-row gap-2">
                <div className="flex-1 flex items-center gap-2 px-3 py-1.5">
                  <Search className="w-5 h-5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Nhập tên linh kiện (VD: RTX 3060, i5 13400F, Main B760...)"
                    className="w-full bg-transparent text-sm text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                </div>
                <button className="px-6 py-3 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl transition shadow-lg shadow-cyan-600/20">
                  Tìm kiếm ngay
                </button>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/ai-assistant"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-purple-600/20 transition transform hover:-translate-y-0.5"
                >
                  <Bot className="w-4 h-4 text-purple-200" />
                  <span>Trợ lý AI Tư vấn Build PC</span>
                </Link>
                <Link
                  href="/map"
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold shadow-sm transition"
                >
                  <MapPin className="w-4 h-4 text-cyan-600" />
                  <span>Tìm người bán quanh đây</span>
                </Link>
              </div>
            </div>

            {/* Right AI Assistant Highlight Card */}
            <div className="lg:col-span-5">
              <div className="p-6 rounded-3xl bg-gradient-to-br from-purple-900 to-indigo-900 text-white shadow-2xl space-y-4 relative overflow-hidden border border-purple-700">
                <div className="flex items-center justify-between border-b border-purple-700/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-purple-500/30 border border-purple-400/40 flex items-center justify-center">
                      <Bot className="w-5 h-5 text-purple-200" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-white">Trợ lý AI Phần Cứng PC</div>
                      <div className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Sẵn sàng hỗ trợ
                      </div>
                    </div>
                  </div>
                  <span className="text-[10px] px-2.5 py-0.5 rounded-full bg-purple-800 text-purple-200 border border-purple-600 font-semibold">
                    Gemini RAG
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="p-3.5 rounded-2xl bg-white/10 backdrop-blur-md border border-white/10 text-purple-100">
                    💡 <strong>Câu hỏi mẫu:</strong> &quot;Tôi có 12 triệu, muốn chơi mượt Valorant và AAA ở Full HD thì chọn CPU và VGA nào?&quot;
                  </div>
                  <div className="p-3.5 rounded-2xl bg-purple-950/60 border border-purple-500/30 text-purple-200">
                    ⚡ <strong>AI Trả lời:</strong> Cấu hình đề xuất: i3-12100F + Main H610M + RAM 16GB + VGA RX 6600 8GB. Đảm bảo FPS trên 200+ Valorant!
                  </div>
                </div>

                <Link
                  href="/ai-assistant"
                  className="block text-center w-full py-3 bg-white hover:bg-purple-50 text-purple-900 font-extrabold text-xs rounded-xl transition shadow-lg"
                >
                  Bắt đầu tư vấn với AI ngay &rarr;
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories Grid Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-600" />
              <span>Danh Mục Linh Kiện PC</span>
            </h2>
            <p className="text-xs text-slate-500">Phần cứng máy tính phân loại theo chuyên mục</p>
          </div>
          <Link href="/listings" className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1">
            Xem tất cả tin <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            return (
              <Link
                key={cat.slug}
                href={`/listings?category=${cat.slug}`}
                className="p-5 rounded-2xl bg-white hover:bg-cyan-50/50 border border-slate-200 hover:border-cyan-300 transition shadow-sm hover:shadow-md group flex flex-col justify-between"
              >
                <div className={`w-11 h-11 rounded-2xl ${cat.color} border flex items-center justify-center mb-3 group-hover:scale-110 transition`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 group-hover:text-cyan-700 transition">{cat.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">{cat.count}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Recent Listings Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">Tin Đăng Mua Bán Mới Nhất</h2>
            <p className="text-xs text-slate-500">Cập nhật liên tục từ cộng đồng game thủ & kỹ thuật viên</p>
          </div>
          <Link href="/listings" className="text-xs font-bold text-cyan-600 hover:underline flex items-center gap-1">
            Xem toàn bộ tin <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {SAMPLE_LISTINGS.map((item) => (
            <Link
              key={item.id}
              href={`/listings/${item.id}`}
              className="rounded-2xl bg-white border border-slate-200 hover:border-cyan-500 overflow-hidden transition shadow-md hover:shadow-xl group flex flex-col justify-between"
            >
              <div className="h-48 bg-slate-100 relative overflow-hidden">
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
                  <div className="flex items-center gap-2 text-[11px] text-slate-500">
                    <Tag className="w-3.5 h-3.5 text-cyan-600" />
                    <span>{item.conditionLabel}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 line-clamp-2 group-hover:text-cyan-600 transition">
                    {item.title}
                  </h3>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div className="text-base font-extrabold text-cyan-700">
                    {item.price.toLocaleString('vi-VN')} ₫
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-slate-500">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    <span>{item.city}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
                  <span className="flex items-center gap-1 font-semibold text-slate-700">
                    {item.seller}
                    {item.isVerified && (
                      <span title="Đã xác thực">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      </span>
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3 text-slate-400" /> {item.time}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
