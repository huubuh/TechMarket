import { type FormEvent, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeftRight,
  CheckCircle2,
  Loader2,
  Store,
  User as UserIcon,
} from "lucide-react";
import { useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { normalizeUserRole } from "@/features/auth/types";
import { useMyProfile } from "@/features/auth/hooks/useMyProfile";
import { useShopScopeAction } from "@/features/identity/hooks/useShopScopeAction";
import { SCOPE_ISSUE_MESSAGES, type ScopeIssue } from "@/features/identity/scope";
import EditProfileModal from "@/features/auth/components/EditProfileModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import ListingEditorForm from "@/features/listing/components/ListingEditorForm";
import { retainCompatibleSpecifications } from "@/features/listing/utils/listingAiUtils";
import { toPackageSizePayload } from "@/features/listing/utils/listingFormUtils";
import { listingApi } from "@/features/listing/services/listingApi";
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
  getProvinceName,
  useAddressProvinces,
} from "@/features/address";
import {
  CONDITIONS,
  EMPTY_PACKAGE_SIZE,
  NO_WARRANTY,
  type SpecRow,
  type UploadedImage,
} from "@/features/listing/config/listingFormConfig";

const inputClass = "mt-1.5 h-11 w-full bg-slate-50 focus:bg-white";
const labelClass = "block text-sm font-medium text-slate-700";
const EMPTY_CATEGORIES: CategoryOption[] = [];

export default function CreateListingPage() {
  const router = useRouter();
  const { pathname } = useLocation();
  const inSellerCenter = pathname.startsWith("/seller-center");
  const queryClient = useQueryClient();
  // Thiếu thông tin liên hệ vẫn lưu nháp được.
  const { profile, hasContactInfo, isLoading: loadingProfile } = useMyProfile();
  const contactMissing = !loadingProfile && !hasContactInfo;
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const user = useAuthStore((state) => state.user);
  const userRole = normalizeUserRole(user?.role);
  const identity = useActiveIdentity();
  const scope = useActiveIdentityStore((state) => state.scope);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const activateShop = useShopScopeAction({
    ensureShop: identity.ensureShop,
    setScope,
  });
  const [switchingScope, setSwitchingScope] = useState(false);
  const [scopeSwitchError, setScopeSwitchError] = useState<ScopeIssue | null>(null);

  const handleToggleListingScope = async () => {
    if (switchingScope) return;
    setScopeSwitchError(null);
    if (scope === "SHOP") {
      setScope("PERSONAL");
      setQuantity("1");
      return;
    }
    setSwitchingScope(true);
    try {
      const result = await activateShop();
      if (result.status === "issue") {
        if (result.issue === "SHOP_MISSING") {
          router.push("/seller/register");
        } else {
          setScopeSwitchError(result.issue);
        }
      }
    } finally {
      setSwitchingScope(false);
    }
  };
  const {
    provinceOptions,
    isLoading: provinceOptionsLoading,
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
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("1");
  const [packageSize, setPackageSize] = useState(EMPTY_PACKAGE_SIZE);

  // Warranty states
  const [warrantyOption, setWarrantyOption] = useState("Còn BH 12 tháng (1 năm)");
  const [customWarrantyText, setCustomWarrantyText] = useState("");

  // Test policy states
  const [testPolicyOption, setTestPolicyOption] = useState("Bao test 7 ngày");
  const [customTestDaysText, setCustomTestDaysText] = useState("");

  const [distributor, setDistributor] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [uploadingMedia, setUploadingMedia] = useState(false);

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


  // Tin cá nhân hiện khu vực của địa chỉ mặc định, ẩn số nhà.
  const personalArea = [profile?.ward, profile?.city].filter((part) => part?.trim()).join(", ");

  const loadingShopAddress = listingScope === "SHOP" && identity.shopQuery.isPending;
  const shopCity = getProvinceName(identity.shop?.provinceCode, provinceOptions) ?? "";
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
    const draft = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'draft';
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
    if (warrantyOption !== NO_WARRANTY && distributor.trim())
      finalSpecifications.distributor = distributor.trim();
    if (videoUrl) finalSpecifications.videoUrl = videoUrl;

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

    try {
      const response = await createListingMutation.mutateAsync({
        actorScope: listingScope,
        draft,
        payload: {
          categoryId: selectedCategoryId ? Number(selectedCategoryId) : undefined,
          title: draft ? title.trim() || undefined : title.trim(),
          description: draft ? description.trim() || undefined : description.trim(),
          price: price === '' ? undefined : Number(price),
          // Chỉ tin cửa hàng nhập tồn kho; tin cá nhân luôn là một món do hệ thống quản lý.
          quantity: listingScope === 'SHOP' && quantity !== '' ? Number(quantity) : undefined,
          itemCondition,
          ...toPackageSizePayload(packageSize),
          listingScope,
          city: listingScope === "SHOP" ? shopCity || undefined : undefined,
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
        const targetList = inSellerCenter
          ? `/seller-center/listings?listingId=${response.data.id}&result=${result}`
          : `/my/listings?scope=${listingScope}&listingId=${response.data.id}&result=${result}`;
        router.push(targetList);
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
    <div className={inSellerCenter ? "max-w-3xl pb-8" : "mx-auto max-w-3xl px-4 pb-8 pt-3 sm:px-6"}>
      {/* Banner xác nhận tư cách đăng tin (chỉ hiện ngoài Kênh Cửa hàng) */}
      {!inSellerCenter && (
      <div
        className={`mt-3 flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
          listingScope === "SHOP"
            ? "border-cyan-200 bg-cyan-50/70"
            : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
              listingScope === "SHOP" ? "bg-cyan-600" : "bg-slate-900"
            }`}
          >
            {listingScope === "SHOP" ? (
              <Store className="h-5 w-5" aria-hidden="true" />
            ) : (
              <UserIcon className="h-5 w-5" aria-hidden="true" />
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900">
              Đang đăng tin với tư cách{" "}
              <span className={listingScope === "SHOP" ? "text-cyan-700" : "text-slate-900"}>
                {listingScope === "SHOP"
                  ? `Cửa hàng: ${identity.displayName}`
                  : `Cá nhân: ${identity.displayName || user?.fullName || "Tài khoản cá nhân"}`}
              </span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {listingScope === "SHOP"
                ? "Tin cửa hàng cho phép nhập số lượng tồn kho và hiển thị trên gian hàng."
                : "Tin cá nhân áp dụng cho đồ dùng/linh kiện lẻ (số lượng 1, tối đa 10 tin đang mở)."}
            </p>
            {scopeSwitchError && (
              <p role="alert" className="mt-1 text-xs font-medium text-status-danger">
                {SCOPE_ISSUE_MESSAGES[scopeSwitchError]}
              </p>
            )}
          </div>
        </div>
        {(listingScope === "SHOP" || userRole === "SELLER") && (
          <button
            type="button"
            disabled={switchingScope || loading}
            onClick={() => void handleToggleListingScope()}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
          >
            {switchingScope ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {listingScope === "SHOP" ? "Đổi sang Cá nhân" : "Đổi sang Cửa hàng"}
          </button>
        )}
      </div>
      )}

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

      {contactMissing && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2 rounded-xl border border-status-danger-border bg-status-danger-soft p-3.5 text-sm text-status-danger-strong"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span className="flex-1">
            Cần có số điện thoại và địa chỉ trong hồ sơ để đăng tin.{" "}
            <button
              type="button"
              onClick={() => setEditProfileOpen(true)}
              className="font-semibold underline"
            >
              Cập nhật hồ sơ
            </button>
          </span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-5 pb-24">
        <ListingEditorForm
          details={<>
            <Label className={labelClass}>
              Danh mục linh kiện <span className="text-status-danger">*</span>
              {fetchingCategories ? (
                <span className="mt-1.5 flex h-11 items-center gap-2 text-sm text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin" /> Đang tải danh mục...
                </span>
              ) : (
                <Select required value={selectedCategoryId} onValueChange={handleCategoryChange}>
                  <SelectTrigger aria-label="Danh mục linh kiện"><SelectValue placeholder="Chọn danh mục sản phẩm" /></SelectTrigger>
                  <SelectContent>
                    {availableCategories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>{category.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </Label>
            <Label className={labelClass}>
              Tình trạng <span className="text-status-danger">*</span>
              <Select required value={itemCondition} onValueChange={setItemCondition}>
                <SelectTrigger aria-label="Tình trạng"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CONDITIONS.map((condition) => (
                    <SelectItem key={condition.value} value={condition.value}>{condition.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Label>
          </>}
          pricing={<>
            <Label className={labelClass}>
              Giá bán (VNĐ) <span className="text-status-danger">*</span>
              <Input required type="number" min="0" value={price} onChange={(event) => setPrice(event.target.value)}
                placeholder="Ví dụ: 3500000" className={inputClass} />
            </Label>
            {listingScope === "SHOP" && (
              <Label className={labelClass}>
                Số lượng tồn kho
                <Input required type="number" min="1" value={quantity} onChange={(event) => setQuantity(event.target.value)}
                  placeholder="1" className={inputClass} />
              </Label>
            )}
            <Label className={`${labelClass} sm:col-span-2`}>
              Khu vực
              {listingScope === "PERSONAL" ? (
                <p className="mt-1.5 flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-600">
                  {loadingProfile ? "Đang tải địa chỉ..." : personalArea || "Chưa có địa chỉ trong hồ sơ"}
                </p>
              ) : (
                <p className="mt-1.5 flex min-h-11 items-center rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-normal text-slate-600">
                  {loadingShopAddress || (identity.shop?.provinceCode && provinceOptionsLoading)
                    ? "Đang tải địa chỉ cửa hàng..."
                    : shopCity || "Chưa có địa chỉ cửa hàng"}
                </p>
              )}
            </Label>
          </>}
          packageSize={{ value: packageSize, onChange: setPackageSize, disabled: loading }}
          ai={{ categoryId: selectedCategoryId, categories: availableCategories, onCategoryChange: handleCategoryChange,
            disabled: loading || fetchingCategories }}
          variant="create"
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
          }}
          media={{
            images,
            onImagesChange: setImages,
            videoUrl,
            onVideoUrlChange: setVideoUrl,
            onUploadingChange: setUploadingMedia,
          }}
        />

        {/* Nút đăng tin */}
        <div className="fixed bottom-5 left-1/2 z-40 flex max-w-[calc(100%-2rem)] -translate-x-1/2 gap-2 rounded-xl border border-slate-200 bg-white p-2 shadow-md">
          <Button type="submit" name="intent" value="draft" formNoValidate variant="outline" size="lg" disabled={loading || uploadingMedia || (listingScope === 'SHOP' && identity.shop?.status !== 'ACTIVE')}>
            Lưu nháp
          </Button>
          <Button
            type="submit"
            name="intent" value="publish"
            disabled={loading || uploadingMedia || fetchingCategories || contactMissing || (listingScope === 'SHOP' && identity.shop?.status !== 'ACTIVE')}
            size="lg"
            className="rounded-xl"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Đang lưu...
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4" /> Gửi duyệt
              </>
            )}
          </Button>
        </div>
      </form>
      <EditProfileModal open={editProfileOpen} onClose={() => setEditProfileOpen(false)} />
    </div>
  );
}
