'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Cpu, PlusCircle, ArrowLeft, Loader2, CheckCircle2, AlertCircle, Sparkles, Store } from 'lucide-react';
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

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [itemCondition, setItemCondition] = useState('GOOD');
  const [listingType, setListingType] = useState('SELL');
  const [city, setCity] = useState('Hà Nội');
  const [images, setImages] = useState<Array<{ url: string; publicId: string; isPrimary?: boolean }>>([]);
  const [specifications, setSpecifications] = useState<Record<string, any>>({});

  const [loading, setLoading] = useState(false);
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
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
    setSpecifications({});
  };

  const handleSpecChange = (key: string, value: any) => {
    setSpecifications((prev) => ({
      ...prev,
      [key]: value,
    }));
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
      setError('Tiêu đề phải dài ít nhất 5 ký tự (Ví dụ: Cần mua VGA RTX 3060 12GB cũ).');
      return;
    }

    if (!description || description.trim().length < 5) {
      setError('Mô tả chi tiết bài đăng không được để trống.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = {
        categoryId: Number(selectedCategoryId),
        title,
        description,
        price: Number(price),
        itemCondition,
        listingType,
        city,
        specifications,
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

  // If user is a normal USER, default listingType to BUY (Cần mua)
  useEffect(() => {
    if (user?.role === 'USER') {
      setListingType('BUY');
    }
  }, [user]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-cyan-600 transition"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Trang chủ
          </Link>
        </div>

        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-cyan-600/20">
            <PlusCircle className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Đăng tin Bán linh kiện PC & Gear</h1>
          <p className="text-xs text-slate-500 max-w-lg mx-auto">
            Đăng bán sản phẩm chất lượng tới hàng ngàn người mua tiềm năng trên sàn giao dịch TechMarket.AI
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
          {error && (
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-3 text-rose-700 text-xs font-semibold">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Category Select */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                1. Chọn danh mục linh kiện <span className="text-cyan-600">*</span>
              </label>
              {fetchingCategories ? (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Loader2 className="w-4 h-4 animate-spin text-cyan-600" /> Đang tải danh mục...
                </div>
              ) : (
                <select
                  required
                  value={selectedCategoryId}
                  onChange={(e) => handleCategoryChange(Number(e.target.value))}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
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

            {/* Listing Type & Condition */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Nhu cầu đăng</label>
                <select
                  value={listingType}
                  onChange={(e) => setListingType(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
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

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Tình trạng</label>
                <select
                  value={itemCondition}
                  onChange={(e) => setItemCondition(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                >
                  <option value="NEW">Mới 100% (Fullbox)</option>
                  <option value="LIKE_NEW">Như mới (99%)</option>
                  <option value="GOOD">Tốt (90-95%)</option>
                  <option value="FAIR">Khá (Đã qua sử dụng)</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">Khu vực giao dịch</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600"
                >
                  <option value="Hà Nội">Hà Nội</option>
                  <option value="TP. Hồ Chí Minh">TP. Hồ Chí Minh</option>
                  <option value="Đà Nẵng">Đà Nẵng</option>
                  <option value="Hải Phòng">Hải Phòng</option>
                  <option value="Cần Thơ">Cần Thơ</option>
                  <option value="Khác">Tỉnh thành khác</option>
                </select>
              </div>
            </div>

            {/* Title & Price */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Tiêu đề bài đăng bán <span className="text-cyan-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="VD: Card màn hình RTX 3070 8GB ASUS TUF fullbox còn bảo hành 12 tháng"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Giá mong muốn (VNĐ) <span className="text-cyan-600">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  placeholder="VD: 5500000"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-cyan-700 font-extrabold placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>
            </div>

            {/* Dynamic Specifications Form Fields generated from specTemplate */}
            {selectedCategory && selectedCategory.specTemplate?.fields && (
              <div className="p-5 rounded-2xl bg-cyan-50/60 border border-cyan-200 space-y-4">
                <h3 className="text-xs font-bold text-cyan-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-600" />
                  Thông số kỹ thuật chi tiết ({selectedCategory.name})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {selectedCategory.specTemplate.fields.map((field) => (
                    <div key={field.key} className="space-y-1">
                      <label className="text-xs text-slate-700 font-semibold">{field.label}</label>
                      {field.type === 'select' && field.options ? (
                        <select
                          value={specifications[field.key] || ''}
                          onChange={(e) => handleSpecChange(field.key, e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-medium text-slate-900 focus:outline-none focus:border-cyan-600"
                        >
                          <option value="">-- Chọn {field.label} --</option>
                          {field.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={field.type === 'number' ? 'number' : 'text'}
                          value={specifications[field.key] || ''}
                          onChange={(e) => handleSpecChange(field.key, e.target.value)}
                          placeholder={`Nhập ${field.label}...`}
                          className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Mô tả chi tiết sản phẩm <span className="text-cyan-600">*</span>
              </label>
              <textarea
                rows={5}
                required
                placeholder="Mô tả chi tiết tình trạng linh kiện, thời gian đã dùng, phụ kiện đi kèm, chính sách bao test/bảo hành..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
              />
            </div>

            {/* Images Upload */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Hình ảnh thực tế linh kiện
              </label>
              <ImageUpload images={images} onChange={setImages} maxFiles={6} />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Đang đăng tin...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" />
                  <span>Đăng tin bán ngay</span>
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
