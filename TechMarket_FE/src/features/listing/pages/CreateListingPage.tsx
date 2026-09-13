import { type FormEvent, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
import { useAuth, useRouter } from "@/app/hooks";
import ImageUpload from "@/components/ui/ImageUpload";
import Link from "@/components/ui/Link";
import { listingApi } from "@/features/listing/listingApi";
import {
  flattenCategories,
  type CategoryOption,
  type CategorySpecField,
  type ListingSpecifications,
} from "@/features/listing/types";
import {
  getProvinces,
  type Province,
} from "@/services/addressLocationApi";

interface UploadedImage {
  url: string;
  publicId: string;
  isPrimary?: boolean;
}

const CONDITIONS = [
  { value: "NEW", label: "Mới" },
  { value: "LIKE_NEW", label: "Như mới" },
  { value: "GOOD", label: "Tốt" },
  { value: "FAIR", label: "Khá" },
];

const WARRANTY_SUGGESTIONS = [
  "Hết bảo hành",
  "Còn BH 3 tháng",
  "Còn BH 6 tháng",
  "Còn BH 12 tháng (1 năm)",
  "Còn BH 24 tháng (2 năm)",
  "Còn BH 36 tháng chính hãng",
];

const TEST_POLICY_SUGGESTIONS = [
  "Bao test 3 ngày",
  "Bao test 7 ngày 1 đổi 1",
  "Bao test 14 ngày",
  "Bao test 30 ngày",
  "Hỗ trợ cắm test trực tiếp tại nhà",
];

interface SpecRow {
  key: string;
  value: string;
}

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white";
const labelClass = "block text-sm font-medium text-slate-700";

function normalizeLocationName(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/thanh pho|tp|tinh/g, "")
    .replace(/[^a-z0-9]/g, "");
}

export default function CreateListingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [listingType, setListingType] = useState(
    user?.role === "USER" ? "BUY" : "SELL",
  );
  const [itemCondition, setItemCondition] = useState("GOOD");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [city, setCity] = useState(user?.city || "");
  const [customCity, setCustomCity] = useState("");
  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [warrantyText, setWarrantyText] = useState("");
  const [warrantyMonths, setWarrantyMonths] = useState("36");
  const [distributor, setDistributor] = useState("");
  const [testDaysText, setTestDaysText] = useState("");
  const [testDays, setTestDays] = useState("7");
  const [videoUrl, setVideoUrl] = useState("");
  const [pdfUrl, setPdfUrl] = useState("");
  const [allowInPersonTest, setAllowInPersonTest] = useState(false);
  const [allowCodShipping, setAllowCodShipping] = useState(false);
  const [specifications, setSpecifications] = useState<ListingSpecifications>(
    {},
  );
  const [specRows, setSpecRows] = useState<SpecRow[]>([]);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [coordinates, setCoordinates] = useState<{
    latitude?: number;
    longitude?: number;
  }>({});
  const [fetchingCategories, setFetchingCategories] = useState(true);
  const [fetchingProvinces, setFetchingProvinces] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const availableCategories = useMemo(
    () => flattenCategories(categories),
    [categories],
  );
  const selectedCategory = useMemo(
    () =>
      availableCategories.find(
        (category) => String(category.id) === selectedCategoryId,
      ) ?? null,
    [availableCategories, selectedCategoryId],
  );

  const specFields = useMemo<CategorySpecField[]>(
    () => selectedCategory?.specTemplate?.fields ?? [],
    [selectedCategory],
  );

  useEffect(() => {
    let active = true;
    const loadCategories = async () => {
      try {
        const response = await listingApi.getCategories<CategoryOption[]>();
        if (active) setCategories(response.data ?? []);
      } catch (requestError) {
        if (active)
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Không thể tải danh mục.",
          );
      } finally {
        if (active) setFetchingCategories(false);
      }
    };
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    const loadProvinces = async () => {
      try {
        const provinceList = await getProvinces();
        if (active) setProvinces(provinceList);
      } catch {
        // Users can still enter a custom city when the address service is down.
      } finally {
        if (active) setFetchingProvinces(false);
      }
    };

    void loadProvinces();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user?.role === "USER") setListingType("BUY");
    if (user?.phone) setContactPhone(user.phone);
    if (user?.city) {
      const matchedProvince = provinces.find(
        (province) =>
          normalizeLocationName(province.name) ===
          normalizeLocationName(user.city ?? ""),
      );
      if (matchedProvince) {
        setCity(matchedProvince.name);
        setCustomCity("");
      } else {
        setCity("OTHER");
        setCustomCity(user.city);
      }
    }
  }, [provinces, user]);

  useEffect(() => {
    if (
      !user ||
      (typeof user.latitude === "number" && typeof user.longitude === "number")
    )
      return;
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        setCoordinates({
          latitude: coords.latitude,
          longitude: coords.longitude,
        }),
      () => undefined,
      { enableHighAccuracy: false, maximumAge: 300000, timeout: 10000 },
    );
  }, [user]);

  const updateSpecification = (
    key: string,
    value: string | number | boolean,
  ) => {
    setSpecifications((current) => ({ ...current, [key]: value }));
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSpecifications({});
    // Category-specific fields are supplied by the backend specTemplate.
    // Custom rows remain optional and are intentionally reset for a new type.
    setSpecRows([]);
  };

  const updateSpecRow = (
    index: number,
    field: keyof SpecRow,
    value: string,
  ) => {
    setSpecRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, [field]: value } : row,
      ),
    );
  };

  const addSpecRow = () =>
    setSpecRows((current) => [...current, { key: "", value: "" }]);

  const removeSpecRow = (index: number) =>
    setSpecRows((current) =>
      current.filter((_, rowIndex) => rowIndex !== index),
    );

  const generateMagicTitle = () => {
    if (!selectedCategory) {
      setError("Vui lòng chọn danh mục linh kiện trước khi tạo tiêu đề.");
      return;
    }

    const conditionText: Record<string, string> = {
      NEW: "Mới 100% Fullbox",
      LIKE_NEW: "Like New 99%",
      GOOD: "Tốt 90-95%",
      FAIR: "Đã qua sử dụng",
    };
    const brand = String(specifications.brand ?? "").trim();
    const need = listingType === "SELL" ? "[CẦN BÁN]" : "[CẦN MUA]";
    const warranty = warrantyText.trim() ? ` (${warrantyText.trim()})` : "";
    setTitle(
      `${need} ${selectedCategory.name}${brand ? ` ${brand}` : ""} - ${conditionText[itemCondition] ?? itemCondition}${warranty}`,
    );
    setError(null);
  };

  const generateDescriptionTemplate = () => {
    const conditionText: Record<string, string> = {
      NEW: "Mới 100% nguyên seal/fullbox",
      LIKE_NEW: "Như mới 99%, ngoại hình đẹp",
      GOOD: "Hoạt động tốt và ổn định",
      FAIR: "Đã qua sử dụng, có dấu hiệu sử dụng theo thời gian",
    };

    setDescription(`📌 TÌNH TRẠNG SẢN PHẨM:
- Tình trạng: ${conditionText[itemCondition] ?? itemCondition}.
- Hàng nguyên tem, chưa qua sửa chữa, sử dụng giữ gìn kỹ lưỡng.
- Phụ kiện đi kèm: Vui lòng bổ sung hộp, sách hướng dẫn và phụ kiện đi kèm.

🛡️ CHÍNH SÁCH BẢO HÀNH & BAO TEST:
- Bảo hành: ${warrantyText.trim() || "Vui lòng liên hệ để biết thêm chi tiết"}${distributor.trim() ? ` tại ${distributor.trim()}` : ""}.
- Bao test đổi trả: ${testDaysText.trim() || "Thỏa thuận khi giao dịch"}.

🚚 GIAO DỊCH & VẬN CHUYỂN:
- ${allowInPersonTest ? "Hỗ trợ xem hàng và cắm test trực tiếp." : "Không hỗ trợ kiểm tra trực tiếp."}
- ${allowCodShipping ? "Hỗ trợ giao hàng COD và đồng kiểm." : "Chỉ giao dịch trực tiếp."}
- Số điện thoại / Zalo: ${contactPhone.trim() || "Xem trong hồ sơ cá nhân"}`);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!selectedCategoryId) {
      setError("Vui lòng chọn danh mục.");
      return;
    }
    if (user?.role === "USER" && listingType === "SELL") {
      setError("Tài khoản thường chỉ có thể đăng tin cần mua.");
      return;
    }

    const transactionCity = city === "OTHER" ? customCity.trim() : city;
    if (!transactionCity) {
      setError("Vui lòng nhập khu vực giao dịch.");
      return;
    }

    setLoading(true);
    setError(null);

    const finalSpecifications: Record<string, unknown> = { ...specifications };
    if (warrantyText.trim())
      finalSpecifications.warrantyText = warrantyText.trim();
    if (testDaysText.trim())
      finalSpecifications.testDaysText = testDaysText.trim();
    if (contactPhone.trim())
      finalSpecifications.contactPhone = contactPhone.trim();
    if (distributor.trim())
      finalSpecifications.distributor = distributor.trim();
    finalSpecifications.warrantyMonths = `${warrantyMonths} Tháng`;
    finalSpecifications.testDays = `${testDays} Ngày`;
    if (videoUrl.trim()) finalSpecifications.videoUrl = videoUrl.trim();
    if (pdfUrl.trim()) finalSpecifications.pdfUrl = pdfUrl.trim();
    const customSpecs = specRows.reduce<Record<string, string>>(
      (result, row) => {
        const key = row.key.trim();
        const value = row.value.trim();
        if (key && value) result[key] = value;
        return result;
      },
      {},
    );
    finalSpecifications.customSpecs = customSpecs;
    finalSpecifications.allowInPersonTest = allowInPersonTest;
    finalSpecifications.allowCodShipping = allowCodShipping;

    try {
      const response = await listingApi.createListing<{ id: string }>({
        categoryId: Number(selectedCategoryId),
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        quantity: Math.max(1, Number(quantity) || 1),
        itemCondition,
        listingType,
        city: transactionCity,
        latitude:
          typeof user?.latitude === "number"
            ? user.latitude
            : coordinates.latitude,
        longitude:
          typeof user?.longitude === "number"
            ? user.longitude
            : coordinates.longitude,
        specifications: finalSpecifications,
        images: images.map((image, index) => ({
          url: image.url,
          publicId: image.publicId,
          sortOrder: index,
          isPrimary: image.isPrimary || index === 0,
        })),
      });
      if (response.data?.id) router.push(`/listings/${response.data.id}`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Đăng tin thất bại. Vui lòng thử lại.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-3 sm:px-6">
      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-3 space-y-5 pb-24">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Thông tin cơ bản
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Nhu cầu
              <select
                value={listingType}
                onChange={(event) => setListingType(event.target.value)}
                className={inputClass}
              >
                {user?.role !== "USER" && <option value="SELL">Cần bán</option>}
                <option value="BUY">Cần mua</option>
              </select>
            </label>
            <label className={labelClass}>
              Danh mục <span className="text-rose-500">*</span>
              {fetchingCategories ? (
                <span className="mt-1.5 flex h-11 items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh
                  mục...
                </span>
              ) : (
                <select
                  required
                  value={selectedCategoryId}
                  onChange={(event) => handleCategoryChange(event.target.value)}
                  className={inputClass}
                >
                  <option value="">Chọn danh mục</option>
                  {availableCategories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              )}
            </label>
            <label className={labelClass}>
              Tình trạng <span className="text-rose-500">*</span>
              <select
                required
                value={itemCondition}
                onChange={(event) => setItemCondition(event.target.value)}
                className={inputClass}
              >
                {CONDITIONS.map((condition) => (
                  <option key={condition.value} value={condition.value}>
                    {condition.label}
                  </option>
                ))}
              </select>
            </label>
            <label className={labelClass}>
              Giá mong muốn <span className="text-rose-500">*</span>
              <input
                required
                type="number"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="Ví dụ: 3500000"
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Số lượng
              <input
                required
                type="number"
                min="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="1"
                className={inputClass}
              />
            </label>
            <label className={`${labelClass} sm:col-span-2`}>
              Khu vực giao dịch
              <select
                value={city}
                onChange={(event) => setCity(event.target.value)}
                className={inputClass}
              >
                <option value="">
                  {fetchingProvinces
                    ? "Đang tải tỉnh / thành phố..."
                    : "Chọn tỉnh / thành phố"}
                </option>
                {provinces.map((province) => (
                  <option key={province.code} value={province.name}>
                    {province.name}
                  </option>
                ))}
                <option value="OTHER">Tỉnh thành khác</option>
              </select>
            </label>
            {city === "OTHER" && (
              <label className={`${labelClass} sm:col-span-2`}>
                Tỉnh / thành phố khác <span className="text-rose-500">*</span>
                <input
                  required
                  value={customCity}
                  onChange={(event) => setCustomCity(event.target.value)}
                  placeholder="Nhập tỉnh / thành phố"
                  className={inputClass}
                />
              </label>
            )}
          </div>

          {user?.role === "USER" && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">
              Tài khoản thường có thể đăng tin cần mua. Để đăng bán, bạn có thể{" "}
              <Link href="/seller/register" className="font-semibold underline">
                đăng ký bán hàng
              </Link>
              .
            </p>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Nội dung tin đăng
          </h2>
          <div className="mt-5 space-y-4">
            <div className={labelClass}>
              <span className="flex items-center justify-between gap-3">
                <label htmlFor="listing-title">
                  Tiêu đề <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateMagicTitle}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Gợi ý tiêu đề SEO
                </button>
              </span>
              <input
                id="listing-title"
                required
                minLength={5}
                maxLength={255}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ví dụ: Cần bán RTX 3060 12GB còn bảo hành"
                className={inputClass}
              />
            </div>
            <div className={labelClass}>
              <span className="flex items-center justify-between gap-3">
                <label htmlFor="listing-description">
                  Mô tả <span className="text-rose-500">*</span>
                </label>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={generateDescriptionTemplate}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                  >
                    <Sparkles className="h-3.5 w-3.5" /> Tạo khung mô tả
                  </button>
                </div>
              </span>
              <textarea
                id="listing-description"
                required
                minLength={10}
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tình trạng sử dụng, phụ kiện đi kèm, cách giao dịch..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>

          {selectedCategory ? (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-semibold text-slate-800">
                Thông số sản phẩm
              </h3>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {specFields.map((field) => {
                  const value = specifications[field.key];
                  if (field.type === "boolean") {
                    return (
                      <label
                        key={field.key}
                        className="flex items-center gap-2 rounded-lg border border-slate-200 p-3 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={Boolean(value)}
                          onChange={(event) =>
                            updateSpecification(field.key, event.target.checked)
                          }
                          className="h-4 w-4 accent-cyan-600"
                        />
                        {field.label}
                      </label>
                    );
                  }
                  if (field.type === "select") {
                    return (
                      <label key={field.key} className={labelClass}>
                        {field.label}
                        <select
                          value={String(value ?? "")}
                          onChange={(event) =>
                            updateSpecification(field.key, event.target.value)
                          }
                          className={inputClass}
                        >
                          <option value="">Chọn thông tin</option>
                          {field.options?.map((option) => (
                            <option key={option} value={option}>
                              {option}
                            </option>
                          ))}
                        </select>
                      </label>
                    );
                  }
                  return (
                    <label key={field.key} className={labelClass}>
                      {field.label}
                      <input
                        type={field.type}
                        value={String(value ?? "")}
                        onChange={(event) =>
                          updateSpecification(
                            field.key,
                            field.type === "number" && event.target.value
                              ? Number(event.target.value)
                              : event.target.value,
                          )
                        }
                        placeholder={field.placeholder}
                        className={inputClass}
                      />
                    </label>
                  );
                })}
              </div>
            </div>
          ) : null}

          {selectedCategory && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Thông số tùy chọn
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Thêm các thông tin riêng của sản phẩm để người mua dễ so
                    sánh.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSpecRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm thông số
                </button>
              </div>
              <div className="mt-4 space-y-2">
                {specRows.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
                    Chưa có thông số tùy chọn.
                  </p>
                ) : (
                  specRows.map((row, index) => (
                    <div key={`${index}-${row.key}`} className="flex gap-2">
                      <input
                        value={row.key}
                        onChange={(event) =>
                          updateSpecRow(index, "key", event.target.value)
                        }
                        placeholder="Tên thông số"
                        className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400"
                      />
                      <input
                        value={row.value}
                        onChange={(event) =>
                          updateSpecRow(index, "value", event.target.value)
                        }
                        placeholder="Giá trị"
                        className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400"
                      />
                      <button
                        type="button"
                        onClick={() => removeSpecRow(index)}
                        aria-label="Xóa thông số"
                        className="rounded-lg border border-rose-200 px-2.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Hình ảnh</h2>
          <p className="mt-1 text-xs text-slate-500">
            Tối đa 6 ảnh. Ảnh đầu tiên sẽ là ảnh đại diện.
          </p>
          <div className="mt-4">
            <ImageUpload images={images} onChange={setImages} maxFiles={6} />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Video và tài liệu
            </h2>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Đính kèm video giới thiệu hoặc link datasheet để tăng độ tin cậy.
          </p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Link video (YouTube / MP4)
              <input
                type="url"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              <span className="inline-flex items-center gap-1.5">
                <FileText className="h-4 w-4 text-slate-400" /> Link datasheet /
                PDF
              </span>
              <input
                type="url"
                value={pdfUrl}
                onChange={(event) => setPdfUrl(event.target.value)}
                placeholder="https://.../datasheet.pdf"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <details className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <summary className="cursor-pointer text-base font-semibold text-slate-900">
            Liên hệ và giao dịch (không bắt buộc)
          </summary>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Số điện thoại / Zalo
              <input
                type="tel"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Hãng / Nhà phân phối
              <input
                value={distributor}
                onChange={(event) => setDistributor(event.target.value)}
                placeholder="Mai Hoàng, Viễn Sơn, SPC..."
                className={inputClass}
              />
            </label>
            <div className={`${labelClass} sm:col-span-2`}>
              <label htmlFor="warranty-text">Thông tin bảo hành</label>
              <input
                id="warranty-text"
                value={warrantyText}
                onChange={(event) => setWarrantyText(event.target.value)}
                placeholder="Ví dụ: Còn 6 tháng"
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {WARRANTY_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setWarrantyText(suggestion)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${warrantyText === suggestion ? "border-cyan-600 bg-cyan-600 text-white" : "border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-300 hover:text-cyan-700"}`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
            <label className={labelClass}>
              Thời hạn bảo hành chuẩn
              <select
                value={warrantyMonths}
                onChange={(event) => setWarrantyMonths(event.target.value)}
                className={inputClass}
              >
                <option value="36">36 tháng</option>
                <option value="24">24 tháng</option>
                <option value="12">12 tháng</option>
                <option value="6">6 tháng</option>
                <option value="0">Không bảo hành</option>
              </select>
            </label>
            <div className={`${labelClass} sm:col-span-2`}>
              <label htmlFor="test-policy">Chính sách bao test</label>
              <input
                id="test-policy"
                value={testDaysText}
                onChange={(event) => setTestDaysText(event.target.value)}
                placeholder="Ví dụ: Bao test 7 ngày"
                className={inputClass}
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {TEST_POLICY_SUGGESTIONS.map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => setTestDaysText(suggestion)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${testDaysText === suggestion ? "border-cyan-600 bg-cyan-600 text-white" : "border-slate-200 bg-slate-50 text-slate-600 hover:border-cyan-300 hover:text-cyan-700"}`}
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
            <label className={labelClass}>
              Số ngày bao test chuẩn
              <select
                value={testDays}
                onChange={(event) => setTestDays(event.target.value)}
                className={inputClass}
              >
                <option value="30">30 ngày</option>
                <option value="15">15 ngày</option>
                <option value="7">7 ngày</option>
                <option value="0">Không bao test</option>
              </select>
            </label>
          </div>
          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-6">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={allowInPersonTest}
                onChange={(event) => setAllowInPersonTest(event.target.checked)}
                className="h-4 w-4 accent-cyan-600"
              />{" "}
              Cho kiểm tra trực tiếp
            </label>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={allowCodShipping}
                onChange={(event) => setAllowCodShipping(event.target.checked)}
                className="h-4 w-4 accent-cyan-600"
              />{" "}
              Hỗ trợ giao hàng COD
            </label>
          </div>
        </details>

        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
          <button
            type="submit"
            disabled={loading || fetchingCategories}
            className="inline-flex min-w-48 items-center justify-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-cyan-600/20 transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang đăng...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> Đăng tin
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
