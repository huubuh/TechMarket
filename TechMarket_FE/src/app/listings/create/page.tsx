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
  Plus,
  Trash2,
  List,
  CheckCircle2,
  FileText,
  Video,
  FileUp,
  Image as ImageIcon,
  Bold,
  ListFilter,
  Info,
  BadgeCheck,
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
    { key: 'Chipset / GPU', value: 'GeForce RTX 4060 / Radeon RX 7600' },
    { key: 'Dung lượng VRAM', value: '8GB GDDR6' },
    { key: 'Chuẩn Bus giao tiếp', value: 'PCI Express 4.0 x8' },
    { key: 'Cổng xuất hình', value: '3x DisplayPort 1.4a, 1x HDMI 2.1a' },
    { key: 'Công suất nguồn đề nghị', value: '550W trở lên' },
    { key: 'Kích thước card (DxRxC)', value: '250 x 118 x 42 mm' },
  ],
  cpu: [
    { key: 'Socket CPU', value: 'LGA 1700 (Intel) / AM5 (AMD)' },
    { key: 'Số nhân / Số luồng', value: '10 Nhân / 16 Luồng' },
    { key: 'Xung nhịp cơ bản', value: '2.5 GHz' },
    { key: 'Xung nhịp Boost tối đa', value: 'Up to 4.6 GHz' },
    { key: 'Bộ nhớ đệm Cache', value: '20MB L3 Cache' },
    { key: 'Công suất TDP', value: '65W (Max Turbo 148W)' },
  ],
  ram: [
    { key: 'Dung lượng RAM', value: '16GB (2x8GB Kit)' },
    { key: 'Chuẩn RAM', value: 'DDR4 / DDR5' },
    { key: 'Tốc độ Bus RAM', value: '3200 MHz / 5600 MHz' },
    { key: 'Băng thông Latency', value: 'CL16 / CL36' },
    { key: 'Tản nhiệt RAM', value: 'Tản nhiệt nhôm mạ nhám' },
  ],
  mainboard: [
    { key: 'Chipset bo mạch', value: 'Intel B760 / AMD B650' },
    { key: 'Socket hỗ trợ', value: 'LGA 1700 / AM5' },
    { key: 'Kích thước chuẩn', value: 'ATX / Micro-ATX' },
    { key: 'Loại RAM hỗ trợ', value: '4x Slot DDR5 Dual Channel' },
    { key: 'Khe cắm SSD M.2', value: '2x M.2 NVMe PCIe 4.0' },
  ],
  ssd: [
    { key: 'Loại ổ cứng', value: 'SSD M.2 NVMe 2280' },
    { key: 'Dung lượng lưu trữ', value: '500GB / 1TB / 2TB' },
    { key: 'Tốc độ đọc tuần tự', value: 'Up to 5000 MB/s' },
    { key: 'Tốc độ ghi tuần tự', value: 'Up to 4200 MB/s' },
    { key: 'Chuẩn giao tiếp', value: 'PCIe Gen4 x4' },
  ],
  psu: [
    { key: 'Công suất thực', value: '750W' },
    { key: 'Chuẩn hiệu suất', value: '80 Plus Gold Certified' },
    { key: 'Kiểu dây cáp', value: 'Full Modular (Dây tháo rời)' },
    { key: 'Kích thước chuẩn', value: 'ATX 150 x 140 x 86 mm' },
  ],
  cooler: [
    { key: 'Loại tản nhiệt', value: 'Tản nhiệt nước AIO 240mm / Tản khí' },
    { key: 'Socket hỗ trợ', value: 'Intel LGA 1700/1200, AMD AM5/AM4' },
    { key: 'Tốc độ quạt RPM', value: '800 - 1800 RPM' },
    { key: 'Đèn LED hiệu ứng', value: 'ARGB Sync 5V 3-Pin' },
  ],
  case: [
    { key: 'Chuẩn Mainboard hỗ trợ', value: 'ATX, Micro-ATX, Mini-ITX' },
    { key: 'Chất liệu khung', value: 'Thép SPCC + Kính cường lực' },
    { key: 'Hỗ trợ VGA tối đa', value: 'Chiều dài lên tới 340mm' },
    { key: 'Quạt đi kèm', value: 'Sẵn 3 quạt ARGB 120mm' },
  ],
  monitor: [
    { key: 'Kích thước màn hình', value: '27 inch Curved / Flat' },
    { key: 'Độ phân giải', value: '2K QHD (2560 x 1440)' },
    { key: 'Tần số quét Hz', value: '180Hz' },
    { key: 'Tấm nền Display', value: 'IPS Fast Response' },
    { key: 'Thời gian phản hồi', value: '1ms GTG' },
  ],
  gear: [
    { key: 'Thương hiệu / Model', value: 'Logitech / Razer / Corsair' },
    { key: 'Chuẩn kết nối', value: 'Wireless 2.4GHz + Bluetooth + USB Type-C' },
    { key: 'Màu sắc', value: 'Đen nhám / Trắng Snow' },
  ],
};

export default function CreateListingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuthStore();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | ''>('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption | null>(null);

  // Form Core Fields - 100% NEW only for compliance
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [quantity, setQuantity] = useState('1');
  const itemCondition = 'NEW'; // Locked to NEW 100%
  const [description, setDescription] = useState('');
  const [images, setImages] = useState<Array<{ url: string; publicId: string; isPrimary?: boolean }>>([]);

  // Short Component Video & PDF Datasheet Link
  const [videoUrl, setVideoUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');

  // Warranty Details
  const [warrantyMonths, setWarrantyMonths] = useState('36');
  const [testDays, setTestDays] = useState('7');
  const [distributor, setDistributor] = useState('Chính hãng (Mai Hoàng / Viễn Sơn / SPC / KCC)');

  // Dynamic Key-Value Specs Table
  const [specRows, setSpecRows] = useState<SpecRow[]>([
    { key: 'Thương hiệu / Hãng', value: 'ASUS / MSI / Gigabyte' },
    { key: 'Dung lượng / Model', value: 'Chính hãng Mới 100%' },
  ]);

  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);
  const [previewDesc, setPreviewDesc] = useState(false);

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

    // Apply preset specs based on category slug
    if (cat) {
      const slug = cat.slug.toLowerCase();
      let matchedPreset: SpecRow[] | null = null;

      if (slug.includes('vga') || slug.includes('card')) matchedPreset = CATEGORY_SPEC_PRESETS.vga;
      else if (slug.includes('cpu') || slug.includes('vi-xu-ly')) matchedPreset = CATEGORY_SPEC_PRESETS.cpu;
      else if (slug.includes('ram')) matchedPreset = CATEGORY_SPEC_PRESETS.ram;
      else if (slug.includes('main') || slug.includes('bo-mach')) matchedPreset = CATEGORY_SPEC_PRESETS.mainboard;
      else if (slug.includes('ssd') || slug.includes('o-cung') || slug.includes('hdd')) matchedPreset = CATEGORY_SPEC_PRESETS.ssd;
      else if (slug.includes('psu') || slug.includes('nguon')) matchedPreset = CATEGORY_SPEC_PRESETS.psu;
      else if (slug.includes('tan') || slug.includes('cooling') || slug.includes('quat')) matchedPreset = CATEGORY_SPEC_PRESETS.cooler;
      else if (slug.includes('case') || slug.includes('vo-may')) matchedPreset = CATEGORY_SPEC_PRESETS.case;
      else if (slug.includes('man-hinh') || slug.includes('monitor')) matchedPreset = CATEGORY_SPEC_PRESETS.monitor;
      else matchedPreset = CATEGORY_SPEC_PRESETS.gear;

      if (matchedPreset) {
        setSpecRows([
          { key: 'Thương hiệu / Nhà sản xuất', value: 'Chính hãng (Mới 100%)' },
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

  // Quick Description Formatting Toolbar
  const insertText = (before: string, after: string = '') => {
    setDescription((prev) => `${prev}\n${before}${after}`);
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
      videoUrl: videoUrl.trim(),
      pdfUrl: pdfUrl.trim(),
    };

    try {
      const payload = {
        categoryId: Number(selectedCategoryId),
        title,
        description: description || 'Linh kiện PC Mới 100% Fullbox nguyên seal chính hãng.',
        price: Number(price),
        quantity: Number(quantity) || 1,
        itemCondition: 'NEW',
        listingType: 'SELL',
        city: user?.city || 'Hà Nội',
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
        alert('Đăng tin bán linh kiện mới thành công!');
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
              <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <span>Đăng Sản Phẩm Linh Kiện Mới 100%</span>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  Chính Hãng
                </span>
              </h1>
              <p className="text-xs text-slate-500 font-medium">Bảng thông số tự động chuẩn KCCShop/GearVN & Đính kèm Video Clip thực tế</p>
            </div>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shadow-sm">
            <BadgeCheck className="w-4 h-4 text-emerald-600" /> Hàng Mới 100% Fullbox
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
          {/* LEFT COLUMN: Category, Specs & Desc (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* 1. Category & Title Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Tag className="w-4 h-4 text-cyan-600" />
                <span>1. Loại linh kiện & Tiêu đề sản phẩm</span>
              </h2>

              <div className="space-y-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Loại linh kiện * (Gợi ý thông số tự động)</label>
                  {fetchingCategories ? (
                    <div className="p-2.5 bg-slate-50 rounded-xl text-slate-400 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang tải danh mục...
                    </div>
                  ) : (
                    <select
                      required
                      value={selectedCategoryId}
                      onChange={(e) => handleCategoryChange(Number(e.target.value))}
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:border-cyan-600 shadow-inner"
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
                  <label className="font-bold text-slate-700">Tiêu đề niêm yết sản phẩm *</label>
                  <input
                    type="text"
                    required
                    placeholder="VD: VGA Colorful iGame GeForce RTX 5060 Ultra W OC 8GB GDDR6"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-extrabold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>
            </div>

            {/* 2. DYNAMIC SPECIFICATIONS BUILDER TABLE */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                    <List className="w-4 h-4 text-cyan-600" />
                    <span>2. Bảng Thông Số Kỹ Thuật Chi Tiết</span>
                  </h2>
                  <p className="text-[11px] text-slate-400 font-medium">Tự động gợi ý chuẩn theo từng loại linh kiện chọn phía trên</p>
                </div>

                <button
                  type="button"
                  onClick={handleAddSpecRow}
                  className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-700 text-[11px] font-extrabold flex items-center gap-1 transition shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" /> Thêm dòng
                </button>
              </div>

              <div className="space-y-2.5">
                {specRows.map((row, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Tên thông số (Tên field)"
                      value={row.key}
                      onChange={(e) => handleSpecChange(idx, 'key', e.target.value)}
                      className="w-5/12 p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:border-cyan-600"
                    />
                    <input
                      type="text"
                      placeholder="Giá trị (VD: 8GB GDDR6...)"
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
            </div>

            {/* 3. RICH DESCRIPTION FORMATTING & PREVIEW */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
                  <FileText className="w-4 h-4 text-cyan-600" />
                  <span>3. Ghi chú mô tả thêm sản phẩm</span>
                </h2>

                <button
                  type="button"
                  onClick={() => setPreviewDesc(!previewDesc)}
                  className="px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition"
                >
                  {previewDesc ? '✏️ Chỉnh sửa' : '👁️ Xem trước hiển thị'}
                </button>
              </div>

              {/* Formatting Toolbar */}
              {!previewDesc && (
                <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-100 rounded-2xl border border-slate-200 text-xs">
                  <button
                    type="button"
                    onClick={() => insertText('📷 **[Ảnh đính kèm]**: ', 'https://images.unsplash.com/...')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1"
                  >
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-600" /> Chèn Ảnh
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('🎥 **[Clip Demo]**: ', 'https://www.youtube.com/watch?v=...')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1"
                  >
                    <Video className="w-3.5 h-3.5 text-rose-600" /> Chèn Video Link
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('**', 'Chữ in đậm**')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1"
                  >
                    <Bold className="w-3.5 h-3.5 text-slate-700" /> In đậm
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('\n- Tính năng 1\n- Tính năng 2')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1"
                  >
                    <ListFilter className="w-3.5 h-3.5 text-slate-700" /> Danh sách
                  </button>
                  <button
                    type="button"
                    onClick={() => insertText('\n> 💡 **Ghi chú**: Cam kết nguyên seal 100% fullbox.')}
                    className="px-2.5 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-300 flex items-center gap-1"
                  >
                    <Info className="w-3.5 h-3.5 text-amber-600" /> Ô Chú ý
                  </button>
                </div>
              )}

              {previewDesc ? (
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs font-medium text-slate-800 whitespace-pre-wrap min-h-[120px]">
                  {description || 'Chưa nhập nội dung mô tả.'}
                </div>
              ) : (
                <textarea
                  rows={4}
                  placeholder="Nhập mô tả chi tiết, đặc điểm nổi bật hoặc dán liên kết hình ảnh/video mô tả sản phẩm..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-2xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: Price, Stock, Media & Submit (5 cols) */}
          <div className="lg:col-span-5 space-y-5">
            {/* Price, Stock & Condition Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-4">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <DollarSign className="w-4 h-4 text-cyan-600" />
                <span>Giá bán, Số lượng & Tình trạng</span>
              </h2>

              {/* Locked Condition Notice */}
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-emerald-800 font-extrabold">
                  <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Tình trạng: Mới 100% Fullbox</span>
                </div>
                <span className="px-2 py-0.5 bg-emerald-200 text-emerald-900 font-bold rounded-md text-[10px]">Đã khóa</span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Giá bán (VNĐ) *</label>
                  <input
                    type="number"
                    required
                    placeholder="VD: 7990000"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-black text-cyan-700 text-xs focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số lượng kho *</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Bảo hành chính hãng</label>
                  <select
                    value={warrantyMonths}
                    onChange={(e) => setWarrantyMonths(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="36">36 Tháng (Full BH hãng)</option>
                    <option value="24">24 Tháng</option>
                    <option value="12">12 Tháng</option>
                    <option value="6">6 Tháng</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Chính sách bao test</label>
                  <select
                    value={testDays}
                    onChange={(e) => setTestDays(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-semibold text-slate-800 focus:outline-none"
                  >
                    <option value="7">7 ngày 1 đổi 1</option>
                    <option value="15">15 ngày 1 đổi 1</option>
                    <option value="30">30 ngày bao test</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Real Photos Upload Card */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Camera className="w-4 h-4 text-cyan-600" />
                <span>Hình ảnh thực tế linh kiện *</span>
              </h2>

              <ImageUpload images={images} onChange={setImages} maxFiles={5} />
              <p className="text-[11px] text-slate-400 font-medium">Tải từ 1-5 ảnh rõ nét sản phẩm, tem niêm phong hộp...</p>
            </div>

            {/* Short Component Video & PDF Datasheet Links */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3 text-xs">
              <h2 className="text-xs font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <Video className="w-4 h-4 text-rose-600" />
                <span>Media & Tài liệu kỹ thuật đính kèm</span>
              </h2>

              <div className="space-y-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <Video className="w-3.5 h-3.5 text-rose-500" /> Video ngắn thực tế linh kiện (URL)
                </label>
                <input
                  type="url"
                  placeholder="https://... (MP4 < 20MB hoặc Youtube Short/Tiktok)"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
                <p className="text-[10px] text-amber-700 font-semibold">
                  ⚠️ Khuyến nghị file video ngắn dưới 20MB hoặc link Youtube/Tiktok ngắn để khách hàng dễ xem.
                </p>
              </div>

              <div className="space-y-1 pt-1">
                <label className="font-bold text-slate-700 flex items-center gap-1">
                  <FileUp className="w-3.5 h-3.5 text-blue-500" /> Link File PDF Hướng dẫn / Datasheet hãng
                </label>
                <input
                  type="url"
                  placeholder="https://... (Link file PDF tài liệu kỹ thuật)"
                  value={pdfUrl}
                  onChange={(e) => setPdfUrl(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-medium text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white font-black text-sm rounded-2xl shadow-xl shadow-cyan-600/30 flex items-center justify-center gap-2 transition transform active:scale-95 disabled:opacity-50"
            >
              {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <PlusCircle className="w-5 h-5" />}
              <span>ĐĂNG SẢN PHẨM MỚI NGAY</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
