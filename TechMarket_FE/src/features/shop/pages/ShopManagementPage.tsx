import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Calendar, FileText, Loader2, Lock, Mail, MapPin, Phone, Save, ShieldCheck, Store } from 'lucide-react';
import { useRouter } from '@/app/hooks';
import { useAuthStore } from '@/features/auth/authStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import SearchableSelect from '@/components/ui/SearchableSelect';
import { useAddressProvinces, useProvinceDetails } from '@/features/address';
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { shopService } from '@/features/shop/services/shopService';
import { shopQueryKeys } from '@/features/shop/queryKeys';
import type { ShopData, ShopUpdatePayload } from '@/features/shop/types';
import IdentityAvatarUploadField from '@/features/identity/components/IdentityAvatarUploadField';
import { IdentityEditorHeader, IdentityEditorLayout } from '@/features/identity/components/IdentityEditorLayout';

export default function ShopManagementPage() {
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = user?.id ?? 'anonymous';
  const shopQuery = useQuery({
    queryKey: shopQueryKeys.shop(userId),
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const response = await shopService.getMyShop<ShopData>();
      if (!response.data) throw new Error('Không tìm thấy cửa hàng.');
      return response.data;
    },
    staleTime: 30_000,
  });
  const shop = shopQuery.data;
  const provincesQuery = useAddressProvinces(Boolean(shop));
  const [form, setForm] = useState<ShopUpdatePayload | null>(null);
  const [avatar, setAvatar] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shop) return;
    setForm({
      shopName: shop.shopName ?? '',
      description: shop.description ?? shop.bio ?? '',
      provinceCode: shop.provinceCode ?? '',
      districtCode: shop.districtCode ?? '',
      wardCode: shop.wardCode ?? '',
      addressDetail: shop.addressDetail ?? '',
      contactPhone: shop.contactPhone ?? shop.phone ?? '',
    });
  }, [shop]);

  useEffect(() => {
    if (!avatar) {
      setPreview(shop?.avatarUrl ?? null);
      return;
    }
    const objectUrl = URL.createObjectURL(avatar);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatar, shop?.avatarUrl]);

  const provinceDetails = useProvinceDetails(form?.provinceCode);
  const updateMutation = useMutation({
    mutationFn: () => {
      if (!form) throw new Error('Thông tin cửa hàng chưa tải xong.');
      return shopService.updateMyShop<ShopData>(form, avatar);
    },
    onSuccess: (response) => {
      if (response.data) queryClient.setQueryData(shopQueryKeys.shop(userId), response.data);
      setAvatar(null);
      setError(null);
      setSuccess('Đã cập nhật hồ sơ cửa hàng.');
    },
    onError: (reason) => {
      setSuccess(null);
      setError(reason instanceof Error ? reason.message : 'Không thể cập nhật hồ sơ cửa hàng.');
    },
  });

  const updateField = <K extends keyof ShopUpdatePayload>(key: K, value: ShopUpdatePayload[K]) => {
    setSuccess(null);
    setError(null);
    setForm((current) => current ? { ...current, [key]: value } : current);
  };

  const save = () => {
    if (updateMutation.isPending) return;
    if (!form?.shopName.trim() || !form.provinceCode || !form.wardCode || !form.addressDetail.trim()) {
      setError('Vui lòng nhập tên cửa hàng và đầy đủ địa chỉ.');
      return;
    }
    if (!/^[0-9+() .-]{8,30}$/.test(form.contactPhone.trim())) {
      setError('Số điện thoại liên hệ không hợp lệ.');
      return;
    }
    setSuccess(null);
    setError(null);
    void updateMutation.mutateAsync().catch(() => undefined);
  };

  if (shopQuery.isPending || (shopQuery.isFetching && !shop)) {
    return <main className="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-slate-600"><Loader2 className="h-5 w-5 animate-spin" />Đang tải hồ sơ cửa hàng...</main>;
  }

  if (shopQuery.isError) {
    const status = shopQuery.error instanceof Error && 'status' in shopQuery.error ? shopQuery.error.status : undefined;
    const missing = status === 404;
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <p role="alert" className="text-sm text-status-danger-strong">{missing ? 'Cửa hàng không còn hoạt động.' : 'Không tải được hồ sơ cửa hàng.'}</p>
        <div className="mt-4 flex justify-center gap-2">
          <Button variant="outline" onClick={() => void shopQuery.refetch()}>{missing ? 'Kiểm tra lại' : 'Thử lại'}</Button>
          <Button onClick={() => { setScope('PERSONAL'); router.push(user?.id ? `/users/${user.id}` : '/my/listings'); }}>Về trang cá nhân</Button>
        </div>
      </main>
    );
  }

  if (!form || !shop) return null;

  const provinceOptions = provincesQuery.provinces.map((province) => ({ value: String(province.code), label: province.name }));
  const wardOptions = provinceDetails.wards.map((ward) => ({ value: String(ward.code), label: ward.name }));
  const provinceName = provinceOptions.find((province) => province.value === form.provinceCode)?.label;
  const wardName = wardOptions.find((ward) => ward.value === form.wardCode)?.label;
  const shopLocation = [wardName, provinceName].filter(Boolean).join(', ');

  return (
    <IdentityEditorLayout>
        <IdentityEditorHeader
          name={form.shopName || shop.shopName}
          avatarUrl={preview}
          fallback={<Store className="h-7 w-7 text-slate-500" aria-hidden="true" />}
          email={user?.email && <><Mail className="h-3.5 w-3.5 text-cyan-600" aria-hidden="true" />{user.email}</>}
          badges={
            shop.status === 'SUSPENDED' ? (
              <span className="flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium text-red-700">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" /> Cửa hàng đang bị tạm khóa
              </span>
            ) : (
              <span className="flex items-center gap-1 rounded-full bg-status-success-soft px-2.5 py-0.5 text-xs font-medium text-status-success">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Cửa hàng đã duyệt
              </span>
            )
          }
          details={
            <>
              {form.contactPhone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{form.contactPhone}</span>}
              {shopLocation && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{shopLocation}</span>}
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />Tham gia {shop.createdAt ? new Date(shop.createdAt).toLocaleDateString('vi-VN') : 'N/A'}</span>
            </>
          }
          actions={(
            <Button
              variant="ghost"
              onClick={logout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-status-danger-soft-strong hover:text-status-danger"
            >
              Đăng xuất
            </Button>
          )}
        />

        {shop.status === 'SUSPENDED' && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
          >
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div className="space-y-1">
              <p className="font-semibold">
                Cửa hàng của bạn hiện đang bị quản trị viên tạm khóa
                {shop.suspendedAt
                  ? ` (${new Date(shop.suspendedAt).toLocaleString('vi-VN')})`
                  : ''}
              </p>
              <p className="text-xs text-red-800">
                Lý do: {shop.suspensionReason || 'Vi phạm chính sách bán hàng.'}
              </p>
              <p className="text-xs text-red-700">
                Toàn bộ sản phẩm cửa hàng tạm thời bị ẩn khỏi sàn và bạn không thể chỉnh sửa hồ sơ cho đến khi được mở khóa.
              </p>
            </div>
          </div>
        )}

        {(shop.warningCount ?? 0) > 0 && shop.lastWarningReason && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="space-y-1">
              <p className="font-semibold">
                Cảnh cáo vi phạm từ Ban Quản Trị ({shop.warningCount} lần)
                {shop.lastWarnedAt
                  ? ` · Gần nhất: ${new Date(shop.lastWarnedAt).toLocaleString('vi-VN')}`
                  : ''}
              </p>
              <p className="text-xs text-amber-900">
                Nội dung cảnh cáo: {shop.lastWarningReason}
              </p>
              <p className="text-xs text-amber-800">
                Vui lòng rà soát và khắc phục để tránh bị tạm khóa cửa hàng.
              </p>
            </div>
          </div>
        )}

        <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
            <FileText className="h-5 w-5 text-cyan-600" />
            <span>Thông tin cửa hàng</span>
          </h2>

          <form onSubmit={(event) => { event.preventDefault(); save(); }} className="space-y-4">
            <IdentityAvatarUploadField
              label="Ảnh đại diện"
              imageUrl={preview}
              onFileChange={(file) => setAvatar(file)}
              onRemove={() => setAvatar(null)}
              canRemove={Boolean(avatar)}
              disabled={updateMutation.isPending}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Tên cửa hàng *</label>
                <Input type="text" required disabled={updateMutation.isPending} value={form.shopName} onChange={(event) => updateField('shopName', event.target.value)} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Điện thoại liên hệ *</label>
                <Input type="tel" required disabled={updateMutation.isPending} value={form.contactPhone} onChange={(event) => updateField('contactPhone', event.target.value)} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Giới thiệu cửa hàng</label>
              <Textarea rows={3} disabled={updateMutation.isPending} value={form.description} onChange={(event) => updateField('description', event.target.value)} className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none" />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Tỉnh/thành *</label>
                <SearchableSelect value={form.provinceCode} required disabled={updateMutation.isPending} options={provinceOptions} placeholder="Chọn tỉnh/thành" onChange={(value) => { setSuccess(null); setError(null); setForm((current) => current ? { ...current, provinceCode: value, districtCode: '', wardCode: '' } : current); }} inputClassName="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900" />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Phường/xã *</label>
                <SearchableSelect value={form.wardCode} required options={wardOptions} disabled={updateMutation.isPending || !form.provinceCode} placeholder="Chọn phường/xã" onChange={(value) => updateField('wardCode', value)} inputClassName="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900" />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Địa chỉ chi tiết *</label>
              <Input type="text" required disabled={updateMutation.isPending} value={form.addressDetail} onChange={(event) => updateField('addressDetail', event.target.value)} className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none" />
            </div>

            {success && <p role="status" className="rounded-lg bg-status-success-soft p-3 text-sm text-status-success-strong">{success}</p>}
            {error && <p role="alert" className="rounded-lg bg-status-danger-soft p-3 text-sm text-status-danger-strong">{error}</p>}
            <Button variant="ghost" type="submit" disabled={updateMutation.isPending} className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50">{updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}<span>{updateMutation.isPending ? 'Đang lưu...' : 'Lưu hồ sơ cửa hàng'}</span></Button>
          </form>
        </section>
    </IdentityEditorLayout>
  );
}
