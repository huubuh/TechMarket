import { type ChangeEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Camera,
  ChevronDown,
  Loader2,
  MapPin,
  Trash2,
  UserCheck,
  UserRound,
} from "lucide-react";
import { Input, Modal, Select, Tabs, message } from "@/components/ui/antd";
import AddressBook from "@/features/address/components/AddressBook";
import { useAuthStore } from "@/features/auth/authStore";
import { authApi } from "@/features/auth/services/authApi";
import { authQueryKeys } from "@/features/auth/queryKeys";
import { uploadApi } from "@/features/upload/services/uploadApi";

interface FullProfileData {
  id: string;
  email?: string;
  fullName: string;
  phone?: string;
  gender?: string;
  dateOfBirth?: string | null;
  bio?: string;
  avatarUrl?: string;
  identityNumber?: string;
  identityIssueDate?: string | null;
  identityIssuePlace?: string;
}

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: "info" | "address";
}

export default function EditProfileModal({
  open,
  onClose,
  initialTab = "info",
}: EditProfileModalProps) {
  const user = useAuthStore((state) => state.user);
  const updateUser = useAuthStore((state) => state.updateUser);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"info" | "address">("info");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityIssueDate, setIdentityIssueDate] = useState("");
  const [identityIssuePlace, setIdentityIssuePlace] = useState("");
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const profileQuery = useQuery({
    queryKey: authQueryKeys.profile(user?.id ?? "anonymous"),
    enabled: Boolean(open && user?.id),
    queryFn: async () => {
      const response = await authApi.getProfile<FullProfileData>();
      if (!response.success || !response.data) {
        throw new Error(response.message || "Không thể tải thông tin hồ sơ.");
      }
      return response.data;
    },
  });

  useEffect(() => {
    if (!open) return;
    setActiveTab(initialTab);
    setFormError(null);
  }, [initialTab, open]);

  useEffect(() => {
    const data = profileQuery.data;
    if (!open || !data) return;
    setFullName(data.fullName || "");
    setPhone(data.phone || "");
    setGender(data.gender || "MALE");
    setDateOfBirth(data.dateOfBirth || "");
    setBio(data.bio || "");
    setAvatarUrl(data.avatarUrl || "");
    setIdentityNumber(data.identityNumber || "");
    setIdentityIssueDate(data.identityIssueDate || "");
    setIdentityIssuePlace(data.identityIssuePlace || "");
  }, [open, profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        gender,
        dateOfBirth: dateOfBirth || null,
        bio: bio.trim(),
        avatarUrl,
        identityNumber: identityNumber.trim(),
        identityIssueDate: identityIssueDate || null,
        identityIssuePlace: identityIssuePlace.trim(),
      };
      const res = await authApi.updateProfile<FullProfileData>(payload);
      if (!res.success || !res.data) {
        throw new Error(res.message || "Cập nhật hồ sơ thất bại.");
      }
      return res.data;
    },
    onSuccess: async (updated) => {
      updateUser({
        fullName: updated.fullName,
        avatarUrl: updated.avatarUrl || "",
        phone: updated.phone || "",
      });
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: authQueryKeys.profile(user?.id ?? "anonymous"),
        }),
        ...(user?.id
          ? [
              queryClient.invalidateQueries({
                queryKey: authQueryKeys.publicProfile(user.id),
              }),
            ]
          : []),
      ]);
      message.success("Đã cập nhật hồ sơ cá nhân!");
      onClose();
    },
    onError: (err) => {
      setFormError(err instanceof Error ? err.message : "Cập nhật hồ sơ thất bại.");
    },
  });

  const handleAvatarFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFormError("Vui lòng chọn tệp hình ảnh (JPG, PNG hoặc WebP).");
      return;
    }
    setUploadingAvatar(true);
    setFormError(null);
    try {
      const res = await uploadApi.uploadImage(file, "listings");
      if (!res.success || !res.data?.url) {
        throw new Error("Không tải được ảnh đại diện.");
      }
      setAvatarUrl(res.data.url);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Không tải được ảnh đại diện.");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSave = () => {
    if (fullName.trim().length < 2) {
      setFormError("Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }
    if (phone.trim() && !/^0[35789]\d{8}$/.test(phone.trim())) {
      setFormError("Số điện thoại không đúng định dạng Việt Nam (10 số).");
      return;
    }
    if (identityNumber.trim() && !/^\d{12}$/.test(identityNumber.trim())) {
      setFormError("Số CCCD phải gồm đúng 12 chữ số.");
      return;
    }
    setFormError(null);
    updateMutation.mutate();
  };

  return (
    <Modal
      open={open}
      centered
      width={680}
      title="Chỉnh sửa hồ sơ cá nhân"
      okText="Lưu hồ sơ"
      cancelText={activeTab === "info" ? "Hủy" : "Đóng"}
      confirmLoading={updateMutation.isPending}
      okButtonProps={{
        style: activeTab === "address" ? { display: "none" } : undefined,
        disabled: uploadingAvatar || profileQuery.isPending,
      }}
      cancelButtonProps={{ disabled: updateMutation.isPending }}
      onCancel={() => {
        if (!updateMutation.isPending) onClose();
      }}
      onOk={handleSave}
      styles={{ body: { maxHeight: "72vh", overflowY: "auto" } }}
    >
      {profileQuery.isPending ? (
        <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin" />
          Đang tải hồ sơ cá nhân...
        </div>
      ) : (
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as "info" | "address")}
          items={[
            {
              key: "info",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <UserRound className="h-3.5 w-3.5" />
                  Thông tin & CCCD
                </span>
              ),
              children: (
                <div className="space-y-4 pt-1 text-sm">
                  {/* Avatar */}
                  <div className="flex items-center gap-4">
                    <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xl font-bold text-slate-700">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
                      ) : (
                        (fullName || "U").charAt(0).toUpperCase()
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
                          {uploadingAvatar ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Camera className="h-3.5 w-3.5" />
                          )}
                          {uploadingAvatar ? "Đang tải..." : "Đổi ảnh đại diện"}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={uploadingAvatar}
                            onChange={(e) => void handleAvatarFile(e)}
                          />
                        </label>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => setAvatarUrl("")}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            Gỡ ảnh
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400">Hỗ trợ JPG, PNG, WebP.</p>
                    </div>
                  </div>

                  {/* Basic info */}
                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="space-y-1">
                      <label htmlFor="modal-profile-name" className="block text-xs font-semibold text-slate-700">
                        Họ và tên *
                      </label>
                      <Input
                        id="modal-profile-name"
                        value={fullName}
                        maxLength={100}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          setFormError(null);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="modal-profile-phone" className="block text-xs font-semibold text-slate-700">
                        Số điện thoại
                      </label>
                      <Input
                        id="modal-profile-phone"
                        value={phone}
                        placeholder="0912345678"
                        maxLength={15}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          setFormError(null);
                        }}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="modal-profile-gender" className="block text-xs font-semibold text-slate-700">
                        Giới tính
                      </label>
                      <Select
                        id="modal-profile-gender"
                        className="w-full"
                        value={gender}
                        onChange={(value: string) => setGender(value)}
                        options={[
                          { value: "MALE", label: "Nam" },
                          { value: "FEMALE", label: "Nữ" },
                          { value: "OTHER", label: "Khác" },
                        ]}
                      />
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="modal-profile-dob" className="block text-xs font-semibold text-slate-700">
                        Ngày sinh
                      </label>
                      <Input
                        id="modal-profile-dob"
                        type="date"
                        value={dateOfBirth}
                        onChange={(e) => setDateOfBirth(e.target.value)}
                      />
                    </div>
                  </div>

                  {/* Bio */}
                  <div className="space-y-1">
                    <label htmlFor="modal-profile-bio" className="block text-xs font-semibold text-slate-700">
                      Giới thiệu ngắn
                    </label>
                    <Input.TextArea
                      id="modal-profile-bio"
                      rows={3}
                      maxLength={400}
                      showCount
                      value={bio}
                      placeholder="Chia sẻ ngắn gọn về bạn hoặc khung giờ thuận tiện giao dịch..."
                      onChange={(e) => setBio(e.target.value)}
                    />
                  </div>

                  {/* Collapsible CCCD */}
                  <details className="group rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                    <summary className="flex cursor-pointer list-none items-center gap-2 text-xs font-semibold text-slate-700 [&::-webkit-details-marker]:hidden">
                      <UserCheck className="h-4 w-4 text-slate-500" />
                      <span>Thông tin định danh (CCCD — không bắt buộc)</span>
                      <ChevronDown className="ml-auto h-4 w-4 text-slate-400 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-3 space-y-3">
                      <div className="space-y-1">
                        <label htmlFor="modal-profile-cccd" className="block text-xs font-semibold text-slate-700">
                          Số CCCD (12 chữ số)
                        </label>
                        <Input
                          id="modal-profile-cccd"
                          maxLength={12}
                          placeholder="001204012345"
                          value={identityNumber}
                          onChange={(e) => {
                            setIdentityNumber(e.target.value);
                            setFormError(null);
                          }}
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label htmlFor="modal-profile-cccd-date" className="block text-xs font-semibold text-slate-700">
                            Ngày cấp
                          </label>
                          <Input
                            id="modal-profile-cccd-date"
                            type="date"
                            value={identityIssueDate}
                            onChange={(e) => setIdentityIssueDate(e.target.value)}
                          />
                        </div>
                        <div className="space-y-1">
                          <label htmlFor="modal-profile-cccd-place" className="block text-xs font-semibold text-slate-700">
                            Nơi cấp
                          </label>
                          <Input
                            id="modal-profile-cccd-place"
                            placeholder="Cục CSQLHC về TTXH"
                            value={identityIssuePlace}
                            onChange={(e) => setIdentityIssuePlace(e.target.value)}
                          />
                        </div>
                      </div>
                    </div>
                  </details>

                  {formError && (
                    <p role="alert" className="text-xs font-medium text-status-danger-strong">
                      {formError}
                    </p>
                  )}
                </div>
              ),
            },
            {
              key: "address",
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  Sổ địa chỉ
                </span>
              ),
              children: (
                <div className="pt-1">
                  <AddressBook />
                </div>
              ),
            },
          ]}
        />
      )}
    </Modal>
  );
}
