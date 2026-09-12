'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  PlusCircle,
  ArrowLeft,
  Loader2,
  AlertCircle,
  ShieldCheck,
  Tag,
  DollarSign,
  Package,
  Sparkles,
  Camera,
  Cpu,
  Plus,
  Trash2,
  List,
  CheckCircle2,
  FileText,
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

interface SpecRow {
  key: string;
  value: string;
}

const CATEGORY_SPEC_PRESETS: Record<string, Array<{ key: string; value: string }>> = {
  vga: [
    { key: 'Dung lượng VRAM', value: '8GB GDDR6' },
    { key: 'Chuẩn Bus', value: 'PCI Express 4.0' },
    { key: 'Cổng xuất hình', value: '3x DisplayPort 1.4a, 1x HDMI 2.1' },
    { key: 'Nguồn đề xuất', value: '550W' },
  ],
  cpu: [
    { key: 'Socket CPU', value: 'LGA 1700 / AM5' },
    { key: 'Số nhân / Số luồng', value: '10 Nhân / 16 Luồng' },
    { key: 'Xung nhịp tối đa', value: 'Up to 4.6 GHz' },
    { key: 'Bộ nhớ đệm L3', value: '20MB Cache' },
  ],
  ram: [
    { key: 'Dung lượng RAM', value: '16GB (2x8GB)' },
    { key: 'Chuẩn RAM', value: 'DDR4 / DDR5' },
    { key: 'Tốc độ Bus', value: '3200 MHz' },
    { key: 'Tản nhiệt', value: 'Tản nhiệt nhôm mạ kim loại' },
  ],
  mainboard: [
    { key: 'Chipset', value: 'Intel B760 / AMD B650' },
    { key: 'Socket', value: 'LGA 1700 / AM5' },
    { key: 'Kích thước Form Factor', value: 'ATX / Micro-ATX' },
    { key: 'Số khe cắm RAM', value: '4x DDR5 Slots' },
  ],
  ssd: [
    { key: 'Dung lượng', value: '500GB / 1TB' },
    { key: 'Chuẩn giao tiếp', value: 'M.2 NVMe PCIe 4.0 x4' },
    { key: 'Tốc độ đọc/ghi', value: 'Read 5000MB/s - Write 4400MB/s' },
  ],
};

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
  const [images, setImages] = useState<Array<{ url: string; publicId: string; isPrimary?: boolean }>>([]);

  // Warranty Details
  const [warrantyMonths, setWarrantyMonths] = useState('12');
  const [testDays, setTestDays] = useState('7');
  const [distributor, setDistributor] = useState('Chính hãng (Mai Hoàng / Viễn Sơn / SPC)');

  // Dynamic Key-Value Specs Table
  const [specRows, setSpecRows] = useState<SpecRow[]>([
    { key: 'Thương hiệu / Hãng', value: 'ASUS / MSI / Gigabyte' },
    { key: 'Dung lượng / Thông số', value: '8GB GDDR6' },
  ]);

  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchCategories();
  }, []);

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

    // Apply preset specs if available
    if (cat) {
      const slug = cat.slug.toLowerCase();
      let matchedPreset: SpecRow[] | null = null;
      if (slug.includes('vga') || slug.includes('card')) matchedPreset = CATEGORY_SPEC_PRESETS.vga;
      else if (slug.includes('cpu') || slug.includes('vi-xu-ly')) matchedPreset = CATEGORY_SPEC_PRESETS.cpu;
      else if (slug.includes('ram')) matchedPreset = CATEGORY_SPEC_PRESETS.ram;
      else if (slug.includes('main') || slug.includes('bo-mach')) matchedPreset = CATEGORY_SPEC_PRESETS.mainboard;
      else if (slug.includes('ssd') || slug.includes('o-cung')) matchedPreset = CATEGORY_SPEC_PRESETS.ssd;

      if (matchedPreset) {
        setSpecRows([
          { key: 'Thương hiệu / Hãng', value: 'Chính hãng' },
          ...matchedPreset,
        ]);
      }
    }
  };

  const handleAddSpecRow = () => {
    setSpecRows([...specRows, { key: '', value: '' }]);
  };

  const handleRemoveSpecRow = (index: number) => {
    setSpecRows(specRows.filter((_, i) => i !== index));
  };

  const handleSpecChange = (index: number, field: 'key' | 'value', val: string) => {
    const updated = [...specRows];
    updated[index][field] = val;
    setSpecRows(updated);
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

    // Build Structured Specifications Object
    const customSpecsMap: Record<string, string> = {};
    specRows.forEach((row) => {
      if (row.key.trim() && row.value.trim()) {
        customSpecsMap[row.key.trim()] = row.value.trim();
      }
    });

    const finalSpecs = {
      customSpecs: customSpecsMap,
      warrantyMonths: `${warrantyMonths} Tháng`,
      testDays: `${testDays} Ngày`,
      distributor,
      contactPhone: user?.phone || '',
    };

    try {
      const payload = {
        categoryId: Number(selectedCategoryId),
        title,
        description: description || 'Linh kiện hoạt động hoàn hảo, nguyên tem bảo hành.',
        price: Number(price),
        quantity: Number(quantity) || 1,
        itemCondition,
        listingType: 'SELL',
        city: user?.city || 'Hà Nội', // Automatically inherit shop city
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
              <h1 className="text-xl font-black text-slate-900">Đăng Tin Bán Linh Kiện Mới</h1>
              <p className="text-xs text-slate-500 font-medium">Nhập thông số kỹ thuật chuẩn kccshop/gearvn và đính kèm ảnh thực tế</p>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1 px-3 py-1 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-600" /> Địa chỉ Shop: {mounted ? (user?.city || 'Hà Nội') : 'Hà Nội'}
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
          {/* LEFT COLUMN: Specs Builder & Info (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Category & Title Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Tag className="w-4 h-4 text-cyan-600" />
                <span>1. Loại linh kiện & Tiêu đề sản phẩm</span>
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
                  <label className="font-bold text-slate-700">Tiêu đề sản phẩm *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: VGA Colorful iGame GeForce RTX 4060 Ultra W OC 8GB GDDR6"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-extrabold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
            </div>

            {/* 2. DYNAMIC SPECIFICATIONS BUILDER TABLE (KCCSHOP STYLE) */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <List className="w-4 h-4 text-cyan-600" />
                  <span>2. Bảng Thông Số Kỹ Thuật Chi Tiết (Custom Specs)</span>
                </h2>

                <button
                  type="button"
                  onClick={handleAddSpecRow}
                  className="px-3 py-1 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-[11px] font-extrabold flex items-center gap-1 transition"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm thông số
                </button>
              </div>

              <div className="space-y-2.5">
                {specRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Tên thông số (VD: VRAM, Socket, Cổng...)"
                      value={row.key}
                      onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                      className="w-5/12 p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-600"
                    />
                    <input
                      type="text"
                      placeholder="Giá trị (VD: 8GB GDDR6, LGA1700...)"
                      value={row.value}
                      onChange={(e) => handleSpecChange(idx, 'value', e.target.value)}
                      className="w-6/12 p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                    <button
                      type="button"
                      onClick={() => handleRemoveSpecRow(idx)}
                      className="p-2 text-slate-400 hover:text-rose-600 transition shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
              <p className="text-[11px] text-slate-400 font-medium pt-1">
                💡 Thông số này sẽ tự động hiển thị dạng Bảng Thông Số Chuyên Nghiệp trên trang sản phẩm như các sàn GearVN/KCCShop.
              </p>
            </div>

            {/* 3. Price, Stock Quantity & Condition Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <DollarSign className="w-4 h-4 text-cyan-600" />
                <span>3. Giá bán, Số lượng kho & Bảo hành</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Giá bán (VNĐ) *</label>
                  <input
                    type="number"
                    required
                    placeholder="VD: 7990000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-black text-cyan-700 text-xs focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số lượng trong kho *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tình trạng linh kiện *</label>
                  <select
                    value={itemCondition}
                    onChange={(e) => setItemCondition(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                  >
                    <option value="NEW_100">Mới 100% Fullbox</option>
                    <option value="LIKE_NEW_99">Likenew 99% Cực mới</option>
                    <option value="GOOD_90_95">Tốt (90-95%) Đang dùng</option>
                    <option value="FAIR_80">Bình thường (80%) Trầy xước</option>
                  </select>
                </div>
              </div>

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
                    <option value="7">Bao test 7 ngày 1 đổi 1</option>
                    <option value="15">Bao test 15 ngày 1 đổi 1</option>
                    <option value="30">Bao test 1 tháng</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Description Text */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-cyan-600" />
                <span>4. Ghi chú mô tả thêm (Tùy chọn)</span>
              </h2>
              <textarea
                rows={3}
                placeholder="Ghi chú thêm về ngoại hình, phụ kiện cáp sạc kèm theo..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          {/* RIGHT COLUMN: Images & Submit (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Real Photos Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Camera className="w-4 h-4 text-cyan-600" />
                <span>Hình ảnh thực tế linh kiện *</span>
              </h2>

              <ImageUpload images={images} onChange={setImages} maxFiles={5} />
              <p className="text-[11px] text-slate-400 font-medium">Tải từ 1-5 ảnh rõ nét chụp sản phẩm, góc cạnh, serial tem...</p>
            </div>

            {/* Shop Info Preview Card */}
            <div className="p-5 rounded-3xl bg-slate-900 text-white shadow-md space-y-3">
              <div className="text-xs font-black uppercase text-amber-400 flex items-center gap-1.5 border-b border-slate-800 pb-2">
                <ShieldCheck className="w-4 h-4" /> Thông tin Gian hàng mặc định
              </div>
              <div className="text-xs space-y-1 text-slate-300 font-medium">
                <div>Chủ shop: <span className="font-bold text-white">{mounted ? user?.fullName : ''}</span></div>
                <div>Khu vực đăng: <span className="font-bold text-cyan-400">{mounted ? (user?.city || 'Hà Nội') : 'Hà Nội'}</span></div>
                <div>SĐT liên hệ: <span className="font-bold text-white">{mounted ? (user?.phone || 'Theo hồ sơ shop') : ''}</span></div>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black text-sm rounded-2xl shadow-xl shadow-cyan-600/30 flex items-center justify-center gap-2 transition transform active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlusCircle className="w-5 h-5" />}
              <span>ĐĂNG SẢN PHẨM BÁN NGAY</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
