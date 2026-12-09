import { type FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  Video,
} from "lucide-react";
import { useAuth, useParams, useRouter } from "@/app/hooks";
import ImageUpload from "@/components/ui/ImageUpload";
import PageHeader from "@/components/ui/PageHeader";
import { listingApi } from "@/features/listing/listingApi";
import { uploadApi } from "@/features/upload/uploadApi";
import {
  flattenCategories,
  type CategoryOption,
  type CategorySpecField,
  type ListingSpecifications,
} from "@/features/listing/types";

interface UploadedImage {
  url: string;
  publicId: string;
  isPrimary?: boolean;
}

interface PdfDocument {
  name: string;
  url: string;
}

interface ExistingListingDetail {
  id: string;
  title: string;
  description: string;
  price: number;
  quantity?: number;
  itemCondition: string;
  listingType: string;
  city: string;
  specifications?: Record<string, unknown>;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  seller: {
    id: string;
    phone?: string;
  };
  images: Array<{
    id: string;
    url: string;
    publicId: string;
    isPrimary: boolean;
  }>;
}

const CONDITIONS = [
  { value: "NEW", label: "Mới" },
  { value: "LIKE_NEW", label: "Như mới" },
  { value: "GOOD", label: "Tốt" },
  { value: "FAIR", label: "Khá" },
];

const WARRANTY_OPTIONS = [
  "Hết bảo hành",
  "Còn BH 3 tháng",
  "Còn BH 6 tháng",
  "Còn BH 12 tháng (1 năm)",
  "Còn BH 24 tháng (2 năm)",
  "Còn BH 36 tháng chính hãng",
  "OTHER",
];

const TEST_POLICY_OPTIONS = [
  "Bao test 7 ngày",
  "Bao test 3 ngày",
  "Bao test 14 ngày",
  "Bao test 30 ngày",
  "Không bao test",
  "OTHER",
];

const FALLBACK_SPEC_TEMPLATES: Record<string, CategorySpecField[]> = {
  laptop: [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["ASUS", "MSI", "Dell", "HP", "Lenovo", "Acer", "Apple MacBook", "Gigabyte"] },
    { key: "cpu", label: "Chip CPU", type: "text", placeholder: "VD: Core i7-13700H, Ryzen 7 7840HS, M2..." },
    { key: "ram", label: "Dung lượng RAM", type: "select", options: ["8GB", "16GB", "32GB", "64GB"] },
    { key: "storage", label: "Ổ cứng", type: "text", placeholder: "VD: SSD 512GB NVMe" },
    { key: "display_size", label: "Kích thước màn hình", type: "select", options: ["13.3 inch", "14.0 inch", "15.6 inch", "16.0 inch", "17.3 inch"] },
    { key: "vga", label: "Card đồ họa (VGA)", type: "text", placeholder: "VD: RTX 4060 8GB, RTX 3050, Card onboard" },
    { key: "weight_kg", label: "Trọng lượng (kg)", type: "number" }
  ],
  "man-hinh": [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["ASUS", "MSI", "Dell", "LG", "Samsung", "AOC", "Gigabyte", "ViewSonic"] },
    { key: "screen_size", label: "Kích thước màn hình", type: "select", options: ["24 inch", "27 inch", "32 inch", "34 inch UltraWide", "22 inch"] },
    { key: "resolution", label: "Độ phân giải", type: "select", options: ["Full HD (1920x1080)", "2K QHD (2560x1440)", "4K UHD (3840x2160)"] },
    { key: "refresh_rate", label: "Tần số quét (Hz)", type: "select", options: ["60Hz", "75Hz", "100Hz", "144Hz", "165Hz", "180Hz", "240Hz"] },
    { key: "panel_type", label: "Tấm nền", type: "select", options: ["IPS", "VA", "TN", "OLED"] }
  ],
  "ban-phim": [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["Logitech", "Razer", "Corsair", "Akko", "FL-Esports", "Keychron", "Dareu"] },
    { key: "connection", label: "Kết nối", type: "select", options: ["Có dây USB", "Wireless 2.4G + Bluetooth", "Ba chế độ (Type-C/2.4G/BT)"] },
    { key: "switch_type", label: "Loại Switch", type: "select", options: ["Red Switch (Linear)", "Blue Switch (Clicky)", "Brown Switch (Tactile)", "Custom Hotswap", "Phím cao su"] },
    { key: "layout", label: "Layout phím", type: "select", options: ["Fullsize 104 phím", "TKL 87 phím", "75%", "68/65%", "Mini 60%"] }
  ],
  chuot: [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["Logitech", "Razer", "SteelSeries", "Glorious", "Pulsar", "VGN", "Dareu"] },
    { key: "connection", label: "Kết nối", type: "select", options: ["Có dây USB", "Không dây Wireless 2.4G", "Wireless + Bluetooth"] },
    { key: "dpi", label: "Độ nhạy tối đa (DPI)", type: "number" },
    { key: "weight_g", label: "Trọng lượng (g)", type: "number" }
  ],
  "tai-nghe": [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["HyperX", "Logitech", "Razer", "SteelSeries", "Corsair", "Sony"] },
    { key: "connection", label: "Kết nối", type: "select", options: ["Jack 3.5mm", "USB 7.1", "Wireless 2.4G", "Bluetooth"] },
    { key: "design", label: "Kiểu tai nghe", type: "select", options: ["Over-ear (Chụp tai)", "In-ear (Nhét tai)", "Earbuds"] },
    { key: "has_mic", label: "Tích hợp Micro", type: "boolean" }
  ],
  "pc-nguyen-bo": [
    { key: "cpu", label: "Chip CPU", type: "text", placeholder: "VD: Intel Core i5-12400F, Ryzen 5 5600..." },
    { key: "mainboard", label: "Mainboard", type: "text", placeholder: "VD: B760M, B550..." },
    { key: "ram", label: "Dung lượng RAM", type: "select", options: ["16GB", "32GB", "64GB", "8GB"] },
    { key: "vga", label: "Card đồ họa (VGA)", type: "text", placeholder: "VD: RTX 3060 12GB, RTX 4070..." },
    { key: "storage", label: "Lưu trữ (SSD/HDD)", type: "text", placeholder: "VD: SSD 512GB NVMe" },
    { key: "psu", label: "Nguồn (PSU)", type: "text", placeholder: "VD: 650W 80 Plus Bronze" }
  ],
  "thiet-bi-mang": [
    { key: "brand", label: "Hãng sản xuất", type: "select", options: ["TP-Link", "ASUS", "Tenda", "MikroTik", "D-Link"] },
    { key: "type", label: "Loại thiết bị", type: "select", options: ["Router Wi-Fi", "Bộ phát Mesh Wi-Fi", "Switch chia mạng", "Card mạng Wi-Fi/LAN"] },
    { key: "standard", label: "Chuẩn Wi-Fi", type: "select", options: ["Wi-Fi 6 (802.11ax)", "Wi-Fi 5 (802.11ac)", "Wi-Fi 7"] }
  ]
};

interface SpecRow {
  key: string;
  value: string;
}

const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white";
const labelClass = "block text-sm font-medium text-slate-700";

export default function EditListingPage() {
  const { id = "" } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();

  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const listingType = "SELL";
  const [itemCondition, setItemCondition] = useState("GOOD");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");

  // Warranty states
  const [warrantyOption, setWarrantyOption] = useState("Còn BH 12 tháng (1 năm)");
  const [customWarrantyText, setCustomWarrantyText] = useState("");

  // Test policy states
  const [testPolicyOption, setTestPolicyOption] = useState("Bao test 7 ngày");
  const [customTestDaysText, setCustomTestDaysText] = useState("");

  const [contactPhone, setContactPhone] = useState(user?.phone || "");
  const [distributor, setDistributor] = useState("");
  const [videoUrl, setVideoUrl] = useState("");

  // Multiple PDF documents state
  const [pdfFiles, setPdfFiles] = useState<PdfDocument[]>([]);
  const [manualPdfUrl, setManualPdfUrl] = useState("");
  const [uploadingPdf, setUploadingPdf] = useState(false);

  const [allowInPersonTest, setAllowInPersonTest] = useState(true);
  const [allowCodShipping, setAllowCodShipping] = useState(true);
  const [specifications, setSpecifications] = useState<ListingSpecifications>({});
  const [specRows, setSpecRows] = useState<SpecRow[]>([]);
  const [images, setImages] = useState<UploadedImage[]>([]);

  const [initialLoading, setInitialLoading] = useState(true);
  const [saving, setSaving] = useState(false);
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

  const specFields = useMemo<CategorySpecField[]>(() => {
    if (selectedCategory?.specTemplate?.fields?.length) {
      return selectedCategory.specTemplate.fields;
    }
    if (selectedCategory?.slug) {
      const slugKey = selectedCategory.slug.toLowerCase();
      if (FALLBACK_SPEC_TEMPLATES[slugKey]) return FALLBACK_SPEC_TEMPLATES[slugKey];
    }
    return [];
  }, [selectedCategory]);

  const loadData = useCallback(async () => {
    setInitialLoading(true);
    setError(null);
    try {
      const [catRes, listRes] = await Promise.all([
        listingApi.getCategories<CategoryOption[]>(),
        listingApi.getListing<ExistingListingDetail>(id),
      ]);

      const fetchedCategories = catRes.data ?? [];
      setCategories(fetchedCategories);

      const listingData = listRes.data;
      if (!listingData) throw new Error("Tin đăng không tồn tại.");

      // Check ownership
      if (user && listingData.seller.id !== user.id && user.role !== "ADMIN") {
        throw new Error("Bạn không có quyền chỉnh sửa tin đăng này.");
      }

      // Pre-fill states
      setSelectedCategoryId(String(listingData.category.id));
      setItemCondition(listingData.itemCondition);
      setTitle(listingData.title);
      setDescription(listingData.description);
      setPrice(String(listingData.price));
      setQuantity(String(listingData.quantity ?? 1));

      if (listingData.images?.length) {
        setImages(
          listingData.images.map((img) => ({
            url: img.url,
            publicId: img.publicId,
            isPrimary: img.isPrimary,
          })),
        );
      }

      const specs = (listingData.specifications ?? {}) as ListingSpecifications;
      setSpecifications(specs);

      // Restore Warranty option
      const wText = String(specs.warrantyText || specs.warrantyMonths || "");
      if (wText) {
        if (WARRANTY_OPTIONS.includes(wText)) {
          setWarrantyOption(wText);
          setCustomWarrantyText("");
        } else {
          setWarrantyOption("OTHER");
          setCustomWarrantyText(wText);
        }
      }

      // Restore Test policy option
      const tText = String(specs.testDaysText || specs.testDays || "");
      if (tText) {
        if (TEST_POLICY_OPTIONS.includes(tText)) {
          setTestPolicyOption(tText);
          setCustomTestDaysText("");
        } else {
          setTestPolicyOption("OTHER");
          setCustomTestDaysText(tText);
        }
      }

      setDistributor(String(specs.distributor || ""));
      setContactPhone(String(specs.contactPhone || listingData.seller.phone || user?.phone || ""));
      setVideoUrl(String(specs.videoUrl || ""));
      setAllowInPersonTest(Boolean(specs.allowInPersonTest ?? true));
      setAllowCodShipping(Boolean(specs.allowCodShipping ?? true));

      // Restore PDF files
      if (Array.isArray(specs.pdfFiles) && specs.pdfFiles.length > 0) {
        setPdfFiles(specs.pdfFiles as PdfDocument[]);
      } else if (typeof specs.pdfUrl === "string" && specs.pdfUrl.trim()) {
        setPdfFiles([{ name: "Datasheet / Tài liệu PDF", url: specs.pdfUrl.trim() }]);
      }

      // Restore Custom Spec Rows
      if (specs.customSpecs && typeof specs.customSpecs === "object") {
        const rows: SpecRow[] = Object.entries(
          specs.customSpecs as Record<string, string>,
        ).map(([key, value]) => ({ key, value }));
        setSpecRows(rows);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Không thể tải dữ liệu tin đăng.",
      );
    } finally {
      setInitialLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const updateSpecification = (
    key: string,
    value: string | number | boolean,
  ) => {
    setSpecifications((current) => ({ ...current, [key]: value }));
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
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

  const handlePdfFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(event.target.files || []);
    if (selectedFiles.length === 0) return;

    setUploadingPdf(true);
    setError(null);
    try {
      const newDocs: PdfDocument[] = [];
      for (const file of selectedFiles) {
        const response = await uploadApi.uploadFile(file);
        const uploadedUrl = response.data?.secure_url || response.data?.url || "";
        if (uploadedUrl) {
          newDocs.push({
            name: file.name,
            url: uploadedUrl,
          });
        }
      }
      setPdfFiles((current) => [...current, ...newDocs]);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Tải file PDF thất bại. Vui lòng thử lại.",
      );
    } finally {
      setUploadingPdf(false);
      event.target.value = "";
    }
  };

  const addManualPdfUrl = () => {
    const url = manualPdfUrl.trim();
    if (!url) return;
    const fileName = url.split("/").pop() || "Tài liệu PDF";
    setPdfFiles((current) => [...current, { name: fileName, url }]);
    setManualPdfUrl("");
  };

  const removePdfFile = (index: number) => {
    setPdfFiles((current) => current.filter((_, idx) => idx !== index));
  };

  const effectiveWarrantyText = useMemo(() => {
    if (warrantyOption === "OTHER") {
      return customWarrantyText.trim();
    }
    return warrantyOption;
  }, [warrantyOption, customWarrantyText]);

  const effectiveTestDaysText = useMemo(() => {
    if (testPolicyOption === "OTHER") {
      return customTestDaysText.trim();
    }
    return testPolicyOption;
  }, [testPolicyOption, customTestDaysText]);

  const generateMagicTitle = () => {
    if (!selectedCategory) {
      setError("Vui lòng chọn danh mục sản phẩm trước khi tạo tiêu đề.");
      return;
    }

    const conditionText: Record<string, string> = {
      NEW: "Mới 100% Fullbox",
      LIKE_NEW: "Like New 99%",
      GOOD: "Tốt 90-95%",
      FAIR: "Đã qua sử dụng",
    };
    const brand = String(specifications.brand ?? "").trim();
    const warranty = effectiveWarrantyText ? ` (${effectiveWarrantyText})` : "";
    setTitle(
      `[CẦN BÁN] ${selectedCategory.name}${brand ? ` ${brand}` : ""} - ${conditionText[itemCondition] ?? itemCondition}${warranty}`,
    );
    setError(null);
  };

  const generateDescriptionTemplate = () => {
    const conditionText: Record<string, string> = {
      NEW: "Mới 100% nguyên seal/fullbox",
      LIKE_NEW: "Như mới 99%, ngoại hình đẹp",
      GOOD: "Hoạt động tốt và ổn định",
      FAIR: "Đã qua sử dụng, hoạt động bình thường",
    };

    setDescription(`📌 TÌNH TRẠNG SẢN PHẨM:
- Tình trạng: ${conditionText[itemCondition] ?? itemCondition}.
- Sản phẩm hoạt động ổn định, giữ gìn kỹ lưỡng.

🛡️ CHÍNH SÁCH BẢO HÀNH & BAO TEST:
- Bảo hành: ${effectiveWarrantyText || "Thỏa thuận"}${distributor.trim() ? ` (Hàng ${distributor.trim()})` : ""}.
- Bao test đổi trả: ${effectiveTestDaysText || "Thỏa thuận khi giao dịch"}.

🚚 GIAO DỊCH & VẬN CHUYỂN:
- ${allowInPersonTest ? "Hỗ trợ xem hàng và cắm test trực tiếp tại địa chỉ shop." : "Giao dịch nhanh chóng."}
- ${allowCodShipping ? "Hỗ trợ giao hàng COD và kiểm tra hàng." : "Chỉ giao dịch nhận trực tiếp."}
- Liên hệ / Zalo: ${contactPhone.trim() || user?.phone || "Xem trong hồ sơ shop"}`);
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

    setSaving(true);
    setError(null);

    const finalSpecifications: Record<string, unknown> = { ...specifications };
    if (effectiveWarrantyText)
      finalSpecifications.warrantyText = effectiveWarrantyText;
    if (effectiveTestDaysText)
      finalSpecifications.testDaysText = effectiveTestDaysText;
    if (contactPhone.trim())
      finalSpecifications.contactPhone = contactPhone.trim();
    if (distributor.trim())
      finalSpecifications.distributor = distributor.trim();
    if (videoUrl.trim()) finalSpecifications.videoUrl = videoUrl.trim();

    if (pdfFiles.length > 0) {
      finalSpecifications.pdfFiles = pdfFiles;
      finalSpecifications.pdfUrl = pdfFiles[0].url;
    } else {
      delete finalSpecifications.pdfFiles;
      delete finalSpecifications.pdfUrl;
    }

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

    const shopCity = [user?.address, user?.ward, user?.district, user?.city]
      .filter((s) => Boolean(s && s.trim()))
      .join(", ") || user?.city || "Chưa cập nhật địa chỉ shop";

    try {
      await listingApi.updateListing(id, {
        categoryId: Number(selectedCategoryId),
        title: title.trim(),
        description: description.trim(),
        price: Number(price),
        quantity: Math.max(1, Number(quantity) || 1),
        itemCondition,
        listingType,
        city: shopCity,
        specifications: finalSpecifications,
        images: images.map((image, index) => ({
          url: image.url,
          publicId: image.publicId,
          sortOrder: index,
          isPrimary: image.isPrimary || index === 0,
        })),
      });

      router.push(`/listings/${id}`);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Cập nhật tin đăng thất bại. Vui lòng thử lại.",
      );
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center text-sm text-slate-500">
        <Loader2 className="mx-auto h-6 w-6 animate-spin text-cyan-600" />
        <p className="mt-2 font-medium">Đang tải dữ liệu tin đăng...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-3 sm:px-6">
      <PageHeader
        title="Chỉnh sửa tin đăng"
        description="Cập nhật toàn bộ thông tin chi tiết, giá bán, hình ảnh và tài liệu sản phẩm."
        backHref={`/listings/${id}`}
        backLabel="Xem bài đăng"
      />

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-5 pb-24">
        {/* Thông tin sản phẩm */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Thông tin sản phẩm
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Danh mục linh kiện <span className="text-rose-500">*</span>
              <select
                required
                value={selectedCategoryId}
                onChange={(event) => handleCategoryChange(event.target.value)}
                className={inputClass}
              >
                <option value="">Chọn danh mục sản phẩm</option>
                {availableCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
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
              Giá bán (VNĐ) <span className="text-rose-500">*</span>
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
              Số lượng sẵn có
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
          </div>
        </section>

        {/* Nội dung tin đăng */}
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
                  <Sparkles className="h-3.5 w-3.5" /> Gợi ý tiêu đề chuẩn
                </button>
              </span>
              <input
                id="listing-title"
                required
                minLength={5}
                maxLength={255}
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ví dụ: [CẦN BÁN] VGA RTX 3060 12GB - Mới 99% còn bảo hành 12 tháng"
                className={inputClass}
              />
            </div>
            <div className={labelClass}>
              <span className="flex items-center justify-between gap-3">
                <label htmlFor="listing-description">
                  Mô tả sản phẩm <span className="text-rose-500">*</span>
                </label>
                <button
                  type="button"
                  onClick={generateDescriptionTemplate}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Tạo mẫu mô tả nhanh
                </button>
              </span>
              <textarea
                id="listing-description"
                required
                minLength={10}
                rows={6}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Mô tả chi tiết tình trạng sản phẩm, phụ kiện kèm theo..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white"
              />
            </div>
          </div>

          {selectedCategory && specFields.length > 0 && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <h3 className="text-sm font-semibold text-slate-800">
                Thông số kĩ thuật ({selectedCategory.name})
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
          )}

          {selectedCategory && (
            <div className="mt-6 border-t border-slate-100 pt-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800">
                    Thông số bổ sung
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Thêm các thông số kỹ thuật tùy chỉnh khác (nếu cần).
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addSpecRow}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3 py-1.5 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
                >
                  <Plus className="h-3.5 w-3.5" /> Thêm dòng
                </button>
              </div>
              <div className="mt-3 space-y-2">
                {specRows.map((row, index) => (
                  <div key={`${index}-${row.key}`} className="flex gap-2">
                    <input
                      value={row.key}
                      onChange={(event) =>
                        updateSpecRow(index, "key", event.target.value)
                      }
                      placeholder="Tên thông số (VD: LED RGB)"
                      className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm outline-none focus:border-cyan-400"
                    />
                    <input
                      value={row.value}
                      onChange={(event) =>
                        updateSpecRow(index, "value", event.target.value)
                      }
                      placeholder="Giá trị (VD: Có)"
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
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Bảo hành & Giao dịch */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Bảo hành & Giao dịch
            </h2>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className={labelClass}>
              <label htmlFor="warranty-select">Thông tin bảo hành</label>
              <select
                id="warranty-select"
                value={warrantyOption}
                onChange={(event) => setWarrantyOption(event.target.value)}
                className={inputClass}
              >
                {WARRANTY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === "OTHER" ? "Khác (Nhập tùy chỉnh)" : opt}
                  </option>
                ))}
              </select>
              {warrantyOption === "OTHER" && (
                <input
                  type="text"
                  required
                  value={customWarrantyText}
                  onChange={(event) => setCustomWarrantyText(event.target.value)}
                  placeholder="Nhập thông tin bảo hành (VD: Còn BH 33 tháng)"
                  className="mt-2 h-10 w-full rounded-lg border border-cyan-300 bg-white px-3 text-sm outline-none focus:border-cyan-500"
                />
              )}
            </div>

            <div className={labelClass}>
              <label htmlFor="test-policy-select">Chính sách bao test</label>
              <select
                id="test-policy-select"
                value={testPolicyOption}
                onChange={(event) => setTestPolicyOption(event.target.value)}
                className={inputClass}
              >
                {TEST_POLICY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt === "OTHER" ? "Khác (Nhập tùy chỉnh)" : opt}
                  </option>
                ))}
              </select>
              {testPolicyOption === "OTHER" && (
                <input
                  type="text"
                  required
                  value={customTestDaysText}
                  onChange={(event) => setCustomTestDaysText(event.target.value)}
                  placeholder="Nhập thời gian bao test (VD: Bao test 45 ngày)"
                  className="mt-2 h-10 w-full rounded-lg border border-cyan-300 bg-white px-3 text-sm outline-none focus:border-cyan-500"
                />
              )}
            </div>

            <label className={labelClass}>
              Hãng / Nhà phân phối (Tùy chọn)
              <input
                value={distributor}
                onChange={(event) => setDistributor(event.target.value)}
                placeholder="VD: Mai Hoàng, Viễn Sơn, SPC..."
                className={inputClass}
              />
            </label>

            <label className={labelClass}>
              Số điện thoại / Zalo liên hệ
              <input
                type="tel"
                value={contactPhone}
                onChange={(event) => setContactPhone(event.target.value)}
                placeholder="Nhập số điện thoại liên hệ"
                className={inputClass}
              />
            </label>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:gap-6 border-t border-slate-100 pt-4">
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowInPersonTest}
                onChange={(event) => setAllowInPersonTest(event.target.checked)}
                className="h-4 w-4 accent-cyan-600 rounded"
              />
              Cho kiểm tra / cắm test trực tiếp
            </label>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={allowCodShipping}
                onChange={(event) => setAllowCodShipping(event.target.checked)}
                className="h-4 w-4 accent-cyan-600 rounded"
              />
              Hỗ trợ giao hàng COD
            </label>
          </div>
        </section>

        {/* Hình ảnh */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">Hình ảnh sản phẩm</h2>
          <p className="mt-1 text-xs text-slate-500">
            Tối đa 6 ảnh. Ảnh đầu tiên sẽ làm ảnh đại diện cho tin đăng.
          </p>
          <div className="mt-4">
            <ImageUpload images={images} onChange={setImages} maxFiles={6} />
          </div>
        </section>

        {/* Video & Tài liệu PDF */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <Video className="h-5 w-5 text-cyan-600" />
            <h2 className="text-base font-semibold text-slate-900">
              Video & Tài liệu đính kèm (Tùy chọn)
            </h2>
          </div>

          <div className="mt-4 space-y-4">
            <label className={labelClass}>
              Link Video giới thiệu (YouTube / MP4)
              <input
                type="url"
                value={videoUrl}
                onChange={(event) => setVideoUrl(event.target.value)}
                placeholder="https://youtube.com/watch?v=..."
                className={inputClass}
              />
            </label>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-1.5">
                    <FileText className="h-4 w-4 text-cyan-600" /> Tài liệu & Datasheet PDF
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Tải lên một hoặc nhiều file PDF (Datasheet, sách HDSD, phiếu bảo hành...)
                  </p>
                </div>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-3.5 py-2 text-xs font-semibold text-cyan-700 transition hover:bg-cyan-100">
                  {uploadingPdf ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Đang tải file PDF...
                    </>
                  ) : (
                    <>
                      <Upload className="h-3.5 w-3.5" /> Tải file PDF từ máy
                    </>
                  )}
                  <input
                    type="file"
                    multiple
                    accept=".pdf,application/pdf"
                    disabled={uploadingPdf}
                    onChange={handlePdfFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Dán link tay tùy chọn */}
              <div className="mt-3 flex gap-2">
                <input
                  type="url"
                  value={manualPdfUrl}
                  onChange={(event) => setManualPdfUrl(event.target.value)}
                  placeholder="Hoặc dán đường dẫn link PDF (https://.../datasheet.pdf)"
                  className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs outline-none focus:border-cyan-400"
                />
                <button
                  type="button"
                  onClick={addManualPdfUrl}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Thêm link
                </button>
              </div>

              {/* Danh sách các file PDF đã tải/đính kèm */}
              {pdfFiles.length > 0 && (
                <ul className="mt-3 space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                  {pdfFiles.map((doc, index) => (
                    <li
                      key={`${doc.url}-${index}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-2.5 text-xs font-medium text-slate-700 shadow-sm"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText className="h-4 w-4 shrink-0 text-rose-600" />
                        <span className="truncate font-semibold text-slate-800">{doc.name}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-cyan-700 font-semibold hover:underline shrink-0"
                        >
                          Mở file PDF
                        </a>
                        <button
                          type="button"
                          onClick={() => removePdfFile(index)}
                          className="rounded p-1 text-rose-600 hover:bg-rose-50"
                          aria-label="Xóa file PDF"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* Nút cập nhật tin */}
        <div className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-w-48 items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-cyan-600/25 transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu thay đổi...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> Lưu thay đổi
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
