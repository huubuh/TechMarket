import { type FormEvent, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ListingEditorForm from "@/features/listing/components/ListingEditorForm";
import { listingApi } from "@/features/listing/services/listingApi";
import { uploadApi } from "@/features/upload/services/uploadApi";
import { useActiveIdentity } from "@/features/identity/useActiveIdentity";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import {
  flattenCategories,
  type CategoryOption,
  type CategorySpecField,
  type ListingSpecifications,
  type ManagedListingDetail,
} from "@/features/listing/types";
import {
  getProvinceCodeFromLocation,
  getProvinceName,
  useAddressProvinces,
} from "@/features/address";
import {
  CONDITIONS,
  type PdfDocument,
  type SpecRow,
  type UploadedImage,
} from "@/features/listing/config/listingFormConfig";

const inputClass = "mt-1.5 h-11 w-full bg-slate-50 focus:bg-white";
const labelClass = "block text-sm font-medium text-slate-700";
const EMPTY_CATEGORIES: CategoryOption[] = [];

export default function CreateListingPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const identity = useActiveIdentity();
  const scope = useActiveIdentityStore((state) => state.scope);
  const {
    provinceOptions,
    isLoading: provinceOptionsLoading,
    isError: provinceOptionsError,
  } = useAddressProvinces();
  const categoriesQuery = useQuery({
    queryKey: listingQueryKeys.categories,
    queryFn: async () => {
      const response = await listingApi.getCategories<CategoryOption[]>();
      return response.data ?? [];
    },
  });
  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES;
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [itemCondition, setItemCondition] = useState("GOOD");
  const listingScope = scope;
  const [provinceCode, setProvinceCode] = useState("");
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
  const fetchingCategories = categoriesQuery.isPending;
  const createListingMutation = useMutation({
    mutationFn: ({ payload, actorScope, draft }: { payload: Record<string, unknown>; actorScope: "PERSONAL" | "SHOP"; draft: boolean }) =>
      draft ? listingApi.createDraft<ManagedListingDetail>(payload, actorScope)
        : listingApi.createListing<ManagedListingDetail>(payload, actorScope),
  });
  const loading = createListingMutation.isPending;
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
    return selectedCategory?.specTemplate?.fields ?? [];
  }, [selectedCategory]);

  useEffect(() => {
    if (listingScope === 'SHOP') setContactPhone(identity.shop?.contactPhone ?? '');
    else if (user?.phone) setContactPhone(user.phone);
  }, [identity.shop?.contactPhone, listingScope, user?.phone]);

  useEffect(() => {
    if (listingScope !== 'PERSONAL') return;
    if (!provinceCode && user?.city) {
      setProvinceCode(getProvinceCodeFromLocation(user.city, provinceOptions) ?? "");
    }
  }, [listingScope, provinceCode, user?.city, provinceOptions]);

  const loadingShopAddress = listingScope === "SHOP" && identity.shopQuery.isPending;
  const shopCity =
    getProvinceName(identity.shop?.provinceCode ?? "", provinceOptions) ||
    identity.shop?.city?.trim() ||
    "";
  const pageError = error ?? (categoriesQuery.error instanceof Error
    ? categoriesQuery.error.message
    : categoriesQuery.isError
      ? "Không thể tải danh mục."
      : listingScope === 'SHOP' && identity.shopQuery.isError
        ? 'Không thể tải thông tin cửa hàng.'
        : null);

  const updateSpecification = (
    key: string,
    value: string | number | boolean,
  ) => {
    setSpecifications((current) => ({ ...current, [key]: value }));
  };

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategoryId(categoryId);
    setSpecifications({});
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
      `${selectedCategory.name}${brand ? ` ${brand}` : ""} - ${conditionText[itemCondition] ?? itemCondition}${warranty}`,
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
- ${allowInPersonTest ? "Hỗ trợ xem hàng và cắm test trực tiếp theo thỏa thuận với người bán." : "Giao dịch nhanh chóng."}
- ${allowCodShipping ? "Hỗ trợ giao hàng COD và kiểm tra hàng." : "Chỉ giao dịch nhận trực tiếp."}
- Liên hệ / Zalo: ${contactPhone.trim() || (listingScope === 'PERSONAL' ? user?.phone : '') || "Xem hồ sơ người đăng"}`);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const draft = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'draft';
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!draft && !selectedCategoryId) {
      setError("Vui lòng chọn danh mục.");
      return;
    }

    if (listingScope === 'SHOP' && (!identity.shop || identity.shop.status !== 'ACTIVE')) {
      setError(identity.shopQuery.isError
        ? 'Không thể tải thông tin cửa hàng. Vui lòng tải lại trước khi đăng.'
        : 'Đang tải thông tin cửa hàng, vui lòng thử lại sau.');
      return;
    }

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

    // Tự động gán địa chỉ chi tiết từ hồ sơ tài khoản.
    const provinceName = getProvinceName(provinceCode, provinceOptions);
    const personalListingCity = [user?.address, user?.ward, user?.district, provinceName]
      .filter((s) => Boolean(s && s.trim()))
      .join(", ") || "Chưa cập nhật khu vực";

    try {
      const response = await createListingMutation.mutateAsync({
        actorScope: listingScope,
        draft,
        payload: {
          categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
          title: draft ? title.trim() || undefined : title.trim(),
          description: draft ? description.trim() || undefined : description.trim(),
          price: price === '' ? undefined : Number(price),
          quantity: quantity === '' ? undefined : Number(quantity),
          itemCondition,
          listingScope,
          city: listingScope === "SHOP" ? shopCity || "Chưa cập nhật khu vực" : personalListingCity,
          latitude: listingScope === "PERSONAL" ? user?.latitude : undefined,
          longitude: listingScope === "PERSONAL" ? user?.longitude : undefined,
          specifications: finalSpecifications,
          images: images.map((image, index) => ({
            url: image.url,
            publicId: image.publicId,
            sortOrder: index,
            isPrimary: image.isPrimary || index === 0,
          })),
        },
      });
      await Promise.all(['listings', 'seller-dashboard-listings', 'seller-shop-products'].map((key) =>
        queryClient.invalidateQueries({ queryKey: [key] })));
      if (response.data?.id) {
        const result = draft ? 'draft' : response.data.status === 'MODERATION' ? 'submitted' : 'published';
        router.push(`/my/listings?scope=${listingScope}&listingId=${response.data.id}&result=${result}`);
      }
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Đăng tin thất bại. Vui lòng thử lại.",
      );
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-3 sm:px-6">
      {pageError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3.5 text-sm text-status-danger-strong"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">{pageError}</span>
          {listingScope === 'SHOP' && identity.shopQuery.isError && (
            <Button type="button" variant="outline" size="sm" onClick={() => void identity.shopQuery.refetch()}>
              Tải lại cửa hàng
            </Button>
          )}
        </div>
      )}

      <p className="mt-4 rounded-xl bg-slate-100 p-3 text-sm text-slate-600">
        {listingScope === 'SHOP' ? 'Tin cửa hàng đang hoạt động được đăng ngay, không cần duyệt.' : 'Tin cá nhân sẽ được admin duyệt trước khi hiển thị.'} Bạn có thể lưu nháp để hoàn thiện sau.
      </p>
      <form onSubmit={handleSubmit} className="mt-3 space-y-5 pb-24">
        {/* Thông tin cơ bản */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Thông tin sản phẩm
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div className={labelClass}>
              Nơi quản lý tin
              <p className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal text-slate-700">
                {listingScope === "SHOP" ? "Cửa hàng" : "Tài khoản cá nhân"}
              </p>
            </div>
            <Label className={labelClass}>
              Danh mục linh kiện <span className="text-status-danger">*</span>
              {fetchingCategories ? (
                <span className="mt-1.5 flex h-11 items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh
                  mục...
                </span>
              ) : (
                <Select
                  required
                  value={selectedCategoryId}
                  onValueChange={handleCategoryChange}
                >
                  <SelectTrigger aria-label="Danh mục linh kiện"><SelectValue placeholder="Chọn danh mục sản phẩm" /></SelectTrigger>
                  <SelectContent>
                  {availableCategories.map((category) => (
                    <SelectItem key={category.id} value={String(category.id)}>
                      {category.name}
                    </SelectItem>
                  ))}
                  </SelectContent>
                </Select>
              )}
            </Label>
            <Label className={labelClass}>
              Tình trạng <span className="text-status-danger">*</span>
              <Select
                required
                value={itemCondition}
                onValueChange={setItemCondition}
              >
                <SelectTrigger aria-label="Tình trạng"><SelectValue /></SelectTrigger>
                <SelectContent>
                {CONDITIONS.map((condition) => (
                  <SelectItem key={condition.value} value={condition.value}>
                    {condition.label}
                  </SelectItem>
                ))}
                </SelectContent>
              </Select>
            </Label>
            {listingScope === "PERSONAL" ? (
              <Label className={labelClass}>
                Tỉnh/thành phố <span className="text-status-danger">*</span>
                <SearchableSelect
                  required
                  disabled={provinceOptionsLoading || provinceOptionsError}
                  value={provinceCode}
                  onChange={setProvinceCode}
                  placeholder="Chọn tỉnh/thành phố"
                  searchPlaceholder="Nhập tên tỉnh/thành phố..."
                  options={provinceOptions.map((province) => ({ value: province.code, label: province.name }))}
                  inputClassName={inputClass}
                />
                {provinceOptionsError && (
                  <span className="mt-1 block text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</span>
                )}
              </Label>
            ) : (
              <div className={labelClass}>
                Địa chỉ hiển thị
                <p className="mt-1.5 flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-600">
                  {loadingShopAddress || (identity.shop?.provinceCode && provinceOptionsLoading)
                    ? "Đang tải địa chỉ cửa hàng..."
                    : shopCity || "Chưa có tỉnh/thành phố cửa hàng"}
                </p>
              </div>
            )}
            <Label className={labelClass}>
              Giá bán (VNĐ) <span className="text-status-danger">*</span>
              <Input
                required
                type="number"
                min="0"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="Ví dụ: 3500000"
                className={inputClass}
              />
            </Label>
            <Label className={labelClass}>
              Số lượng sẵn có
              <Input
                required
                type="number"
                min="1"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="1"
                className={inputClass}
              />
            </Label>
          </div>
        </section>

        <ListingEditorForm
          variant="create"
          inputClass={inputClass}
          content={{
            title,
            description,
            onTitleChange: setTitle,
            onDescriptionChange: setDescription,
            onGenerateTitle: generateMagicTitle,
            onGenerateDescription: generateDescriptionTemplate,
          }}
          specification={{
            categoryName: selectedCategory?.name,
            fields: specFields,
            values: specifications,
            rows: specRows,
            onChange: updateSpecification,
            onRowChange: updateSpecRow,
            onAddRow: addSpecRow,
            onRemoveRow: removeSpecRow,
          }}
          trade={{
            warrantyOption,
            onWarrantyOptionChange: setWarrantyOption,
            customWarrantyText,
            onCustomWarrantyTextChange: setCustomWarrantyText,
            testPolicyOption,
            onTestPolicyOptionChange: setTestPolicyOption,
            customTestDaysText,
            onCustomTestDaysTextChange: setCustomTestDaysText,
            distributor,
            onDistributorChange: setDistributor,
            contactPhone,
            onContactPhoneChange: setContactPhone,
            allowInPersonTest,
            onAllowInPersonTestChange: setAllowInPersonTest,
            allowCodShipping,
            onAllowCodShippingChange: setAllowCodShipping,
          }}
          media={{
            images,
            onImagesChange: setImages,
            videoUrl,
            onVideoUrlChange: setVideoUrl,
            pdfFiles,
            uploadingPdf,
            onPdfFileUpload: handlePdfFileUpload,
            manualPdfUrl,
            onManualPdfUrlChange: setManualPdfUrl,
            onAddManualPdfUrl: addManualPdfUrl,
            onRemovePdfFile: removePdfFile,
          }}
        />

        {/* Nút đăng tin */}
        <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-md">
          <Button type="submit" name="intent" value="draft" formNoValidate variant="outline" size="lg" disabled={loading || uploadingPdf || (listingScope === 'SHOP' && identity.shop?.status !== 'ACTIVE')}>
            Lưu nháp
          </Button>
          <Button
            type="submit"
            name="intent" value="publish"
            disabled={loading || uploadingPdf || fetchingCategories || (listingScope === 'SHOP' && identity.shop?.status !== 'ACTIVE')}
            size="lg"
            className="rounded-xl"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> {listingScope === 'SHOP' ? 'Đăng tin' : 'Gửi duyệt'}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
