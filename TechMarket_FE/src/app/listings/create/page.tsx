'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Cpu,
  PlusCircle,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  ShieldCheck,
  Truck,
  Phone,
  FileText,
  Tag,
  DollarSign,
  MapPin,
  HelpCircle,
  Wrench,
  Store,
  Clock,
  Building,
} from 'lucide-react';
import ImageUpload from '@/components/common/ImageUpload';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
  specTemplate?: {
    fields?: Array<{
      key: string;
      label: string;
      type: 'text' | 'number' | 'select' | 'boolean';
      options?: string[];
    }>;
  };
  children?: CategoryOption[];
}

export default function CreateListingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [itemCondition, setItemCondition] = useState('GOOD');
  const [listingType, setListingType] = useState('SELL');
  const [city, setCity] = useState('Hà Nội');
  const [contactPhone, setContactPhone] = useState('');
  const [images, setImages] = useState<Array<{ url: string; publicId: string; isPrimary?: boolean }>>([]);

  // Hardware Specs & Custom Warranty Details (Free text + Quick select)
  const [warrantyText, setWarrantyText] = useState('Còn BH chính hãng 12 tháng');
  const [distributor, setDistributor] = useState('Mai Hoàng / Viễn Sơn / SPC');
  const [testDaysText, setTestDaysText] = useState('Bao test 7 ngày 1 đổi 1');
  const [allowInPersonTest, setAllowInPersonTest] = useState(true);
  const [allowCodShipping, setAllowCodShipping] = useState(true);

  // Dynamic Hardware Specs
  const [brand, setBrand] = useState('');
  const [vram, setVram] = useState('');
  const [busSpeed, setBusSpeed] = useState('');
  const [socket, setSocket] = useState('');
  const [storageCapacity, setStorageCapacity] = useState('');
  const [psuPower, setPsuPower] = useState('');
  const [specifications, setSpecifications] = useState<Record<string, any>>({});

  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchCategories();
  }, []);

  useEffect(() => {
    if (user?.phone) {
      setContactPhone(user.phone);
    }
  }, [user]);

  // Default listingType to BUY for normal users
  useEffect(() => {
    if (user?.role === 'USER') {
      setListingType('BUY');
    }
  }, [user]);

  const fetchCategories = async () => {
    try {
      const res = await fetchApi<CategoryOption[]>('/categories');
      if (res.success && res.data) {
        setCategories(res.data);
      }
    } catch {
      setError('Không thể tải danh sách danh mục.');
    } finally {
      setFetchingCategories(false);
    }
  };

  const flattenCategories = (cats: CategoryOption[]): CategoryOption[] => {
    let result: CategoryOption[] = [];
    cats.forEach((cat) => {
      if (cat.children && cat.children.length > 0) {
        result = result.concat(flattenCategories(cat.children));
      } else {
        result.push(cat);
      }
    });
    return result;
  };

  const availableCategories = flattenCategories(categories);

  const handleCategoryChange = (catId: number) => {
    setSelectedCategoryId(catId);
    const cat = availableCategories.find((c) => c.id === catId);
    setSelectedCategory(cat || null);
    setSpecifications({});
    setBrand('');
    setVram('');
    setBusSpeed('');
    setSocket('');
    setStorageCapacity('');
    setPsuPower('');
  };

  // Magic Helper: Auto Generate SEO Optimized Title
  const generateMagicTitle = () => {
    if (!selectedCategory) {
      setError('Vui lòng chọn Danh mục linh kiện trước khi tạo tiêu đề tự động.');
      return;
    }
    const condText =
      itemCondition === 'NEW'
        ? 'Mới 100% Fullbox'
        : itemCondition === 'LIKE_NEW'
        ? 'Like New 99%'
        : itemCondition === 'GOOD'
        ? 'Tốt 90-95%'
        : 'Nguyên bản';
    const brandText = brand ? `${brand} ` : '';
    const typeText = listingType === 'SELL' ? '[CẦN BÁN]' : '[CẦN MUA]';
    const newTitle = `${typeText} ${selectedCategory.name} ${brandText}- ${condText} (${warrantyText})`;
    setTitle(newTitle);
    setError(null);
  };

  // Magic Helper: Auto Generate Structured Description Template
  const generateDescriptionTemplate = () => {
    const template = `📌 TÌNH TRẠNG SẢN PHẨM:
- Hàng nguyên tem, chưa qua sửa chữa, sử dụng giữ gìn kỹ lưỡng.
- Tình trạng: ${
      itemCondition === 'NEW'
        ? 'Mới 100% nguyên seal fullbox'
        : itemCondition === 'LIKE_NEW'
        ? 'Như mới 99%, đẹp không vết xước'
        : 'Hoạt động hoàn hảo, không lỗi lầm'
    }.
- Phụ kiện đi kèm: Fullbox đầy đủ hộp, sách hướng dẫn & phụ kiện kèm theo.

🛡️ CHÍNH SÁCH BẢO HÀNH & BAO TEST:
- Bảo hành chính hãng: ${distributor} (${warrantyText}).
- Bao test đổi trả: ${testDaysText}.

🚚 GIAO DỊCH & VẬN CHUYỂN:
- ${allowInPersonTest ? '✓ Hỗ trợ xem hàng và cắm test thoải mái tại chỗ.' : '× Không giao dịch tại nhà.'}
- ${allowCodShipping ? '✓ Ship COD toàn quốc (Cho phép mở kiểm tra hàng trước khi thanh toán).' : '× Chỉ giao dịch trực tiếp.'}
- Số điện thoại / Zalo liên hệ: ${contactPhone || 'Xem trong hồ sơ cá nhân'}`;
    setDescription(template);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (!selectedCategoryId) {
      setError('Vui lòng chọn danh mục linh kiện.');
      return;
    }

    if (!title || title.trim().length < 5) {
      setError('Tiêu đề bài đăng phải dài ít nhất 5 ký tự (Ví dụ: Cần mua VGA RTX 3060 12GB cũ).');
      return;
    }

    if (!description || description.trim().length < 10) {
      setError('Mô tả chi tiết sản phẩm phải dài ít nhất 10 ký tự.');
      return;
    }

    setLoading(true);
    setError(null);

    // Merge custom hardware specs into specifications object
    const finalSpecs: Record<string, any> = {
      ...specifications,
      warrantyText,
      warrantyMonths: warrantyText,
      distributor,
      testDaysText,
      testDays: testDaysText,
      brand,
      vram,
      busSpeed,
      socket,
      storageCapacity,
      psuPower,
      allowInPersonTest,
      allowCodShipping,
      contactPhone,
    };

    try {
      const payload = {
        categoryId: Number(selectedCategoryId),
        title,
        description,
        price: Number(price),
        itemCondition,
        listingType,
        city,
        specifications: finalSpecs,
        images: images.map((img, i) => ({
          url: img.url,
          publicId: img.publicId,
          sortOrder: i,
          isPrimary: img.isPrimary || i === 0,
        })),
      };

      const res = await fetchApi<any>('/listings', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        router.push(`/listings/${res.data.id}`);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Đăng tin thất bại. Vui lòng kiểm tra lại thông tin.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Navigation */}
        <div className="flex items-center justify-between">
          <Link
            href="/listings"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyan-600 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Chợ linh kiện
          </Link>
          <span className="text-xs font-semibold text-slate-400">Khóa luận tốt nghiệp - Đăng tin chuẩn TMĐT</span>
        </div>

        {/* Page Banner Header */}
        <div className="text-center space-y-2 py-4">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-cyan-600/25">
            <PlusCircle className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight">Đăng Tin Linh Kiện PC Thân Thiện & Dễ Dàng</h1>
          <p className="text-xs text-slate-500 max-w-xl mx-auto">
            Hệ thống hỗ trợ tự động gợi ý tiêu đề chuẩn SEO, tùy chỉnh thông tin bảo hành & cấu hình linh kiện linh hoạt.
          </p>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-bold shadow-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* STEP 1: CARD 1 - CƠ BẢN & BẢO HÀNH (CUSTOMIZABLE) */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-8 h-8 rounded-xl bg-cyan-100 text-cyan-700 font-black text-sm flex items-center justify-center">
                1
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Danh Mục & Thông Tin Bảo Hành</h2>
                <p className="text-xs text-slate-500">Phân loại linh kiện và nhập thông tin bảo hành chính hãng linh hoạt</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {/* Category Dropdown */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-4 h-4 text-cyan-600" />
                  Danh mục linh kiện <span className="text-cyan-600">*</span>
                </label>
                {fetchingCategories ? (
                  <div className="flex items-center gap-2 text-xs text-slate-400 py-3">
                    <Loader2 className="w-4 h-4 animate-spin text-cyan-600" /> Đang tải danh mục...
                  </div>
                ) : (
                  <select
                    required
                    value={selectedCategoryId}
                    onChange={(e) => handleCategoryChange(Number(e.target.value))}
                    className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  >
                    <option value="">-- Chọn loại linh kiện (VGA, CPU, RAM, Mainboard...) --</option>
                    {availableCategories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Nhu cầu đăng */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nhu cầu bài đăng</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                >
                  <option value="SELL">Cần bán / Thanh lý (Dành cho Seller)</option>
                  <option value="BUY">Cần mua / Tìm mua (Dành cho tất cả User)</option>
                </select>
                {user?.role === 'USER' && listingType === 'SELL' && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs flex items-center justify-between gap-2">
                    <span>Tài khoản Người dùng chỉ được phép đăng CẦN MUA. Bạn cần nâng cấp tài khoản Seller để ĐĂNG BÁN.</span>
                    <Link href="/seller/register" className="px-3 py-1 bg-amber-500 text-white font-bold rounded-lg shrink-0">
                      Nâng cấp Seller
                    </Link>
                  </div>
                )}
              </div>
            </div>

            {/* Tình trạng linh kiện */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tình trạng thực tế linh kiện</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { key: 'NEW', title: 'Mới 100%', desc: 'Fullbox chưa bóc seal' },
                  { key: 'LIKE_NEW', title: 'Như mới (99%)', desc: 'Dùng lướt, đẹp lung linh' },
                  { key: 'GOOD', title: 'Tốt (90-95%)', desc: 'Hoạt động ổn định' },
                  { key: 'FAIR', title: 'Khá (Đã dùng)', desc: 'Cũ theo thời gian' },
                ].map((item) => (
                  <button
                    type="button"
                    key={item.key}
                    onClick={() => setItemCondition(item.key)}
                    className={`p-3.5 rounded-2xl border text-left transition ${
                      itemCondition === item.key
                        ? 'border-cyan-600 bg-cyan-50/70 text-cyan-950 font-bold ring-2 ring-cyan-600/20'
                        : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{item.title}</div>
                    <div className="text-[10px] text-slate-500 mt-0.5">{item.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Bảo hành & Nhà phân phối - CHO PHÉP NHẬP CHỮ TỰ DO */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-3 border-t border-slate-100">
              {/* Warranty Free Text Input */}
              <div className="space-y-2 sm:col-span-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-cyan-600" />
                    Bảo hành chính hãng (Nhập tự do)
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">Nhấp gợi ý bên dưới hoặc tự gõ</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Còn BH chính hãng 18 tháng Mai Hoàng (Đến tháng 12/2026)..."
                  value={warrantyText}
                  onChange={(e) => setWarrantyText(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'Hết bảo hành',
                    'Còn BH 3 tháng',
                    'Còn BH 6 tháng',
                    'Còn BH 12 tháng (1 năm)',
                    'Còn BH 24 tháng (2 năm)',
                    'Còn BH 36 tháng chính hãng',
                  ].map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => setWarrantyText(tag)}
                      className={`text-[11px] px-3 py-1 rounded-xl border font-bold transition ${
                        warrantyText === tag
                          ? 'bg-cyan-600 text-white border-cyan-600 shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              {/* Nhà phân phối */}
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Building className="w-4 h-4 text-cyan-600" />
                  Hãng / Nhà phân phối
                </label>
                <input
                  type="text"
                  placeholder="Mai Hoàng, Viễn Sơn, SPC, KTC..."
                  value={distributor}
                  onChange={(e) => setDistributor(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              {/* Bao test đổi trả - CHO PHÉP NHẬP CHỮ TỰ DO */}
              <div className="space-y-2 sm:col-span-3">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Wrench className="w-4 h-4 text-cyan-600" />
                    Chính sách bao test đổi trả (Nhập tự do)
                  </span>
                  <span className="text-[10px] text-slate-400 font-normal">Nhấp gợi ý bên dưới hoặc tự gõ</span>
                </label>
                <input
                  type="text"
                  placeholder="VD: Bao test 7 ngày 1 đổi 1 hoặc hoàn tiền nếu lỗi NSX..."
                  value={testDaysText}
                  onChange={(e) => setTestDaysText(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {[
                    'Bao test 3 ngày',
                    'Bao test 7 ngày 1 đổi 1',
                    'Bao test 14 ngày',
                    'Bao test 30 ngày',
                    'Hỗ trợ cắm test trực tiếp tại nhà',
                  ].map((tag) => (
                    <button
                      type="button"
                      key={tag}
                      onClick={() => setTestDaysText(tag)}
                      className={`text-[11px] px-3 py-1 rounded-xl border font-bold transition ${
                        testDaysText === tag
                          ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                          : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2: CARD 2 - DYNAMIC HARDWARE SPECS */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-700 font-black text-sm flex items-center justify-center">
                2
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Thông Số Kỹ Thuật Chi Tiết (Hardware Specs)</h2>
                <p className="text-xs text-slate-500">Giúp người mua dễ dàng đối chiếu thông số phần cứng PC</p>
              </div>
            </div>

            {/* General Specs Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Thương hiệu / Hãng</label>
                <input
                  type="text"
                  placeholder="ASUS, MSI, Gigabyte, Intel, AMD..."
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              {/* Dynamic inputs based on Category Name/Slug */}
              {selectedCategory?.name.toLowerCase().includes('vga') || selectedCategory?.name.toLowerCase().includes('card') ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Dung lượng VRAM</label>
                    <input
                      type="text"
                      placeholder="VD: 8GB GDDR6X, 12GB..."
                      value={vram}
                      onChange={(e) => setVram(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Chuẩn VRAM / Bus</label>
                    <input
                      type="text"
                      placeholder="GDDR6X, GDDR6 256-bit..."
                      value={busSpeed}
                      onChange={(e) => setBusSpeed(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>
                </>
              ) : selectedCategory?.name.toLowerCase().includes('cpu') || selectedCategory?.name.toLowerCase().includes('vi xử lý') ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Socket CPU</label>
                    <input
                      type="text"
                      placeholder="LGA1700, AM5, AM4, LGA1200..."
                      value={socket}
                      onChange={(e) => setSocket(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Số nhân / Xung nhịp</label>
                    <input
                      type="text"
                      placeholder="6 nhân 12 luồng, 4.4GHz..."
                      value={vram}
                      onChange={(e) => setVram(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>
                </>
              ) : selectedCategory?.name.toLowerCase().includes('ram') ? (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Dung lượng RAM</label>
                    <input
                      type="text"
                      placeholder="VD: Kit 16GB (2x8GB)..."
                      value={storageCapacity}
                      onChange={(e) => setStorageCapacity(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Chuẩn RAM & Bus</label>
                    <input
                      type="text"
                      placeholder="DDR4 3200MHz, DDR5 6000MHz..."
                      value={busSpeed}
                      onChange={(e) => setBusSpeed(e.target.value)}
                      className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>
                </>
              ) : (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Thông số phụ khác</label>
                  <input
                    type="text"
                    placeholder="Nhập thông số phụ nếu có..."
                    value={busSpeed}
                    onChange={(e) => setBusSpeed(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              )}
            </div>
          </div>

          {/* STEP 3: CARD 3 - TIÊU ĐỀ, ĐỊNH GIÁ, MÔ TẢ & GIAO DỊCH */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 font-black text-sm flex items-center justify-center">
                3
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Tiêu Đề, Định Giá & Nội Dung Bài Đăng</h2>
                <p className="text-xs text-slate-500">Đặt giá bán hợp lý và mô tả chi tiết để thu hút người mua</p>
              </div>
            </div>

            {/* Title with Magic Helper */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-cyan-600" />
                  Tiêu đề bài đăng <span className="text-cyan-600">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateMagicTitle}
                  className="text-xs font-bold text-cyan-600 hover:text-cyan-700 flex items-center gap-1 bg-cyan-50 hover:bg-cyan-100 px-3 py-1.5 rounded-xl transition"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Gợi ý tiêu đề chuẩn SEO
                </button>
              </div>
              <input
                type="text"
                required
                placeholder="VD: Card màn hình RTX 3070 8GB ASUS TUF fullbox còn bảo hành 12 tháng Mai Hoàng"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-4 py-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition shadow-inner"
              />
            </div>

            {/* Price & Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <DollarSign className="w-4 h-4 text-cyan-600" />
                  Giá bán mong muốn (VNĐ) <span className="text-cyan-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="VD: 5500000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-base text-cyan-700 font-black placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-cyan-600" />
                  Khu vực giao dịch
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                >
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Hải Phòng">Hải Phòng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Bình Dương">Bình Dương</option>
                  <option value="Khác">Tỉnh thành khác</option>
                </select>
              </div>
            </div>

            {/* Contact Phone & Delivery Checkboxes */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Phone className="w-4 h-4 text-cyan-600" />
                  Số điện thoại / Zalo liên hệ trực tiếp
                </label>
                <input
                  type="text"
                  placeholder="0987654321..."
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <div className="flex flex-col sm:flex-row gap-4 pt-2 border-t border-slate-200/60">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowInPersonTest}
                    onChange={(e) => setAllowInPersonTest(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>✓ Cho phép giao dịch trực tiếp & cắm test máy tại chỗ</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowCodShipping}
                    onChange={(e) => setAllowCodShipping(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-600 focus:ring-cyan-500"
                  />
                  <span>✓ Nhận Ship COD toàn quốc (Đồng kiểm trước khi nhận)</span>
                </label>
              </div>
            </div>

            {/* Description with Magic Template Button */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Mô tả chi tiết sản phẩm <span className="text-cyan-600">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateDescriptionTemplate}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-xl transition"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Gợi ý khung mô tả chuẩn
                </button>
              </div>
              <textarea
                rows={7}
                required
                placeholder="Mô tả chi tiết tình trạng linh kiện, thời gian đã dùng, phụ kiện đi kèm, chính sách bao test/bảo hành..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-2xl text-sm font-medium text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
              />
            </div>
          </div>

          {/* STEP 4: CARD 4 - IMAGES UPLOAD */}
          <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-purple-700 font-black text-sm flex items-center justify-center">
                4
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">Hình Ảnh Thực Tế Linh Kiện (Tối Đa 6 Ảnh)</h2>
                <p className="text-xs text-slate-500">Tải lên ảnh chụp rõ nét tem bảo hành, mã seri và chân cắm</p>
              </div>
            </div>

            <ImageUpload images={images} onChange={setImages} maxFiles={6} />
          </div>

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-extrabold text-base rounded-2xl shadow-xl shadow-cyan-600/30 flex items-center justify-center gap-2 transition transform active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="w-6 h-6 animate-spin" />
                <span>Đang đăng bài viết lên hệ thống...</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-6 h-6" />
                <span>ĐĂNG BÀI VIẾT NGAY</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
