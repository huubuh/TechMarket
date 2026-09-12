'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  PlusCircle,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Phone,
  FileText,
  Tag,
  DollarSign,
  MapPin,
  Package,
  Sparkles,
  Camera,
  Layers,
  Wrench,
} from 'lucide-react';
import ImageUpload from '@/components/common/ImageUpload';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

interface CategoryOption {
  id: number;
  name: string;
  slug: string;
  children?: CategoryOption[];
}

export default function CreateListingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption | null>(null);

  // Form Core Fields
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [itemCondition, setItemCondition] = useState('LIKE_NEW_99');
  const [description, setDescription] = useState('');
  const [city, setCity] = useState('Hà Nội');
  const [contactPhone, setContactPhone] = useState('');
  const [images, setImages] = useState<Array<{ url: string; publicId: string; isPrimary?: boolean }>>([]);

  // Simplified Warranty & Policy details
  const [warrantyMonths, setWarrantyMonths] = useState('12');
  const [testDays, setTestDays] = useState('7');
  const [distributor, setDistributor] = useState('Chính hãng (Mai Hoàng / Viễn Sơn / SPC)');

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
  };

  // Quick Description Generator
  const generateDescriptionTemplate = () => {
    const condName =
      itemCondition === 'NEW_100'
        ? 'Mới 100% Nguyên seal Fullbox'
        : itemCondition === 'LIKE_NEW_99'
        ? 'Likenew 99% Đẹp như mới'
        : itemCondition === 'GOOD_90_95'
        ? 'Tốt 90-95% Đang hoạt động hoàn hảo'
        : 'Cũ theo thời gian';

    const text = `📌 TÌNH TRẠNG & MÔ TẢ LINH KIỆN:
- Tình trạng: ${condName}.
- Số lượng sản phẩm có sẵn: ${quantity} món.
- Phụ kiện kèm theo: Đầy đủ hộp, cáp & linh kiện zin.

🛡️ BẢO HÀNH & BAO TEST:
- Bảo hành chính hãng: ${warrantyMonths} Tháng (${distributor}).
- Bao test đổi trả: ${testDays} Ngày 1 đổi 1.

📍 GIAO DỊCH & SHIP COD:
- Hỗ trợ cắm test thoải mái tại chỗ.
- Ship COD toàn quốc (Cho phép xem hàng trước khi thanh toán).
- SĐT / Zalo liên hệ: ${contactPhone || 'Xem trong hồ sơ cá nhân'}`;
    setDescription(text);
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
      setError('Tiêu đề tin bán phải dài ít nhất 5 ký tự.');
      return;
    }

    if (!price || Number(price) <= 0) {
      setError('Giá bán phải lớn hơn 0 VNĐ.');
      return;
    }

    setLoading(true);
    setError(null);

    const finalSpecs = {
      warrantyMonths: `${warrantyMonths} Tháng`,
      testDays: `${testDays} Ngày`,
      distributor,
      contactPhone,
    };

    try {
      const payload = {
        categoryId: Number(selectedCategoryId),
        title,
        description,
        price: Number(price),
        quantity: Number(quantity) || 1,
        itemCondition,
        listingType: 'SELL', // Default SELL for clear marketplace posts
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
        alert('Đăng tin bán linh kiện thành công!');
        router.push(`/listings/${res.data.id}`);
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setError(err.message);
      } else {
        setError('Đăng tin thất bại.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-3">
            <Link
              href="/seller/dashboard"
              className="p-2 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:text-slate-900 transition shadow-sm"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-xl font-black text-slate-900">Đăng Tin Bán Linh Kiện PC</h1>
              <p className="text-xs text-slate-500 font-medium">Tải ảnh thực tế, đặt giá bán và số lượng sản phẩm còn hàng</p>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-600" /> Tin đăng hiển thị ngay
          </span>
        </div>

        {error && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Form Layout */}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT COLUMN: Main Specs & Info (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Category & Title Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Tag className="w-4 h-4 text-cyan-600" />
                <span>1. Chọn loại linh kiện & Tiêu đề</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Loại linh kiện *</label>
                  {fetchingCategories ? (
                    <div className="p-2.5 bg-slate-50 rounded-xl text-slate-400 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang tải danh mục...
                    </div>
                  ) : (
                    <select
                      required
                      value={selectedCategoryId}
                      onChange={(e) => handleCategoryChange(Number(e.target.value))}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-cyan-600"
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

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tiêu đề bài đăng bán *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: Card màn hình RTX 3070 8GB ASUS TUF fullbox bảo hành 12 tháng"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-extrabold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
            </div>

            {/* 2. Price, Stock Quantity & Condition Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <DollarSign className="w-4 h-4 text-cyan-600" />
                <span>2. Giá bán, Số lượng kho & Tình trạng</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1 sm:col-span-1">
                  <label className="font-bold text-slate-700">Giá mong muốn (VNĐ) *</label>
                  <input
                    type="number"
                    required
                    placeholder="VD: 5500000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-black text-cyan-700 text-xs focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số lượng hàng còn trong kho *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tình trạng linh kiện *</label>
                  <select
                    value={itemCondition}
                    onChange={(e) => setItemCondition(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  >
                    <option value="NEW_100">Mới 100% Fullbox</option>
                    <option value="LIKE_NEW_99">Likenew 99% Cực mới</option>
                    <option value="GOOD_90_95">Tốt (90-95%) Đang dùng</option>
                    <option value="FAIR_80">Bình thường (80%) Trầy xước</option>
                  </select>
                </div>
              </div>

              {/* Warranty & Test selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Bảo hành chính hãng</label>
                  <select
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="36">Còn 36 Tháng (Full BH)</option>
                    <option value="24">Còn 24 Tháng</option>
                    <option value="12">Còn 12 Tháng</option>
                    <option value="6">Còn 6 Tháng</option>
                    <option value="1">Hết bảo hành hãng</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chính sách bao test</label>
                  <select
                    value={testDays}
                    onChange={(e) => setTestDays(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="7">Bao test 7 ngày (Chốt chuẩn)</option>
                    <option value="15">Bao test 15 ngày 1 đổi 1</option>
                    <option value="30">Bao test 1 tháng</option>
                    <option value="3">Bao test 3 ngày</option>
                  </select>
                </div>
              </div>
            </div>

            {/* 3. Description Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-600" />
                  <span>3. Mô tả chi tiết sản phẩm *</span>
                </h2>

                <button
                  type="button"
                  onClick={generateDescriptionTemplate}
                  className="px-3 py-1 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-[11px] font-extrabold flex items-center gap-1 transition"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Tạo mô tả mẫu nhanh
                </button>
              </div>

              <textarea
                rows={6}
                required
                placeholder="Mô tả chi tiết tình trạng linh kiện, thời gian đã sử dụng, phụ kiện đi kèm, lịch sử bảo hành..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600 leading-relaxed"
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Images, Location & Submit (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Real Photos Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Camera className="w-4 h-4 text-cyan-600" />
                <span>Hình ảnh thực tế linh kiện *</span>
              </h2>

              <ImageUpload images={images} onChange={setImages} maxFiles={5} />
              <p className="text-[11px] text-slate-400 font-medium">Tải từ 1-5 ảnh chụp góc rõ nét của linh kiện, tem bảo hành...</p>
            </div>

            {/* Trading Location & Contact */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <MapPin className="w-4 h-4 text-cyan-600" />
                <span>Khu vực & Liên hệ</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Khu vực giao dịch *</label>
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none"
                  >
                    <option value="Hà Nội">Hà Nội</option>
                    <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                    <option value="Đà Nẵng">Đà Nẵng</option>
                    <option value="Hải Phòng">Hải Phòng</option>
                    <option value="Cần Thơ">Cần Thơ</option>
                    <option value="Toàn Quốc">Toàn Quốc (Ship COD)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số điện thoại liên hệ / Zalo *</label>
                  <input
                    type="tel"
                    required
                    placeholder="0912345678"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black text-sm rounded-2xl shadow-xl shadow-cyan-600/30 flex items-center justify-center gap-2 transition transform active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlusCircle className="w-5 h-5" />}
              <span>ĐĂNG TIN BÁN LINH KIỆN NGAY</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
