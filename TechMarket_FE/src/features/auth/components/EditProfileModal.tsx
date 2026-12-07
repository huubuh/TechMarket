import { type ChangeEvent, useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, Loader2, MapPin, Trash2, UserRound } from "lucide-react";
import { Input, Modal, Tabs, message } from "@/components/ui/antd";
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
  bio?: string;
  avatarUrl?: string;
}

interface EditProfileModalProps {
  open: boolean;
  onClose: () => void;
  initialTab?: "info" | "address";
}

/** Hộp thoại chỉnh sửa hồ sơ cá nhân (ảnh đại diện, họ tên, số điện thoại, giới thiệu) và sổ địa chỉ nhận hàng. */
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
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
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
    setBio(data.bio || "");
    setAvatarUrl(data.avatarUrl || "");
  }, [open, profileQuery.data]);

  const updateMutation = useMutation({
    mutationFn: async () => {
      const payload = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        bio: bio.trim(),
        avatarUrl,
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

  /** Tải tệp ảnh đại diện lên Cloudinary và gán đường dẫn mới cho hồ sơ. */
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

  /** Kiểm tra hợp lệ họ tên, số điện thoại và gửi yêu cầu lưu hồ sơ cá nhân. */
  const handleSave = () => {
    if (fullName.trim().length < 2) {
      setFormError("Họ và tên phải có ít nhất 2 ký tự.");
      return;
    }
    if (phone.trim() && !/^0[35789]\d{8}$/.test(phone.trim())) {
      setFormError("Số điện thoại không đúng định dạng Việt Nam (10 số).");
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
                  Thông tin cơ bản
                </span>
              ),
              children: (
                <div className="space-y-4 pt-1 text-sm">
                  {/* Ảnh đại diện */}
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

                  {/* Thông tin cơ bản */}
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
                        Số điện thoại cá nhân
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
                      <p className="text-[11px] text-slate-400">
                        Dùng cho đơn mua hàng và giao dịch cá nhân (tách riêng với hotline cửa hàng).
                      </p>
                    </div>
                  </div>

                  {/* Giới thiệu ngắn */}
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
                <div className="space-y-3 pt-1">
                  <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs leading-5 text-slate-600">
                    Lưu tối đa 5 địa chỉ nhận hàng cá nhân (địa chỉ mặc định cũng dùng làm khu vực khi bạn đăng bán đồ
                    cá nhân). Địa chỉ mặt bằng kinh doanh của cửa hàng được quản lý riêng tại trang{" "}
                    <strong className="text-slate-800">Quản lý cửa hàng</strong>.
                  </p>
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
