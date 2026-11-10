import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { useParams, useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { useConfirm } from "@/components/ui/useConfirm";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import ListingSelectField from "@/features/listing/components/ListingSelectField";
import PageHeader from "@/components/ui/PageHeader";
import ListingEditorForm from "@/features/listing/components/ListingEditorForm";
import { retainCompatibleSpecifications } from "@/features/listing/utils/listingAiUtils";
import ListingStatusBadge from "@/features/listing/components/ListingStatusBadge";
import ListingManagementActions from "@/features/listing/components/ListingManagementActions";
import ListingContentPreview from "@/features/listing/components/ListingContentPreview";
import { buildListingSpecifications } from '@/features/listing/utils/listingFormUtils';
import { listingApi } from "@/features/listing/services/listingApi";
import { listingQueryKeys } from "@/features/listing/queryKeys";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import {
  flattenCategories,
  type CategoryOption,
  type CategorySpecField,
  type ListingSpecifications,
  type ManagedListingDetail,
} from "@/features/listing/types";
import {
  getProvinceCodeFromLocation,
  useAddressProvinces,
} from "@/features/address";
import AddressPickerField from "@/features/address/components/AddressPickerField";
import {
  CONDITIONS,
  NO_WARRANTY,
  TEST_POLICY_OPTIONS,
  WARRANTY_OPTIONS,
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
  const confirm = useConfirm();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const {
    provinceOptions,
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
      if (submit && response.data && ['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(response.data.status)) {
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
  const revisionPending = currentListing?.pendingStatus === 'MODERATION';
  const draftEditable = Boolean(currentListing && !currentListing.pendingContent && ['DRAFT', 'REJECTED', 'ADMIN_HIDDEN'].includes(currentListing.status));
  const contentLocked = primaryPending || revisionPending;
  // Tin đã công khai không đổi danh mục (đổi danh mục là đổi sản phẩm); muốn bán sản phẩm khác thì đăng tin mới.
  const categoryLocked = Boolean(currentListing && ['ACTIVE', 'SOLD', 'HIDDEN'].includes(currentListing.status));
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
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [allowInPersonTest, setAllowInPersonTest] = useState(true);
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

    if (specs.customSpecs && typeof specs.customSpecs === "object") {
      const rows: SpecRow[] = Object.entries(
        specs.customSpecs as Record<string, string>,
      ).map(([key, value]) => ({ key, value }));
      setSpecRows(rows);
    } else {
      setSpecRows([]);
    }
    initialContentRef.current = {
      categoryId, title: editContent.title?.trim() ?? '', description: editContent.description?.trim() ?? '',
      itemCondition: editContent.itemCondition ?? 'GOOD', city: editContent.city ?? undefined,
      specifications: buildListingSpecifications(specs, {
        warrantyText: warrantyText || 'Còn BH 12 tháng (1 năm)', testDaysText: testDaysText || 'Bao test 7 ngày',
        contactPhone: String(specs.contactPhone || listingData.seller.phone || user?.phone || ''),
        distributor: String(specs.distributor || ''), videoUrl: String(specs.videoUrl || ''),
        specRows: specs.customSpecs && typeof specs.customSpecs === 'object' ? Object.entries(specs.customSpecs).map(([key, value]) => ({ key, value: String(value) })) : [],
        allowInPersonTest: Boolean(specs.allowInPersonTest ?? true),
      }),
      images: (editContent.images ?? []).map((image, index) => ({ url: image.url, publicId: image.publicId ?? '', sortOrder: index, isPrimary: image.isPrimary || index === 0 })),
    };
  }, [hydrationVersion, listingQuery.data, setScope, user]);

  const reloadListingAfterStockConflict = async (afterAction = false) => {
    if (!afterAction && !(await confirm({
      title: "Tải lại dữ liệu mới?",
      description: "Các thay đổi chưa lưu trong biểu mẫu sẽ bị thay thế.",
      confirmText: "Tải lại",
    }))) return;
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

  const updateSpecification = (
    key: string,
    value: string | number | boolean,
  ) => {
    setSpecifications((current) => ({ ...current, [key]: value }));
  };

  const handleCategoryChange = (categoryId: string) => {
    const nextFields = availableCategories.find(category => String(category.id) === categoryId)?.specTemplate?.fields ?? [];
    setSpecifications(current => retainCompatibleSpecifications(current, specFields, nextFields));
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

  // Gộp thông số bổ sung từ AI: trùng tên thì ghi đè, bỏ dòng trống.
  const mergeSpecRows = (values: Record<string, string>) =>
    setSpecRows((current) => {
      const rows = current.filter((row) => row.key.trim() || row.value.trim());
      for (const [key, value] of Object.entries(values)) {
        const index = rows.findIndex((row) => row.key.trim().toLowerCase() === key.toLowerCase());
        if (index >= 0) rows[index] = { key: rows[index].key, value };
        else rows.push({ key, value });
      }
      return rows;
    });

  const removeSpecRow = (index: number) =>
    setSpecRows((current) =>
      current.filter((_, rowIndex) => rowIndex !== index),
    );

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (primaryPending) return;
    const saveAsDraft = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'draft';
    const stockOnly = revisionPending;
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    if (!saveAsDraft && !stockOnly && !selectedCategoryId) {
      setError("Vui lòng chọn danh mục.");
      return;
    }
    // Khu vực phải kết thúc bằng tỉnh/thành để lọc tin theo tỉnh/thành hoạt động đúng.
    if (!saveAsDraft && !stockOnly && listingScope === 'PERSONAL'
        && !getProvinceCodeFromLocation(listingCity, provinceOptions)) {
      setError("Vui lòng chọn tỉnh/thành cho địa chỉ.");
      return;
    }

    setError(null);

    const finalSpecifications = buildListingSpecifications(specifications, {
      warrantyText: effectiveWarrantyText, testDaysText: effectiveTestDaysText, contactPhone,
      distributor: warrantyOption === NO_WARRANTY ? '' : distributor, videoUrl, specRows, allowInPersonTest,
    });

    const editedContent: Record<string, unknown> = {
      categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
      title: title.trim(), description: description.trim(), itemCondition,
      city: listingCity.trim() || undefined,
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
        submit: !saveAsDraft && !stockOnly && (draftEditable || Object.keys(contentChanges).length > 0),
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
        {currentListing.adminRestricted && <p className="text-sm text-status-warning-strong">Tin bị admin hạn chế. Sau khi chỉnh sửa, bạn phải gửi duyệt lại.</p>}
        {contentLocked && <p className="text-sm text-slate-600">{revisionPending ? 'Bản sửa đang chờ duyệt. Bạn vẫn có thể cập nhật giá và tồn kho; muốn sửa nội dung thì rút bản sửa rồi sửa lại.' : 'Tin đang chờ duyệt. Hãy rút về nháp trước khi chỉnh sửa.'}</p>}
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
        <ListingEditorForm
          locked={contentLocked}
          details={<>
            <label className={labelClass}>
              Danh mục linh kiện <span className="text-status-danger">*</span>
              <ListingSelectField required value={selectedCategoryId} onValueChange={handleCategoryChange}
                ariaLabel="Danh mục linh kiện" placeholder="Chọn danh mục sản phẩm" disabled={categoryLocked}
                options={availableCategories.map((category) => ({ value: String(category.id), label: category.name }))}
                className={inputClass} />
              {categoryLocked && (
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  Tin đã đăng không đổi được danh mục. Muốn bán sản phẩm khác, hãy đăng tin mới.
                </span>
              )}
            </label>
            <label className={labelClass}>
              Tình trạng <span className="text-status-danger">*</span>
              <ListingSelectField required value={itemCondition} onValueChange={setItemCondition}
                ariaLabel="Tình trạng" options={CONDITIONS} className={inputClass} />
            </label>
          </>}
          pricing={<>
            <label className={labelClass}>
              Giá bán (VNĐ) <span className="text-status-danger">*</span>
              <Input disabled={primaryPending} required type="number" min="0" value={price}
                onChange={(event) => setPrice(event.target.value)} placeholder="Ví dụ: 3500000" className={inputClass} />
            </label>
            {listingScope === "SHOP" && (
              <label className={labelClass}>
                Số lượng tồn kho
                <Input disabled={primaryPending} required type="number" min="0" value={quantity}
                  onChange={(event) => setQuantity(event.target.value)} placeholder="1" className={inputClass} />
              </label>
            )}
            <label className={`${labelClass} sm:col-span-2`}>
              Địa chỉ <span className="text-status-danger">*</span>
              {listingScope === "PERSONAL" ? (
                <AddressPickerField value={listingCity} onChange={setListingCity} disabled={contentLocked} />
              ) : (
                <p className="mt-1.5 flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-600">
                  Lấy từ địa chỉ cửa hàng đã đăng ký
                </p>
              )}
            </label>
          </>}
          ai={{ categoryId: selectedCategoryId, categories: availableCategories, onCategoryChange: handleCategoryChange,
            disabled: contentLocked || saving }}
          variant="edit"
          inputClass={inputClass}
          content={{
            title,
            description,
            onTitleChange: setTitle,
            onDescriptionChange: setDescription,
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
            onMergeRows: mergeSpecRows,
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
          }}
          media={{
            images,
            onImagesChange: setImages,
            videoUrl,
            onVideoUrlChange: setVideoUrl,
            onUploadingChange: setUploadingMedia,
          }}
        />

        {/* Nút cập nhật tin */}
        <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-md">
          {draftEditable && <Button type="submit" name="intent" value="draft" formNoValidate variant="outline" disabled={saving || uploadingMedia || stockConflict}>Lưu nháp</Button>}
          <Button variant="ghost"
            type="submit"
            name="intent" value="publish"
            disabled={saving || uploadingMedia || primaryPending || stockConflict}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-cyan-600 px-5 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-cyan-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu thay đổi...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> {revisionPending ? 'Lưu giá / tồn kho' : draftEditable ? 'Gửi duyệt' : 'Lưu / gửi bản sửa'}
              </>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
