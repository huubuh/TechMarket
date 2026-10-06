import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useParams, useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ListingSelectField from "@/features/listing/components/ListingSelectField";
import SearchableSelect from "@/components/ui/SearchableSelect";
import PageHeader from "@/components/ui/PageHeader";
import ListingEditorForm from "@/features/listing/components/ListingEditorForm";
import ListingStatusBadge from "@/features/listing/components/ListingStatusBadge";
import ListingManagementActions from "@/features/listing/components/ListingManagementActions";
import ListingContentPreview from "@/features/listing/components/ListingContentPreview";
import { buildListingSpecifications } from '@/features/listing/utils/listingFormUtils';
import { listingApi } from "@/features/listing/services/listingApi";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { uploadApi } from "@/features/upload/services/uploadApi";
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
  TEST_POLICY_OPTIONS,
  WARRANTY_OPTIONS,
  type PdfDocument,
  type SpecRow,
  type UploadedImage,
} from "@/features/listing/config/listingFormConfig";

type ExistingListingDetail = ManagedListingDetail;



const inputClass =
  "mt-1.5 h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none transition focus:border-cyan-400 focus:bg-white";
const labelClass = "block text-sm font-medium text-slate-700";
const EMPTY_CATEGORIES: CategoryOption[] = [];

export default function EditListingPage() {
  const { id = "" } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setScope = useActiveIdentityStore((state) => state.setScope);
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
  const listingQuery = useQuery({
    queryKey: listingQueryKeys.detail(id),
    enabled: Boolean(id),
    queryFn: async () => {
      const response = await listingApi.getListing<ExistingListingDetail>(id);
      if (!response.data) throw new Error("Tin đăng không tồn tại.");
      return response.data;
    },
  });
  const updateListingMutation = useMutation({
    mutationFn: async ({ payload, actorScope, draft, submit }: { payload: Record<string, unknown>; actorScope: "PERSONAL" | "SHOP"; draft: boolean; submit: boolean }) => {
      const response = draft
        ? await listingApi.saveDraft<ManagedListingDetail>(id, payload, actorScope)
        : await listingApi.updateListing<ManagedListingDetail>(id, payload, actorScope);
      if (submit && response.data && (['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(response.data.status)
          || response.data.pendingStatus === 'DRAFT' || response.data.pendingStatus === 'REJECTED')) {
        // Lưu trước khi gửi; lỗi gửi duyệt không làm mất nội dung vừa lưu.
        queryClient.setQueryData(listingQueryKeys.detail(id), response.data);
        return listingApi.submitListing<ManagedListingDetail>(id, actorScope);
      }
      return response;
    },
  });
  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES;
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [itemCondition, setItemCondition] = useState("GOOD");
  const [listingScopeState, setListingScope] = useState<"PERSONAL" | "SHOP">("PERSONAL");
  const listingScope = listingQuery.data?.listingScope ?? listingScopeState;
  const currentListing = listingQuery.data;
  const primaryPending = currentListing?.status === 'MODERATION';
  const expired = currentListing?.status === 'EXPIRED';
  const revisionPending = currentListing?.pendingStatus === 'MODERATION';
  const editableRevision = currentListing?.pendingStatus === 'DRAFT' || currentListing?.pendingStatus === 'REJECTED';
  const draftEditable = Boolean(currentListing && !currentListing.pendingContent && ['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(currentListing.status));
  const contentLocked = primaryPending || revisionPending || expired;
  const [provinceCode, setProvinceCode] = useState("");
  const [listingCity, setListingCity] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const initialQuantityRef = useRef<number | null>(null);
  const initialContentRef = useRef<Record<string, unknown>>({});
  const shouldHydrateListingRef = useRef(true);
  const [hydrationVersion, setHydrationVersion] = useState(0);
  const [stockConflict, setStockConflict] = useState(false);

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

  const initialLoading = categoriesQuery.isPending || listingQuery.isPending;
  const saving = updateListingMutation.isPending;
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
  const pageError = error ?? (
    listingQuery.error instanceof Error
      ? listingQuery.error.message
      : categoriesQuery.error instanceof Error
        ? categoriesQuery.error.message
        : listingQuery.isError || categoriesQuery.isError
          ? "Không thể tải dữ liệu tin đăng."
          : null
  );

  useEffect(() => {
    const listingData = listingQuery.data;
    if (!listingData || !shouldHydrateListingRef.current) return;
    shouldHydrateListingRef.current = false;

    if (user && listingData.seller.id !== user.id) {
      setError("Bạn không có quyền chỉnh sửa tin đăng này.");
      return;
    }

    const editContent = listingData.pendingContent ?? listingData;
    const categoryId = listingData.pendingContent ? editContent.categoryId : listingData.category?.id;
    setSelectedCategoryId(categoryId == null ? '' : String(categoryId));
    setItemCondition(editContent.itemCondition ?? 'GOOD');
    const itemScope = listingData.listingScope ?? "PERSONAL";
    setListingScope(itemScope);
    setScope(itemScope);
    setListingCity(editContent.city ?? '');
    setProvinceCode("");
    setTitle(editContent.title ?? '');
    setDescription(editContent.description ?? '');
    setPrice(listingData.price == null ? '' : String(listingData.price));
    setQuantity(String(listingData.quantity ?? 1));
    initialQuantityRef.current = listingData.quantity ?? 1;
    setImages(
      (editContent.images ?? []).map((img) => ({
        url: img.url,
        publicId: img.publicId ?? '',
        isPrimary: img.isPrimary ?? false,
      })),
    );

    const specs = (editContent.specifications ?? {}) as ListingSpecifications;
    setSpecifications(specs);
    const warrantyText = String(specs.warrantyText || specs.warrantyMonths || "");
    if (warrantyText) {
      if (WARRANTY_OPTIONS.includes(warrantyText)) {
        setWarrantyOption(warrantyText);
        setCustomWarrantyText("");
      } else {
        setWarrantyOption("OTHER");
        setCustomWarrantyText(warrantyText);
      }
    } else { setWarrantyOption('Còn BH 12 tháng (1 năm)'); setCustomWarrantyText(''); }

    const testDaysText = String(specs.testDaysText || specs.testDays || "");
    if (testDaysText) {
      if (TEST_POLICY_OPTIONS.includes(testDaysText)) {
        setTestPolicyOption(testDaysText);
        setCustomTestDaysText("");
      } else {
        setTestPolicyOption("OTHER");
        setCustomTestDaysText(testDaysText);
      }
    } else { setTestPolicyOption('Bao test 7 ngày'); setCustomTestDaysText(''); }

    setDistributor(String(specs.distributor || ""));
    setContactPhone(String(specs.contactPhone || listingData.seller.phone || user?.phone || ""));
    setVideoUrl(String(specs.videoUrl || ""));
    setAllowInPersonTest(Boolean(specs.allowInPersonTest ?? true));
    setAllowCodShipping(Boolean(specs.allowCodShipping ?? true));

    if (Array.isArray(specs.pdfFiles) && specs.pdfFiles.length > 0) {
      setPdfFiles(specs.pdfFiles as PdfDocument[]);
    } else if (typeof specs.pdfUrl === "string" && specs.pdfUrl.trim()) {
      setPdfFiles([{ name: "Datasheet / Tài liệu PDF", url: specs.pdfUrl.trim() }]);
    } else {
      setPdfFiles([]);
    }

    if (specs.customSpecs && typeof specs.customSpecs === "object") {
      const rows: SpecRow[] = Object.entries(
        specs.customSpecs as Record<string, string>,
      ).map(([key, value]) => ({ key, value }));
      setSpecRows(rows);
    } else {
      setSpecRows([]);
    }
    const initialPdfs: PdfDocument[] = Array.isArray(specs.pdfFiles) && specs.pdfFiles.length
      ? specs.pdfFiles as PdfDocument[]
      : typeof specs.pdfUrl === 'string' && specs.pdfUrl.trim() ? [{ name: 'Datasheet / Tài liệu PDF', url: specs.pdfUrl.trim() }] : [];
    initialContentRef.current = {
      categoryId, title: editContent.title?.trim() ?? '', description: editContent.description?.trim() ?? '',
      itemCondition: editContent.itemCondition ?? 'GOOD', city: editContent.city ?? undefined,
      specifications: buildListingSpecifications(specs, {
        warrantyText: warrantyText || 'Còn BH 12 tháng (1 năm)', testDaysText: testDaysText || 'Bao test 7 ngày',
        contactPhone: String(specs.contactPhone || listingData.seller.phone || user?.phone || ''),
        distributor: String(specs.distributor || ''), videoUrl: String(specs.videoUrl || ''), pdfFiles: initialPdfs,
        specRows: specs.customSpecs && typeof specs.customSpecs === 'object' ? Object.entries(specs.customSpecs).map(([key, value]) => ({ key, value: String(value) })) : [],
        allowInPersonTest: Boolean(specs.allowInPersonTest ?? true), allowCodShipping: Boolean(specs.allowCodShipping ?? true),
      }),
      images: (editContent.images ?? []).map((image, index) => ({ url: image.url, publicId: image.publicId ?? '', sortOrder: index, isPrimary: image.isPrimary || index === 0 })),
    };
  }, [hydrationVersion, listingQuery.data, setScope, user]);

  const reloadListingAfterStockConflict = async (afterAction = false) => {
    if (!afterAction && !window.confirm("Tải lại dữ liệu mới? Các thay đổi chưa lưu trong biểu mẫu sẽ bị thay thế.")) return;
    shouldHydrateListingRef.current = true;
    const result = await listingQuery.refetch();
    if (result.isSuccess && result.data) {
      setError(null);
      setStockConflict(false);
      setHydrationVersion((version) => version + 1);
      return;
    }

    shouldHydrateListingRef.current = false;
    setError("Không thể tải tồn kho mới. Hãy thử lại trước khi lưu.");
  };

  useEffect(() => {
    if (listingScope !== "PERSONAL") return;
    if (!provinceCode && provinceOptions.length > 0) {
      setProvinceCode(
        getProvinceCodeFromLocation(listingCity, provinceOptions) ??
          getProvinceCodeFromLocation(user?.city, provinceOptions) ??
          "",
      );
    }
  }, [listingCity, listingScope, provinceCode, provinceOptions, user?.city]);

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
- Liên hệ / Zalo: ${contactPhone.trim() || user?.phone || "Xem hồ sơ người đăng"}`);
    setError(null);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (primaryPending || expired) return;
    const saveAsDraft = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'draft';
    const stockOnly = revisionPending || (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'stock';
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!saveAsDraft && !stockOnly && !selectedCategoryId) {
      setError("Vui lòng chọn danh mục.");
      return;
    }

    setError(null);

    const finalSpecifications = buildListingSpecifications(specifications, {
      warrantyText: effectiveWarrantyText, testDaysText: effectiveTestDaysText, contactPhone,
      distributor, videoUrl, pdfFiles, specRows, allowInPersonTest, allowCodShipping,
    });

    const provinceName = getProvinceName(provinceCode, provinceOptions);
    const personalListingCity = [user?.address, user?.ward, user?.district, provinceName]
      .filter((s) => Boolean(s && s.trim()))
      .join(", ") || "Chưa cập nhật khu vực";

    const editedContent: Record<string, unknown> = {
      categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
      title: title.trim(), description: description.trim(), itemCondition,
      city: listingCity || (listingScope === 'PERSONAL' ? personalListingCity : undefined),
      specifications: finalSpecifications,
      images: images.map((image, index) => ({ url: image.url, publicId: image.publicId, sortOrder: index, isPrimary: image.isPrimary || index === 0 })),
    };
    const contentChanges = draftEditable ? editedContent : Object.fromEntries(
      Object.entries(editedContent).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(initialContentRef.current[key])),
    );

    try {
      const response = await updateListingMutation.mutateAsync({
        actorScope: listingScope,
        draft: draftEditable,
        submit: !saveAsDraft && !stockOnly && (draftEditable || editableRevision || Object.keys(contentChanges).length > 0),
        payload: {
          ...(!stockOnly ? contentChanges : {}),
          price: price === '' ? undefined : Number(price),
          ...(quantity !== '' && Number(quantity) !== initialQuantityRef.current
            ? { quantity: Number(quantity), expectedQuantity: initialQuantityRef.current }
            : {}),
          listingScope,
        },
      });

      await Promise.all(['listings', 'seller-dashboard-listings', 'seller-shop-products', 'admin'].map((key) => queryClient.invalidateQueries({ queryKey: [key] })));
      const result = saveAsDraft ? 'draft' : response.data.pendingStatus === 'MODERATION' ? 'revision' : response.data.status === 'MODERATION' ? 'submitted' : 'updated';
      router.push(`/my/listings?scope=${listingScope}&listingId=${id}&result=${result}`);
    } catch (requestError) {
      if (requestError instanceof Error && "status" in requestError
          && Number((requestError as Error & { status?: number }).status) === 409) {
        setStockConflict(true);
      }
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Cập nhật tin đăng thất bại. Vui lòng thử lại.",
      );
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

  if (listingQuery.data?.status === "ARCHIVED") {
    return (
      <main className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-xl font-semibold text-slate-900">Tin này đã được gỡ</h1>
        <p className="mt-2 text-sm text-slate-600">Đơn hàng và đánh giá cũ vẫn được giữ trong lịch sử.</p>
        <Button className="mt-5" onClick={() => router.push(`/my/listings?scope=${listingQuery.data?.listingScope ?? "PERSONAL"}&status=ARCHIVED`)}>
          Về quản lý tin đã gỡ
        </Button>
      </main>
    );
  }

  if (!currentListing || currentListing.seller.id !== user?.id) {
    return <main className="mx-auto max-w-xl px-4 py-20 text-center"><p role="alert" className="text-status-danger-strong">{pageError ?? 'Bạn không có quyền chỉnh sửa tin này.'}</p><Button variant="outline" onClick={() => router.push('/my/listings')}>Về quản lý tin</Button></main>;
  }

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-3 sm:px-6">
      <PageHeader
        title="Chỉnh sửa tin đăng"
        description="Cập nhật toàn bộ thông tin chi tiết, giá bán, hình ảnh và tài liệu sản phẩm."
        backHref={`/my/listings?scope=${listingScope}`}
        backLabel="Quản lý tin"
      />

      <section className="mt-4 space-y-3 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap gap-2"><ListingStatusBadge status={currentListing.status} />{currentListing.pendingStatus && <ListingStatusBadge status={currentListing.pendingStatus} revision />}</div>
        {currentListing.reviewReason && <p className="whitespace-pre-wrap break-words text-sm text-status-danger-strong">Lý do xử lý: {currentListing.reviewReason}</p>}
        {currentListing.adminRestricted && <p className="text-sm text-status-warning-strong">Tin bị admin hạn chế. Sau khi chỉnh sửa, bạn phải gửi duyệt lại, kể cả tin cửa hàng.</p>}
        {contentLocked && <p className="text-sm text-slate-600">{expired ? 'Tin đã hết hạn. Bạn có thể xem lịch sử hoặc gỡ tin.' : revisionPending ? 'Bản sửa đang chờ duyệt. Bạn vẫn có thể cập nhật giá và tồn kho; hãy rút về nháp để sửa nội dung.' : 'Tin đang chờ duyệt. Hãy rút về nháp trước khi chỉnh sửa.'}</p>}
        {currentListing.pendingContent && <>
          <p className="text-sm text-slate-600">Form bên dưới hiển thị bản sửa. Nội dung đã duyệt được giữ nguyên.</p>
          <details><summary className="cursor-pointer text-sm font-medium text-cyan-700">Xem bản đã duyệt</summary><div className="mt-3"><ListingContentPreview content={{ ...currentListing, categoryId: currentListing.category?.id }} categoryName={currentListing.category?.name} /></div></details>
        </>}
        <ListingManagementActions id={id} status={currentListing.status} pendingStatus={currentListing.pendingStatus} scope={listingScope} adminRestricted={currentListing.adminRestricted} disabled={saving} showSubmit={false} onChanged={() => reloadListingAfterStockConflict(true)} />
      </section>

      {pageError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3.5 text-sm text-status-danger-strong"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {pageError}
        </div>
      )}
      {stockConflict && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-warning-border bg-status-warning-soft p-3.5 text-sm text-status-warning-strong">
          <span>Tồn kho đã thay đổi. Hãy tải lại dữ liệu trước khi lưu.</span>
          <Button type="button" size="sm" variant="outline" onClick={() => void reloadListingAfterStockConflict()}>
            Tải lại tin
          </Button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-5 pb-24">
        {/* Thông tin sản phẩm */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Thông tin sản phẩm
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {user?.role === "SELLER" && (
              <label className={labelClass}>
                Nơi quản lý tin <span className="text-status-danger">*</span>
                <ListingSelectField
                  required
                  value={listingScope}
                  onValueChange={(value) => setListingScope(value as "PERSONAL" | "SHOP")}
                  ariaLabel="Nơi quản lý tin"
                  options={[
                    { value: "PERSONAL", label: "Tin cá nhân" },
                    { value: "SHOP", label: "Sản phẩm gian hàng" },
                  ]}
                  disabled
                  className={inputClass}
                />
              </label>
            )}
            <label className={labelClass}>
              Danh mục linh kiện <span className="text-status-danger">*</span>
              <ListingSelectField
                disabled={contentLocked}
                required
                value={selectedCategoryId}
                onValueChange={handleCategoryChange}
                ariaLabel="Danh mục linh kiện"
                placeholder="Chọn danh mục sản phẩm"
                options={availableCategories.map((category) => ({
                  value: String(category.id),
                  label: category.name,
                }))}
                className={inputClass}
              />
            </label>
            <label className={labelClass}>
              Tình trạng <span className="text-status-danger">*</span>
              <ListingSelectField
                disabled={contentLocked}
                required
                value={itemCondition}
                onValueChange={setItemCondition}
                ariaLabel="Tình trạng"
                options={CONDITIONS}
                className={inputClass}
              />
            </label>
            {listingScope === "PERSONAL" ? (
              <label className={labelClass}>
                Tỉnh/thành phố <span className="text-status-danger">*</span>
                <SearchableSelect
                  required
                  disabled={contentLocked || provinceOptionsLoading || provinceOptionsError}
                  value={provinceCode}
                  onChange={(value) => { setProvinceCode(value); setListingCity(''); }}
                  placeholder="Chọn tỉnh/thành phố"
                  searchPlaceholder="Nhập tên tỉnh/thành phố..."
                  options={provinceOptions.map((province) => ({ value: province.code, label: province.name }))}
                  inputClassName={inputClass}
                />
                {provinceOptionsError && (
                  <span className="mt-1 block text-xs text-status-danger">Không tải được danh sách tỉnh/thành. Hãy tải lại trang.</span>
                )}
              </label>
            ) : (
              <div className={labelClass}>
                Địa chỉ hiển thị
                <p className="mt-1.5 flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-600">
                  Lấy từ địa chỉ cửa hàng đã đăng ký
                </p>
              </div>
            )}
            <label className={labelClass}>
              Giá bán (VNĐ) <span className="text-status-danger">*</span>
              <Input
                disabled={primaryPending || expired}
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
              <Input
                disabled={primaryPending || expired}
                required
                type="number"
                min="0"
                value={quantity}
                onChange={(event) => setQuantity(event.target.value)}
                placeholder="1"
                className={inputClass}
              />
            </label>
          </div>
        </section>

        <fieldset disabled={contentLocked} inert={contentLocked} className="space-y-5">
        <ListingEditorForm
          variant="edit"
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
        </fieldset>

        {/* Nút cập nhật tin */}
        <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-md">
          {draftEditable && <Button type="submit" name="intent" value="draft" formNoValidate variant="outline" disabled={saving || uploadingPdf || stockConflict}>Lưu nháp</Button>}
          {editableRevision && <Button type="submit" name="intent" value="stock" formNoValidate variant="outline" disabled={saving || uploadingPdf || stockConflict}>Lưu giá / tồn kho</Button>}
          <Button variant="ghost"
            type="submit"
            name="intent" value="publish"
            disabled={saving || uploadingPdf || primaryPending || expired || stockConflict}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu thay đổi...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> {revisionPending ? 'Lưu giá / tồn kho' : draftEditable ? listingScope === 'SHOP' && !currentListing.adminRestricted ? 'Đăng tin' : 'Gửi duyệt' : listingScope === 'PERSONAL' ? 'Lưu / gửi bản sửa' : 'Lưu thay đổi'}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
