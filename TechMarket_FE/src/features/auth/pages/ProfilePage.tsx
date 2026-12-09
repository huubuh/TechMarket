import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@/app/hooks";
import { useAuthStore } from "@/features/auth/authStore";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  KeyRound,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
  UserCheck,
} from "lucide-react";
import { authApi } from "@/features/auth/services/authApi";
import { uploadApi } from "@/features/upload/services/uploadApi";
import { Button } from "@/components/ui/button";
import {
  findLocationByName,
  useAddressProvinces,
  useProvinceDetails,
} from "@/features/address";
import ProfileInfoTab from "@/features/auth/components/profile/ProfileInfoTab";
import PasswordTab from "@/features/auth/components/profile/PasswordTab";
import AddressDialog from "@/features/auth/components/profile/AddressDialog";
import { authQueryKeys } from "@/features/auth/queryKeys";
import { useActiveIdentityStore } from "@/features/identity/activeIdentityStore";
import { IdentityEditorHeader, IdentityEditorLayout } from "@/features/identity/components/IdentityEditorLayout";
import ShopManagementPage from "@/features/seller/pages/ShopManagementPage";

interface UserProfileData {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  phone: string;
  role: string;
  city: string;
  district: string;
  ward: string;
  address: string;

  // Identity (CCCD)
  identityNumber: string;
  identityIssueDate: string;
  identityIssuePlace: string;

  // Demographics & Bio
  gender: string;
  dateOfBirth: string;
  bio: string;

  createdAt: string;
}

export default function ProfilePage() {
  const scope = useActiveIdentityStore((state) => state.scope);
  const isShop = scope === "SHOP";
  const setScope = useActiveIdentityStore((state) => state.setScope);
  const location = useLocation();
  const navigate = useNavigate();
  const legacyOrdersTab = new URLSearchParams(location.search).get("tab") === "orders";

  useEffect(() => {
    if (!legacyOrdersTab) return;
    setScope("PERSONAL");
    const params = new URLSearchParams(location.search);
    params.delete("tab");
    navigate(`/my/orders${params.size ? `?${params.toString()}` : ""}`, { replace: true });
  }, [legacyOrdersTab, location.search, navigate, setScope]);

  if (legacyOrdersTab) return null;
  return isShop ? <ShopManagementPage /> : <PersonalProfilePage />;
}

function PersonalProfilePage() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const updateUser = useAuthStore((state) => state.updateUser);
  const logout = useAuthStore((state) => state.logout);
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<"info" | "password">("info");
  const profileQuery = useQuery({
    queryKey: authQueryKeys.profile(user?.id ?? "anonymous"),
    enabled: isAuthenticated,
    queryFn: async () => {
      const response = await authApi.getProfile<UserProfileData>();
      if (!response.success || !response.data) {
        throw new Error("Không thể tải thông tin hồ sơ.");
      }
      return response.data;
    },
  });
  const profile = profileQuery.data ?? null;
  const [showAddressModal, setShowAddressModal] = useState(false);
  const profileLoadError = profileQuery.error instanceof Error
    ? profileQuery.error.message
    : profileQuery.isError
      ? "Không thể tải thông tin hồ sơ."
      : null;

  // Personal & Identity State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarUploadError, setAvatarUploadError] = useState<string | null>(null);

  // Identity CCCD State
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityIssueDate, setIdentityIssueDate] = useState("");
  const [identityIssuePlace, setIdentityIssuePlace] = useState("");

  // Address State
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [address, setAddress] = useState("");

  // Selection state belongs to the form; address data is shared through TanStack Query.
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<
    number | null
  >(null);
  const [selectedWardCode, setSelectedWardCode] = useState<number | null>(null);
  const provincesQuery = useAddressProvinces(showAddressModal);
  const selectedProvinceQuery = useProvinceDetails(
    selectedProvinceCode,
    showAddressModal,
  );
  const provinces = provincesQuery.provinces;
  const wards = selectedProvinceQuery.wards;
  const addressOptionsLoading = showAddressModal && (
    provincesQuery.isLoading ||
    (Boolean(selectedProvinceCode) && selectedProvinceQuery.isLoading)
  );
  const addressOptionsError = showAddressModal && (
    provincesQuery.isError || selectedProvinceQuery.isError
  )
    ? "Không thể tải dữ liệu địa chỉ. Vui lòng thử lại."
    : null;

  // Password Change State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Loading & Alert States
  const loadingProfile = profileQuery.isPending;
  const updateProfileMutation = useMutation({
    mutationFn: (payload: unknown) => authApi.updateProfile<UserProfileData>(payload),
  });
  const changePasswordMutation = useMutation({
    mutationFn: () => authApi.changePassword(oldPassword, newPassword),
  });
  const updatingProfile = updateProfileMutation.isPending;
  const changingPassword = changePasswordMutation.isPending;
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!avatarPreviewUrl) return;
    return () => URL.revokeObjectURL(avatarPreviewUrl);
  }, [avatarPreviewUrl]);

  const handleAvatarFile = async (file: File) => {
    setAvatarPreviewUrl(URL.createObjectURL(file));
    setAvatarUploadError(null);
    setAvatarUploading(true);
    try {
      const response = await uploadApi.uploadImage(file, "listings");
      if (!response.success || !response.data?.url) {
        throw new Error("Không tải được ảnh đại diện.");
      }
      setAvatarUrl(response.data.url);
      setAvatarPreviewUrl(null);
    } catch (error) {
      setAvatarPreviewUrl(null);
      setAvatarUploadError(error instanceof Error ? error.message : "Không tải được ảnh đại diện.");
    } finally {
      setAvatarUploading(false);
    }
  };

  const clearAvatar = () => {
    setAvatarUrl("");
    setAvatarPreviewUrl(null);
    setAvatarUploadError(null);
  };

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "password" || tabParam === "info") {
        setActiveTab(tabParam);
      }
    }
  }, []);

  const handleOpenAddressModal = () => {
    setShowAddressModal(true);
  };

  const handleCloseAddressModal = () => {
    setShowAddressModal(false);
  };

  const handleProvinceChange = (value: string) => {
    const code = value ? Number(value) : null;
    const selectedProvince =
      code === null ? undefined : provinces.find((item) => item.code === code);

    setSelectedProvinceCode(code);
    setCity(selectedProvince?.name ?? "");
    setDistrict("");
    setSelectedWardCode(null);
    setWard("");
  };

  const handleWardChange = (value: string) => {
    const code = value ? Number(value) : null;
    const selectedWard = code === null ? undefined : wards.find((item) => item.code === code);
    setDistrict("");
    setSelectedWardCode(code);
    setWard(selectedWard?.name ?? "");
  };

  const handleRetryAddressOptions = () => {
    if (provincesQuery.isError || provinces.length === 0) {
      void provincesQuery.refetch();
      return;
    }
    if (selectedProvinceCode) void selectedProvinceQuery.refetch();
  };

  useEffect(() => {
    if (!showAddressModal || provinces.length === 0) return;
    const matchedProvince = findLocationByName(provinces, city);
    if (!matchedProvince) {
      setSelectedProvinceCode(null);
      setSelectedWardCode(null);
      return;
    }
    setSelectedProvinceCode(matchedProvince.code);
    setCity(matchedProvince.name);
  }, [showAddressModal, provinces, city]);

  useEffect(() => {
    const province = selectedProvinceQuery.province;
    const provinceForCity = findLocationByName(provinces, city);
    if (
      !showAddressModal ||
      !province ||
      String(provinceForCity?.code) !== String(province.code) ||
      String(province.code) !== String(selectedProvinceCode)
    ) return;

    const matchedWard = findLocationByName(province.wards ?? [], ward);
    setSelectedWardCode(matchedWard?.code ?? null);
    setWard(matchedWard?.name ?? "");
    if (!matchedWard) setDistrict("");
  }, [
    showAddressModal,
    provinces,
    city,
    selectedProvinceCode,
    selectedProvinceQuery.province,
    ward,
  ]);

  useEffect(() => {
    if (!isAuthenticated) router.push("/login");
  }, [isAuthenticated, router]);

  useEffect(() => {
    const data = profileQuery.data;
    if (!data) return;
    setFullName(data.fullName || "");
    setPhone(data.phone || "");
    setGender(data.gender || "MALE");
    setDateOfBirth(data.dateOfBirth || "");
    setBio(data.bio || "");
    setAvatarUrl(data.avatarUrl || "");
    setIdentityNumber(data.identityNumber || "");
    setIdentityIssueDate(data.identityIssueDate || "");
    setIdentityIssuePlace(data.identityIssuePlace || "");
    setCity(data.city || "");
    setDistrict(data.district || "");
    setWard(data.ward || "");
    setAddress(data.address || "");
  }, [profileQuery.data]);

  const validateFormFields = () => {
    if (fullName.trim().length < 2) {
      setProfileError("Họ và tên phải có ít nhất 2 ký tự.");
      return false;
    }
    if (phone && !/^0[35789]\d{8}$/.test(phone.trim())) {
      setProfileError("Số điện thoại không đúng định dạng.");
      return false;
    }
    if (identityNumber && !/^\d{12}$/.test(identityNumber.trim())) {
      setProfileError("Số CCCD phải gồm đúng 12 chữ số.");
      return false;
    }
    return true;
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFormFields()) return;
    setProfileSuccess(null);
    setProfileError(null);

    try {
      const payload = {
        fullName,
        phone,
        gender,
        dateOfBirth: dateOfBirth || null,
        bio,
        avatarUrl,
        identityNumber,
        identityIssueDate: identityIssueDate || null,
        identityIssuePlace,
        city,
        district,
        ward,
        address,
      };

      const res = await updateProfileMutation.mutateAsync(payload);

      if (res.success && res.data) {
        queryClient.setQueryData(
          authQueryKeys.profile(user?.id ?? "anonymous"),
          res.data,
        );
        if (user?.id) {
          void queryClient.invalidateQueries({
            queryKey: authQueryKeys.publicProfile(user.id),
          });
        }
        updateUser({ fullName, avatarUrl, phone });
        setProfileSuccess("Cập nhật trọn bộ hồ sơ người dùng thành công!");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setProfileError(err.message);
      } else {
        setProfileError("Cập nhật hồ sơ thất bại.");
      }
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordSuccess(null);
    setPasswordError(null);

    try {
      const res = await changePasswordMutation.mutateAsync();

      if (res.success) {
        setPasswordSuccess("Đổi mật khẩu thành công!");
        setOldPassword("");
        setNewPassword("");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setPasswordError(err.message);
      } else {
        setPasswordError("Mật khẩu hiện tại không chính xác.");
      }
    }
  };

  if (loadingProfile) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" /> Đang tải hồ
          sơ...
        </div>
      </div>
    );
  }

  return (
    <IdentityEditorLayout>
        <IdentityEditorHeader
          name={profile?.fullName ?? ""}
          email={<><Mail className="h-3.5 w-3.5 text-cyan-600" aria-hidden="true" />{profile?.email}</>}
          avatarUrl={avatarUrl}
          badges={
            <>
              {profile?.identityNumber && (
                <span className="flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700">
                  <UserCheck className="h-3.5 w-3.5 text-cyan-600" aria-hidden="true" /> Đã cập nhật CCCD
                </span>
              )}
              {profile?.role === "ADMIN" && (
                <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700">Quản trị viên</span>
              )}
            </>
          }
          details={
            <>
              {profile?.phone && <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{profile.phone}</span>}
              {profile?.city && <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />{profile.city}{profile.district ? `, ${profile.district}` : ""}</span>}
              <span className="flex items-center gap-1"><Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />Tham gia {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString("vi-VN") : "N/A"}</span>
            </>
          }
          actions={(
            <Button variant="ghost"
              onClick={logout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-status-danger-soft-strong hover:text-status-danger"
            >
              Đăng xuất
            </Button>
          )}
        />

        {/* Tab Navigation */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          <Button variant="ghost"
            onClick={() => setActiveTab("info")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "info"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Cá nhân</span>
          </Button>

          <Button variant="ghost"
            onClick={() => setActiveTab("password")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "password"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Đổi mật khẩu</span>
          </Button>
        </div>

        {/* Global Notifications */}
        {profileSuccess && (
          <div className="p-3.5 rounded-xl bg-status-success-soft border border-status-success-border flex items-center gap-2 text-status-success text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-status-success shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {(profileError ?? profileLoadError) && (
          <div className="p-3.5 rounded-xl bg-status-danger-soft border border-status-danger-border flex items-center gap-2 text-status-danger-strong text-xs">
            <AlertCircle className="w-4 h-4 text-status-danger shrink-0" />
            <span>{profileError ?? profileLoadError}</span>
          </div>
        )}

        {/* TAB 1: PERSONAL & IDENTITY CCCD */}
        {activeTab === "info" && (
          <ProfileInfoTab
            avatarImageUrl={avatarPreviewUrl ?? avatarUrl}
            onAvatarFile={(file) => void handleAvatarFile(file)}
            onAvatarClear={clearAvatar}
            canClearAvatar={Boolean(avatarUrl || avatarPreviewUrl)}
            avatarUploading={avatarUploading}
            avatarError={avatarUploadError}
            fullName={fullName}
            setFullName={setFullName}
            phone={phone}
            setPhone={setPhone}
            gender={gender}
            setGender={setGender}
            dateOfBirth={dateOfBirth}
            setDateOfBirth={setDateOfBirth}
            identityNumber={identityNumber}
            setIdentityNumber={setIdentityNumber}
            identityIssueDate={identityIssueDate}
            setIdentityIssueDate={setIdentityIssueDate}
            identityIssuePlace={identityIssuePlace}
            setIdentityIssuePlace={setIdentityIssuePlace}
            bio={bio}
            setBio={setBio}
            updatingProfile={updatingProfile}
            onSubmit={handleUpdateProfile}
            onOpenAddress={handleOpenAddressModal}
          />
        )}

        {activeTab === "password" && (
          <PasswordTab
            oldPassword={oldPassword}
            setOldPassword={setOldPassword}
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            changingPassword={changingPassword}
            success={passwordSuccess}
            error={passwordError}
            onSubmit={handleChangePassword}
          />
        )}

        <AddressDialog
        open={showAddressModal}
        onClose={handleCloseAddressModal}
        onRetry={handleRetryAddressOptions}
        onProvinceChange={handleProvinceChange}
        onWardChange={handleWardChange}
        provinces={provinces}
        wards={wards}
        selectedProvinceCode={selectedProvinceCode}
        selectedWardCode={selectedWardCode}
        address={address}
        setAddress={setAddress}
        loading={addressOptionsLoading}
        error={addressOptionsError}
      />
    </IdentityEditorLayout>
  );
}
