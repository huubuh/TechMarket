import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CheckCircle2,
  Clock,
  ImagePlus,
  Loader2,
  MapPin,
  Store,
  XCircle,
} from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "@/components/ui/Link";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { Textarea } from "@/components/ui/textarea";
import { useAddressProvinces, useProvinceDetails } from "@/features/address";
import { sellerApi } from "@/features/seller/services/sellerApi";
import { sellerQueryKeys } from "@/features/seller/queryKeys";
import type {
  SellerRequestData,
  SellerRequestPayload,
} from "@/features/seller/types";
import { authApi } from "@/features/auth/services/authApi";
import { normalizeUserRole } from "@/features/auth/types";

const emptyForm: SellerRequestPayload = {
  shopName: "",
  description: "",
  provinceCode: "",
  districtCode: "",
  wardCode: "",
  addressDetail: "",
  contactPhone: "",
};

const controlClass =
  "mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white";

export default function SellerRegisterPage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const updateUser = useAuthStore((state) => state.updateUser);
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SellerRequestPayload>(emptyForm);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resubmitId, setResubmitId] = useState<string | null>(null);

  const requestQuery = useQuery({
    queryKey: sellerQueryKeys.myRequest(user?.id ?? "anonymous"),
    enabled: isAuthenticated && Boolean(user?.id),
    queryFn: async () =>
      (await sellerApi.getMyRequest<SellerRequestData>()).data ?? null,
  });
  const existingRequest = requestQuery.data;
  const provincesQuery = useAddressProvinces();
  const provinceDetails = useProvinceDetails(form.provinceCode);
  const provinces = provincesQuery.provinces;
  const wards = provinceDetails.wards;

  useEffect(() => {
    if (!isAuthenticated) router.replace("/login");
  }, [isAuthenticated, router]);

  useEffect(() => {
    if (!avatar) {
      setPreview(existingRequest?.avatarUrl ?? null);
      return;
    }
    const url = URL.createObjectURL(avatar);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [avatar, existingRequest?.avatarUrl]);

  useEffect(() => {
    if (!existingRequest || existingRequest.status !== "REJECTED") return;
    setForm({
      shopName: existingRequest.shopName ?? "",
      description: existingRequest.description ?? "",
      provinceCode: existingRequest.provinceCode ?? "",
      districtCode: existingRequest.districtCode ?? "",
      wardCode: existingRequest.wardCode ?? "",
      addressDetail: existingRequest.addressDetail ?? "",
      contactPhone:
        existingRequest.contactPhone ?? existingRequest.userPhone ?? "",
    });
    setResubmitId(existingRequest.id);
  }, [existingRequest]);

  useEffect(() => {
    if (existingRequest?.status !== "APPROVED" || user?.role === "SELLER")
      return;
    void authApi
      .getProfile<{ role?: string }>()
      .then((response) => {
        const role = normalizeUserRole(response.data?.role);
        if (role === "SELLER") updateUser({ role });
      })
      .catch(() => {
        // The approval state is still visible; the next authenticated request can refresh the role.
      });
  }, [existingRequest?.status, updateUser, user?.role]);

  const loading = requestQuery.isPending || provincesQuery.isLoading;
  const submittingMutation = useMutation({
    mutationFn: async () => {
      if (!avatar && !resubmitId) throw new Error("Vui lòng chọn ảnh đại diện cửa hàng.");
      return resubmitId
        ? sellerApi.resubmitRequest<SellerRequestData>(resubmitId, form, {
            avatar,
          })
        : sellerApi.createRequest<SellerRequestData>(form, { avatar });
    },
  });

  const setField = <K extends keyof SellerRequestPayload>(
    key: K,
    value: SellerRequestPayload[K],
  ) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError(null);
  };

  const addressLabel = useMemo(() => {
    const province = provinces.find(
      (item) => String(item.code) === form.provinceCode,
    )?.name;
    const ward = wards.find(
      (item) => String(item.code) === form.wardCode,
    )?.name;
    return [form.addressDetail, ward, province].filter(Boolean).join(", ");
  }, [form.addressDetail, form.provinceCode, form.wardCode, provinces, wards]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (
      form.shopName.trim().length < 3 ||
      !form.provinceCode ||
      !form.wardCode ||
      !form.addressDetail.trim()
    ) {
      setError("Vui lòng nhập tên cửa hàng và đầy đủ địa chỉ.");
      return;
    }
    if (!/^[0-9+() .-]{8,30}$/.test(form.contactPhone.trim())) {
      setError("Số điện thoại liên hệ không hợp lệ.");
      return;
    }
    if (!avatar && !resubmitId) {
      setError("Vui lòng chọn ảnh đại diện cửa hàng.");
      return;
    }
    setError(null);
    try {
      const response = await submittingMutation.mutateAsync();
      if (response.data) {
        queryClient.setQueryData(
          sellerQueryKeys.myRequest(user?.id ?? "anonymous"),
          response.data,
        );
        setAvatar(null);
        setResubmitId(null);
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Gửi hồ sơ thất bại.",
      );
    }
  };

  if (loading) {
    return (
      <main className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-600">
        <Loader2 className="w-5 h-5 animate-spin" />
        Đang tải hồ sơ...
      </main>
    );
  }

  // Chưa đọc được hồ sơ cũ hoặc danh sách tỉnh thì không hiện form, tránh gửi hồ sơ khi trạng thái chưa rõ.
  if (requestQuery.isError || provincesQuery.isError) {
    return (
      <main className="max-w-xl px-4 py-16 mx-auto text-center">
        <p role="alert" className="text-sm text-status-danger-strong">
          Không tải được thông tin đăng ký cửa hàng.
        </p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => {
            void requestQuery.refetch();
            void provincesQuery.refetch();
          }}
        >
          Thử lại
        </Button>
      </main>
    );
  }

  if (user?.role === "SELLER" || existingRequest?.status === "APPROVED") {
    return (
      <main className="max-w-xl px-4 py-16 mx-auto text-center">
        <CheckCircle2 className="w-12 h-12 mx-auto text-status-success" />
        <h1 className="mt-4 text-2xl font-semibold text-slate-900">
          Cửa hàng đã được duyệt
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Bạn có thể chuyển sang khu quản trị cửa hàng để đăng sản phẩm và xử lý
          đơn hàng.
        </p>
        <Button asChild className="mt-6">
          <Link href="/shop/manage">Chuyển sang cửa hàng</Link>
        </Button>
      </main>
    );
  }

  if (existingRequest?.status === "PENDING" && !resubmitId) {
    return (
      <main className="max-w-xl px-4 py-12 mx-auto">
        <section className="p-6 text-center bg-white border shadow-sm rounded-2xl border-slate-200">
          <Clock className="w-10 h-10 mx-auto text-status-warning" />
          <h1 className="mt-4 text-xl font-semibold text-slate-900">
            Hồ sơ đang chờ admin duyệt
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Bạn sẽ có thể chuyển sang quản trị cửa hàng sau khi hồ sơ được
            duyệt.
          </p>
          <p className="mt-4 text-sm font-medium text-slate-900">
            {existingRequest.shopName}
          </p>
          <p className="mt-1 text-sm text-slate-500">
            {existingRequest.contactPhone || existingRequest.userPhone}
          </p>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => void requestQuery.refetch()}
          >
            Làm mới trạng thái
          </Button>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-slate-50 px-4 py-8 text-slate-900 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <Link href="/" className="text-sm text-slate-600 hover:text-cyan-700">
          ← Trang chủ
        </Link>
        <header className="mt-5">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            <Store className="h-7 w-7 text-cyan-600" />
            Mở cửa hàng
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Điền thông tin cửa hàng trong một bước. Admin sẽ duyệt hồ sơ trước
            khi mở quyền quản trị.
          </p>
        </header>

        <section className="p-6 mt-6 bg-white border shadow-sm rounded-2xl border-slate-200 sm:p-8">
          {existingRequest?.status === "REJECTED" && (
            <div className="flex gap-2 p-3 mb-5 text-sm rounded-xl bg-status-danger-soft text-status-danger-strong">
              <XCircle className="w-5 h-5 shrink-0" />
              Hồ sơ bị từ chối:{" "}
              {existingRequest.rejectionReason ||
                "Vui lòng cập nhật lại thông tin."}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="p-3 mb-5 text-sm rounded-xl bg-status-danger-soft text-status-danger-strong"
            >
              {error}
            </p>
          )}
          <form onSubmit={submit} className="space-y-5">
            <div>
              <p className="text-sm font-medium text-slate-700">
                Ảnh đại diện cửa hàng{" "}
                <span className="text-status-danger">*</span>
              </p>
              <label className="flex items-center justify-center mt-2 overflow-hidden border border-dashed cursor-pointer min-h-32 rounded-2xl border-slate-300 bg-slate-50 hover:border-cyan-500">
                {preview ? (
                  <img
                    src={preview}
                    alt="Ảnh đại diện cửa hàng"
                    className="object-cover w-32 h-32 rounded-full"
                  />
                ) : (
                  <span className="flex flex-col items-center gap-2 text-sm text-slate-500">
                    <ImagePlus className="w-8 h-8" />
                    Chọn ảnh JPG, PNG hoặc WebP (tối đa 5 MB)
                  </span>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(event) =>
                    setAvatar(event.target.files?.[0] ?? null)
                  }
                />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Tên cửa hàng <span className="text-status-danger">*</span>
              <Input
                className={controlClass}
                value={form.shopName}
                maxLength={100}
                onChange={(event) => setField("shopName", event.target.value)}
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Giới thiệu cửa hàng{" "}
              <span className="font-normal text-slate-400">
                (không bắt buộc)
              </span>
              <Textarea
                className="mt-1.5 min-h-28"
                maxLength={1000}
                value={form.description}
                onChange={(event) =>
                  setField("description", event.target.value)
                }
              />
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Điện thoại liên hệ <span className="text-status-danger">*</span>
              <Input
                className={controlClass}
                value={form.contactPhone}
                maxLength={30}
                onChange={(event) =>
                  setField("contactPhone", event.target.value)
                }
              />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Tỉnh/thành phố <span className="text-status-danger">*</span>
                <SearchableSelect
                  value={form.provinceCode}
                  required
                  options={provinces.map((item) => ({
                    value: String(item.code),
                    label: item.name,
                  }))}
                  placeholder="Chọn tỉnh/thành phố"
                  onChange={(value) =>
                    setForm((current) => ({
                      ...current,
                      provinceCode: value,
                      districtCode: "",
                      wardCode: "",
                    }))
                  }
                  inputClassName={controlClass}
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Phường/xã <span className="text-status-danger">*</span>
                <SearchableSelect
                  value={form.wardCode}
                  required
                  disabled={!form.provinceCode || provinceDetails.isLoading}
                  options={wards.map((item) => ({
                    value: String(item.code),
                    label: item.name,
                  }))}
                  placeholder={
                    provinceDetails.isLoading ? "Đang tải..." : "Chọn phường/xã"
                  }
                  onChange={(value) => setField("wardCode", value)}
                  inputClassName={controlClass}
                />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Địa chỉ chi tiết <span className="text-status-danger">*</span>
              <Input
                className={controlClass}
                value={form.addressDetail}
                maxLength={500}
                placeholder="Số nhà, tên đường"
                onChange={(event) =>
                  setField("addressDetail", event.target.value)
                }
              />
            </label>
            {addressLabel && (
              <p className="flex items-center gap-2 text-xs text-slate-500">
                <MapPin className="w-4 h-4" />
                {addressLabel}
              </p>
            )}
            <Button
              type="submit"
              disabled={submittingMutation.isPending}
              className="w-full"
            >
              {submittingMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Đang gửi hồ sơ...
                </>
              ) : resubmitId ? (
                "Gửi lại hồ sơ"
              ) : (
                "Gửi hồ sơ mở cửa hàng"
              )}
            </Button>
          </form>
        </section>
      </div>
    </main>
  );
}
