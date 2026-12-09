import type { FormEventHandler } from 'react';
import { ChevronDown, FileText, Loader2, MapPin, Save, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import IdentityAvatarUploadField from '@/features/identity/components/IdentityAvatarUploadField';

interface ProfileInfoTabProps {
  avatarImageUrl: string;
  onAvatarFile: (file: File) => void;
  onAvatarClear: () => void;
  canClearAvatar: boolean;
  avatarUploading: boolean;
  avatarError: string | null;
  fullName: string;
  setFullName: (value: string) => void;
  phone: string;
  setPhone: (value: string) => void;
  gender: string;
  setGender: (value: string) => void;
  dateOfBirth: string;
  setDateOfBirth: (value: string) => void;
  identityNumber: string;
  setIdentityNumber: (value: string) => void;
  identityIssueDate: string;
  setIdentityIssueDate: (value: string) => void;
  identityIssuePlace: string;
  setIdentityIssuePlace: (value: string) => void;
  bio: string;
  setBio: (value: string) => void;
  updatingProfile: boolean;
  onSubmit: FormEventHandler<HTMLFormElement>;
  onOpenAddress: () => void;
}

export default function ProfileInfoTab({
  avatarImageUrl,
  onAvatarFile,
  onAvatarClear,
  canClearAvatar,
  avatarUploading,
  avatarError,
  fullName,
  setFullName,
  phone,
  setPhone,
  gender,
  setGender,
  dateOfBirth,
  setDateOfBirth,
  identityNumber,
  setIdentityNumber,
  identityIssueDate,
  setIdentityIssueDate,
  identityIssuePlace,
  setIdentityIssuePlace,
  bio,
  setBio,
  updatingProfile,
  onSubmit,
  onOpenAddress,
}: ProfileInfoTabProps) {
  return (
    <div className="space-y-6">
      <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
          <FileText className="h-5 w-5 text-cyan-600" />
          <span>Thông tin cá nhân</span>
        </h2>

        <form onSubmit={onSubmit} className="space-y-4">
          <IdentityAvatarUploadField
            label="Ảnh đại diện (Avatar)"
            imageUrl={avatarImageUrl}
            onFileChange={onAvatarFile}
            onRemove={onAvatarClear}
            canRemove={canClearAvatar}
            uploading={avatarUploading}
            error={avatarError}
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Họ và tên *</label>
              <Input
                type="text"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Số điện thoại *</label>
              <Input
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                placeholder="0912345678"
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Giới tính</label>
              <Select value={gender} onValueChange={setGender}>
                <SelectTrigger
                  aria-label="Giới tính"
                  className="w-full rounded-xl border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MALE">Nam</SelectItem>
                  <SelectItem value="FEMALE">Nữ</SelectItem>
                  <SelectItem value="OTHER">Khác</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700">Ngày tháng năm sinh</label>
              <Input
                type="date"
                value={dateOfBirth}
                onChange={(event) => setDateOfBirth(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <Button
            variant="ghost"
            type="button"
            onClick={onOpenAddress}
            aria-label="Mở chọn địa chỉ"
            className="flex w-full items-center justify-between gap-3 border-t border-slate-100 pt-4 text-left transition hover:bg-slate-50"
          >
            <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-cyan-600" />
              <span>Địa chỉ</span>
            </span>
            <ChevronDown className="h-5 w-5 shrink-0 text-cyan-700" />
          </Button>

          <details className="group border-t border-slate-100 pt-4">
            <summary className="flex list-none cursor-pointer items-center gap-1.5 text-sm font-medium text-cyan-800 [&::-webkit-details-marker]:hidden">
              <UserCheck className="h-4 w-4 text-cyan-600" />
              <span>Thông tin định danh</span>
              <ChevronDown className="ml-auto h-5 w-5 text-cyan-700 transition-transform group-open:rotate-180" />
            </summary>

            <div className="mt-4 space-y-1">
              <label className="text-xs font-semibold text-slate-700">Số CCCD / CMND (12 chữ số) *</label>
              <Input
                type="text"
                maxLength={12}
                placeholder="001204012345"
                value={identityNumber}
                onChange={(event) => setIdentityNumber(event.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 transition focus:border-cyan-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Ngày cấp CCCD</label>
                <Input
                  type="date"
                  value={identityIssueDate}
                  onChange={(event) => setIdentityIssueDate(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:outline-none"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Nơi cấp CCCD</label>
                <Input
                  type="text"
                  placeholder="Cục CSQLHC về trật tự xã hội"
                  value={identityIssuePlace}
                  onChange={(event) => setIdentityIssuePlace(event.target.value)}
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 transition focus:border-cyan-600 focus:outline-none"
                />
              </div>
            </div>
          </details>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-700">Tiểu sử / Mô tả bản thân &amp; Cửa hàng</label>
            <Textarea
              rows={3}
              placeholder="Giới thiệu kinh nghiệm mua bán linh kiện PC, bảo hành..."
              value={bio}
              onChange={(event) => setBio(event.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 transition focus:border-cyan-600 focus:bg-white focus:outline-none"
            />
          </div>

          <Button
            variant="ghost"
            type="submit"
            disabled={updatingProfile || avatarUploading}
            className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
          >
            {updatingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Lưu thông tin hồ sơ</span>
          </Button>
        </form>
      </div>
    </div>
  );
}
