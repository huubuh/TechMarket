import { useCallback, useEffect, useRef, useState } from "react";
import Link from "@/components/ui/Link";
import { useAuth, useRouter } from "@/app/hooks";
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  KeyRound,
  Package,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Lock,
  ShieldAlert,
  CreditCard,
  FileText,
  UserCheck,
  BarChart3,
  ShoppingBag,
  Truck,
  Clock,
  XCircle,
  TrendingUp,
  X,
  ChevronDown,
} from "lucide-react";
import { authApi } from "@/features/auth/authApi";
import ImageUpload from "@/components/ui/ImageUpload";
import { orderApi, type OrderItemData } from "@/features/order/orderApi";
import {
  getDistrictWithWards,
  getProvinceWithDistricts,
  getProvinces,
  type District,
  type Province,
  type Ward,
} from "@/services/addressLocationApi";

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

  // Bank Account
  bankName: string;
  bankAccountNumber: string;
  bankAccountName: string;

  isVerified: boolean;
  createdAt: string;
}

const VIETNAM_BANKS = [
  "Vietcombank (VCB)",
  "MB Bank (MB)",
  "Techcombank (TCB)",
  "BIDV",
  "VPBank",
  "Agribank",
  "ACB",
  "Sacombank",
  "TPBank",
  "VIB",
  "VietinBank",
];

const ORDER_STATUS_LABELS: Record<OrderItemData["status"], string> = {
  PENDING: "Chờ xác nhận",
  CONFIRMED: "Đã xác nhận",
  SHIPPING: "Đang giao hàng",
  COMPLETED: "Hoàn tất",
  CANCELLED: "Đã hủy",
};

const normalizeLocationName = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/thanh pho|tp|tinh|quan|huyen|thi xa|thi tran|phuong|xa/g, "")
    .replace(/[^a-z0-9]/g, "");

const findLocationByName = <T extends { name: string }>(
  items: T[],
  value: string,
) => {
  const normalizedValue = normalizeLocationName(value);
  if (!normalizedValue) return undefined;
  return items.find(
    (item) => normalizeLocationName(item.name) === normalizedValue,
  );
};

export default function ProfilePage() {
  const router = useRouter();
  const { isAuthenticated, updateUser, logout } = useAuth();

  const [activeTab, setActiveTab] = useState<
    "info" | "orders" | "analytics" | "bank" | "password"
  >("info");
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [orderFilter, setOrderFilter] = useState<
    "ALL" | OrderItemData["status"]
  >("ALL");
  const [purchasedOrders, setPurchasedOrders] = useState<OrderItemData[]>([]);
  const [updatingOrderId, setUpdatingOrderId] = useState<number | string | null>(null);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [ordersError, setOrdersError] = useState<string | null>(null);

  // Personal & Identity State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [gender, setGender] = useState("MALE");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [bio, setBio] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  // Identity CCCD State
  const [identityNumber, setIdentityNumber] = useState("");
  const [identityIssueDate, setIdentityIssueDate] = useState("");
  const [identityIssuePlace, setIdentityIssuePlace] = useState("");

  // Address State
  const [city, setCity] = useState("");
  const [district, setDistrict] = useState("");
  const [ward, setWard] = useState("");
  const [address, setAddress] = useState("");

  // Dynamic address selector state
  const [provinces, setProvinces] = useState<Province[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [selectedProvinceCode, setSelectedProvinceCode] = useState<
    number | null
  >(null);
  const [selectedDistrictCode, setSelectedDistrictCode] = useState<
    number | null
  >(null);
  const [selectedWardCode, setSelectedWardCode] = useState<number | null>(null);
  const [addressOptionsLoading, setAddressOptionsLoading] = useState(false);
  const [addressOptionsError, setAddressOptionsError] = useState<string | null>(
    null,
  );
  const addressRequestIdRef = useRef(0);
  const addressAbortControllerRef = useRef<AbortController | null>(null);

  // Bank Account State
  const [bankName, setBankName] = useState(VIETNAM_BANKS[0]);
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankAccountName, setBankAccountName] = useState("");

  // Password Change State
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  // Loading & Alert States
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const loadProfileData = useCallback(async () => {
    setLoadingProfile(true);
    try {
      const res = await authApi.getProfile<UserProfileData>();
      if (res.success && res.data) {
        const d = res.data;
        setProfile(d);
        setFullName(d.fullName || "");
        setPhone(d.phone || "");
        setGender(d.gender || "MALE");
        setDateOfBirth(d.dateOfBirth || "");
        setBio(d.bio || "");
        setAvatarUrl(d.avatarUrl || "");

        setIdentityNumber(d.identityNumber || "");
        setIdentityIssueDate(d.identityIssueDate || "");
        setIdentityIssuePlace(d.identityIssuePlace || "");

        setCity(d.city || "");
        setDistrict(d.district || "");
        setWard(d.ward || "");
        setAddress(d.address || "");

        setBankName(d.bankName || VIETNAM_BANKS[0]);
        setBankAccountNumber(d.bankAccountNumber || "");
        setBankAccountName(d.bankAccountName ? String(d.bankAccountName) : "");
      }
    } catch {
      setProfileError("Không thể tải thông tin hồ sơ.");
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get("tab");
      if (tabParam === "orders" || tabParam === "bank" || tabParam === "password" || tabParam === "info" || tabParam === "analytics") {
        setActiveTab(tabParam as any);
      }
    }
  }, []);

  const loadPurchasedOrders = useCallback(async () => {
    setLoadingOrders(true);
    setOrdersError(null);
    try {
      const response = await orderApi.getBoughtOrders<{
        content?: OrderItemData[];
      } | OrderItemData[]>({
        page: "0",
        size: "50",
      });

      const data = response.data;
      setPurchasedOrders(Array.isArray(data) ? data : data?.content ?? []);
    } catch (requestError) {
      setPurchasedOrders([]);
      setOrdersError(
        requestError instanceof Error
          ? requestError.message
          : "Không thể tải đơn mua.",
      );
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated || (activeTab !== "orders" && activeTab !== "analytics")) return;
    void loadPurchasedOrders();
  }, [activeTab, isAuthenticated, loadPurchasedOrders]);

  const handleUpdateOrderStatus = async (orderId: number | string, nextStatus: string) => {
    setUpdatingOrderId(orderId);
    try {
      const res = await orderApi.updateOrderStatus(orderId, nextStatus);
      if (res.success) {
        await loadPurchasedOrders();
      } else {
        alert(res.message || "Không thể cập nhật trạng thái đơn hàng.");
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : "Có lỗi xảy ra khi cập nhật đơn hàng.");
    } finally {
      setUpdatingOrderId(null);
    }
  };

  const beginAddressRequest = () => {
    addressAbortControllerRef.current?.abort();
    const controller = new AbortController();
    const requestId = addressRequestIdRef.current + 1;
    addressRequestIdRef.current = requestId;
    addressAbortControllerRef.current = controller;
    return { controller, requestId };
  };

  const isCurrentAddressRequest = (requestId: number, signal: AbortSignal) =>
    requestId === addressRequestIdRef.current && !signal.aborted;

  const handleAddressApiError = (error: unknown) => {
    if (error instanceof DOMException && error.name === "AbortError") return;
    console.error("Unable to load address location data.", error);
    setAddressOptionsError("Không thể tải dữ liệu địa chỉ. Vui lòng thử lại.");
  };

  const hydrateAddressSelection = async (
    provinceList: Province[],
    requestId: number,
    signal: AbortSignal,
  ) => {
    const matchedProvince = findLocationByName(provinceList, city);
    if (!matchedProvince) {
      if (!isCurrentAddressRequest(requestId, signal)) return;
      setSelectedProvinceCode(null);
      setSelectedDistrictCode(null);
      setSelectedWardCode(null);
      setDistricts([]);
      setWards([]);
      return;
    }

    setSelectedProvinceCode(matchedProvince.code);
    setCity(matchedProvince.name);

    const provinceDetails = await getProvinceWithDistricts(
      matchedProvince.code,
      signal,
    );
    if (!isCurrentAddressRequest(requestId, signal)) return;
    const districtList = provinceDetails.districts ?? [];
    setDistricts(districtList);

    const matchedDistrict = findLocationByName(districtList, district);
    if (!matchedDistrict) {
      setSelectedDistrictCode(null);
      setSelectedWardCode(null);
      setDistrict("");
      setWard("");
      setWards([]);
      return;
    }

    setSelectedDistrictCode(matchedDistrict.code);
    setDistrict(matchedDistrict.name);

    const districtDetails = await getDistrictWithWards(
      matchedDistrict.code,
      signal,
    );
    if (!isCurrentAddressRequest(requestId, signal)) return;
    const wardList = districtDetails.wards ?? [];
    setWards(wardList);

    const matchedWard = findLocationByName(wardList, ward);
    setSelectedWardCode(matchedWard?.code ?? null);
    setWard(matchedWard?.name ?? "");
  };

  const handleOpenAddressModal = async () => {
    setShowAddressModal(true);
    setAddressOptionsError(null);
    const { controller, requestId } = beginAddressRequest();
    setAddressOptionsLoading(true);

    try {
      const provinceList =
        provinces.length > 0
          ? provinces
          : await getProvinces(controller.signal);

      if (!isCurrentAddressRequest(requestId, controller.signal)) return;
      if (provinces.length === 0) setProvinces(provinceList);
      await hydrateAddressSelection(provinceList, requestId, controller.signal);
    } catch (error: unknown) {
      if (isCurrentAddressRequest(requestId, controller.signal))
        handleAddressApiError(error);
    } finally {
      if (isCurrentAddressRequest(requestId, controller.signal))
        setAddressOptionsLoading(false);
    }
  };

  const handleCloseAddressModal = () => {
    addressAbortControllerRef.current?.abort();
    addressRequestIdRef.current += 1;
    setAddressOptionsLoading(false);
    setAddressOptionsError(null);
    setShowAddressModal(false);
  };

  const handleProvinceChange = async (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const value = event.target.value;
    const code = value ? Number(value) : null;
    const selectedProvince =
      code === null ? undefined : provinces.find((item) => item.code === code);

    setSelectedProvinceCode(code);
    setCity(selectedProvince?.name ?? "");
    setSelectedDistrictCode(null);
    setDistrict("");
    setDistricts([]);
    setSelectedWardCode(null);
    setWard("");
    setWards([]);
    setAddressOptionsError(null);

    if (code === null) return;

    const { controller, requestId } = beginAddressRequest();
    setAddressOptionsLoading(true);
    try {
      const provinceDetails = await getProvinceWithDistricts(
        code,
        controller.signal,
      );
      if (isCurrentAddressRequest(requestId, controller.signal)) {
        setDistricts(provinceDetails.districts ?? []);
      }
    } catch (error: unknown) {
      if (isCurrentAddressRequest(requestId, controller.signal))
        handleAddressApiError(error);
    } finally {
      if (isCurrentAddressRequest(requestId, controller.signal))
        setAddressOptionsLoading(false);
    }
  };

  const handleDistrictChange = async (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const value = event.target.value;
    const code = value ? Number(value) : null;
    const selectedDistrict =
      code === null ? undefined : districts.find((item) => item.code === code);

    setSelectedDistrictCode(code);
    setDistrict(selectedDistrict?.name ?? "");
    setSelectedWardCode(null);
    setWard("");
    setWards([]);
    setAddressOptionsError(null);

    if (code === null) return;

    const { controller, requestId } = beginAddressRequest();
    setAddressOptionsLoading(true);
    try {
      const districtDetails = await getDistrictWithWards(
        code,
        controller.signal,
      );
      if (isCurrentAddressRequest(requestId, controller.signal)) {
        setWards(districtDetails.wards ?? []);
      }
    } catch (error: unknown) {
      if (isCurrentAddressRequest(requestId, controller.signal))
        handleAddressApiError(error);
    } finally {
      if (isCurrentAddressRequest(requestId, controller.signal))
        setAddressOptionsLoading(false);
    }
  };

  const handleRetryAddressOptions = () => {
    void handleOpenAddressModal();
  };

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }
    loadProfileData();
  }, [isAuthenticated, loadProfileData, router]);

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
    if (bankAccountNumber && !/^\d{6,20}$/.test(bankAccountNumber.trim())) {
      setProfileError("Số tài khoản ngân hàng phải gồm 6-20 chữ số.");
      return false;
    }
    return true;
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateFormFields()) return;
    setUpdatingProfile(true);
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
        bankName,
        bankAccountNumber,
        bankAccountName,
      };

      const res = await authApi.updateProfile<UserProfileData>(payload);

      if (res.success && res.data) {
        setProfile(res.data);
        updateUser({ fullName, avatarUrl, phone });
        setProfileSuccess("Cập nhật trọn bộ hồ sơ người dùng thành công!");
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setProfileError(err.message);
      } else {
        setProfileError("Cập nhật hồ sơ thất bại.");
      }
    } finally {
      setUpdatingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPassword(true);
    setPasswordSuccess(null);
    setPasswordError(null);

    try {
      const res = await authApi.changePassword(oldPassword, newPassword);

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
    } finally {
      setChangingPassword(false);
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
    <div className="px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Header Profile Banner Card */}
        <div className="flex flex-col items-center justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-start sm:p-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div>
              <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 text-xl font-semibold text-cyan-700">
                {avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={fullName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>
                    {fullName ? fullName.charAt(0).toUpperCase() : "U"}
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                <h1 className="text-xl font-semibold text-slate-900">
                  {profile?.fullName}
                </h1>
                {profile?.isVerified ? (
                  <span className="flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Đã
                    xác thực
                  </span>
                ) : (
                  <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700">
                    Chưa xác thực
                  </span>
                )}

                {profile?.identityNumber && (
                  <span className="flex items-center gap-1 rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-600" /> Đã cập
                    nhật CCCD
                  </span>
                )}

                {profile?.role === "ADMIN" && (
                  <span className="rounded-full bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-700">
                    Quản trị viên
                  </span>
                )}
              </div>

              <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500 sm:justify-start">
                <Mail className="w-3.5 h-3.5 text-cyan-600" /> {profile?.email}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs text-slate-500 sm:justify-start">
                {profile?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" />{" "}
                    {profile.phone}
                  </span>
                )}
                {profile?.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" />{" "}
                    {profile.city}{" "}
                    {profile.district ? `, ${profile.district}` : ""}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Tham gia{" "}
                  {profile?.createdAt
                    ? new Date(profile.createdAt).toLocaleDateString("vi-VN")
                    : "N/A"}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:flex-col">
            {(profile?.role === "SELLER" || profile?.role === "ADMIN") && (
              <Link
                href="/seller/dashboard"
                className="flex items-center gap-1.5 rounded-lg border border-cyan-200 bg-cyan-50 px-4 py-2 text-xs font-semibold text-cyan-700 hover:bg-cyan-100"
              >
                <BarChart3 className="h-4 w-4" />
                <span>Quản lý tin</span>
              </Link>
            )}
            {profile?.role === "ADMIN" && (
              <Link
                href="/admin"
                className="flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Quản trị</span>
              </Link>
            )}
            <button
              onClick={logout}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:text-rose-600"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setActiveTab("info")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "info"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>Cá nhân</span>
          </button>

          <button
            onClick={() => setActiveTab("orders")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "orders"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Đơn mua ({purchasedOrders.length})</span>
          </button>

          <button
            onClick={() => setActiveTab("analytics")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "analytics"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Thống kê</span>
          </button>

          <button
            onClick={() => setActiveTab("bank")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "bank"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Ngân hàng</span>
          </button>

          <button
            onClick={() => setActiveTab("password")}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-xs font-medium transition sm:text-sm ${
              activeTab === "password"
                ? "bg-cyan-50 text-cyan-700"
                : "text-slate-500 hover:bg-slate-50 hover:text-slate-900"
            }`}
          >
            <KeyRound className="w-4 h-4" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>

        {/* Global Notifications */}
        {profileSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {profileError && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        {/* TAB 1: PERSONAL & IDENTITY CCCD */}
        {activeTab === "info" && (
          <div className="space-y-6">
            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
                <FileText className="w-5 h-5 text-cyan-600" />
                <span>Thông tin cá nhân</span>
              </h2>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Ảnh đại diện (Avatar)
                  </label>
                  <ImageUpload
                    images={
                      avatarUrl ? [{ url: avatarUrl, publicId: "avatar" }] : []
                    }
                    onChange={(imgs: Array<{ url: string; publicId?: string }>) => setAvatarUrl(imgs[0]?.url || "")}
                    maxFiles={1}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Họ và tên *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Số điện thoại *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Giới tính
                    </label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                    >
                      <option value="MALE">Nam</option>
                      <option value="FEMALE">Nữ</option>
                      <option value="OTHER">Khác</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Ngày tháng năm sinh
                    </label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    void handleOpenAddressModal();
                  }}
                  aria-label="Mở chọn địa chỉ"
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 text-left transition hover:border-cyan-400 hover:bg-cyan-50/70"
                >
                  <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-slate-700">
                    <MapPin className="h-4 w-4 shrink-0 text-cyan-600" />
                    <span>Địa chỉ</span>
                  </span>
                  <ChevronDown className="h-5 w-5 shrink-0 text-cyan-700" />
                </button>

                {/* CCCD Identity Section */}
                <details className="group rounded-xl border border-cyan-200 bg-cyan-50/40 p-4 transition-colors open:bg-cyan-50/70">
                  <summary className="flex list-none cursor-pointer items-center gap-1.5 text-sm font-medium text-cyan-800 [&::-webkit-details-marker]:hidden">
                    <UserCheck className="w-4 h-4 text-cyan-600" />
                    <span>Thông tin định danh</span>
                    <ChevronDown className="ml-auto h-5 w-5 text-cyan-700 transition-transform group-open:rotate-180" />
                  </summary>

                  <div className="mt-4 space-y-1">
                    <label className="text-xs font-semibold text-slate-700">
                      Số CCCD / CMND (12 chữ số) *
                    </label>
                    <input
                      type="text"
                      maxLength={12}
                      placeholder="001204012345"
                      value={identityNumber}
                      onChange={(e) => setIdentityNumber(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Ngày cấp CCCD
                      </label>
                      <input
                        type="date"
                        value={identityIssueDate}
                        onChange={(e) => setIdentityIssueDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">
                        Nơi cấp CCCD
                      </label>
                      <input
                        type="text"
                        placeholder="Cục CSQLHC về trật tự xã hội"
                        value={identityIssuePlace}
                        onChange={(e) => setIdentityIssuePlace(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                      />
                    </div>
                  </div>
                </details>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">
                    Tiểu sử / Mô tả bản thân & Cửa hàng
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Giới thiệu kinh nghiệm mua bán linh kiện PC, bảo hành..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updatingProfile}
                  className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
                >
                  {updatingProfile ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Save className="w-4 h-4" />
                  )}
                  <span>Lưu thông tin hồ sơ</span>
                </button>
              </form>
            </div>
          </div>
        )}

        {activeTab === "password" && (
          <div className="max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              <KeyRound className="w-5 h-5 text-cyan-600" />
              <span>Đổi mật khẩu</span>
            </h2>

            {passwordSuccess && (
              <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{passwordSuccess}</span>
              </div>
            )}

            {passwordError && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{passwordError}</span>
              </div>
            )}

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Mật khẩu mới
                </label>
                <div className="relative">
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <button
                type="submit"
                disabled={changingPassword}
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {changingPassword ? "Đang cập nhật..." : "Cập nhật mật khẩu"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 2: BANK PAYOUT DETAILS */}
        {activeTab === "bank" && (
          <div className="max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="flex items-center gap-2 border-b border-slate-100 pb-3 text-base font-semibold text-slate-900">
              <CreditCard className="w-5 h-5 text-cyan-600" />
              <span>Tài khoản ngân hàng</span>
            </h2>

            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-cyan-700 via-cyan-600 to-slate-900 p-5 text-white shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <span className="text-sm font-semibold tracking-wide">
                  TECHMARKET PAY
                </span>
                <CreditCard className="h-6 w-6 opacity-80" />
              </div>
              <p className="mt-8 font-mono text-lg tracking-[0.18em]">
                {bankAccountNumber || "•••• •••• ••••"}
              </p>
              <div className="mt-5 flex items-end justify-between gap-3 text-xs">
                <div>
                  <p className="uppercase text-cyan-100">Chủ tài khoản</p>
                  <p className="mt-1 font-semibold uppercase">
                    {bankAccountName || "CHƯA CẬP NHẬT"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="uppercase text-cyan-100">Ngân hàng</p>
                  <p className="mt-1 font-semibold">{bankName || "—"}</p>
                </div>
              </div>
            </div>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tên Ngân hàng *
                </label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                >
                  {VIETNAM_BANKS.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Số tài khoản ngân hàng *
                </label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="10123456789"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">
                  Tên chủ tài khoản (Viết hoa không dấu) *
                </label>
                <input
                  type="text"
                  required
                  placeholder="NGUYEN VAN A"
                  value={bankAccountName}
                  onChange={(e) =>
                    setBankAccountName(e.target.value.toUpperCase())
                  }
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold uppercase text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={updatingProfile}
                className="flex items-center justify-center gap-2 rounded-lg bg-cyan-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700 disabled:opacity-50"
              >
                {updatingProfile ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Lưu thông tin ngân hàng</span>
              </button>
            </form>
          </div>
        )}

        {activeTab === "orders" && (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <ShoppingBag className="h-5 w-5 text-cyan-600" /> Đơn mua của
                  tôi
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Theo dõi các giao dịch và đơn hàng gần đây.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    "ALL",
                    "PENDING",
                    "CONFIRMED",
                    "SHIPPING",
                    "COMPLETED",
                    "CANCELLED",
                  ] as const
                ).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setOrderFilter(status)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${orderFilter === status ? "bg-cyan-600 text-white shadow-xs" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
                  >
                    {status === "ALL" ? "Tất cả" : ORDER_STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>
            {loadingOrders ? (
              <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 p-8 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-cyan-600" /> Đang tải đơn mua...
              </div>
            ) : ordersError ? (
              <p className="rounded-xl bg-amber-50 p-8 text-center text-sm text-amber-800">
                {ordersError}
              </p>
            ) : (
              <>
                <div className="space-y-4">
                  {purchasedOrders
                    .filter(
                      (order) =>
                        orderFilter === "ALL" || order.status === orderFilter,
                    )
                    .map((order) => (
                      <div
                        key={order.id}
                        className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-slate-300"
                      >
                        {/* Header: Order Code & Date */}
                        <div className="flex flex-wrap items-center justify-between border-b border-slate-100 pb-3 gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
                              {order.orderCode}
                            </span>
                            <span className="text-xs text-slate-500">
                              Người bán: <strong className="text-slate-700">{order.seller?.fullName}</strong>
                            </span>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400">
                              {new Date(order.createdAt).toLocaleDateString("vi-VN")}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                order.status === "COMPLETED"
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : order.status === "CANCELLED"
                                  ? "bg-rose-50 text-rose-700 border border-rose-200"
                                  : order.status === "SHIPPING"
                                  ? "bg-blue-50 text-blue-700 border border-blue-200"
                                  : order.status === "CONFIRMED"
                                  ? "bg-cyan-50 text-cyan-700 border border-cyan-200"
                                  : "bg-amber-50 text-amber-700 border border-amber-200"
                              }`}
                            >
                              {order.status === "COMPLETED" ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : order.status === "SHIPPING" ? (
                                <Truck className="h-3.5 w-3.5" />
                              ) : order.status === "CANCELLED" ? (
                                <XCircle className="h-3.5 w-3.5" />
                              ) : (
                                <Clock className="h-3.5 w-3.5" />
                              )}
                              {ORDER_STATUS_LABELS[order.status]}
                            </span>
                          </div>
                        </div>

                        {/* Product Detail */}
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                              {order.listing?.primaryImageUrl ? (
                                <img
                                  src={order.listing.primaryImageUrl}
                                  alt=""
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full items-center justify-center text-xs text-slate-400">
                                  <Package className="h-6 w-6 text-slate-300" />
                                </div>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="truncate text-sm font-semibold text-slate-900">
                                {order.listing?.title || "Sản phẩm PC Market"}
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5">
                                Số lượng: <span className="font-semibold text-slate-700">x{order.quantity}</span> · Giá:{" "}
                                <span className="font-medium text-slate-700">
                                  {(order.price || order.listing?.price || 0).toLocaleString("vi-VN")} ₫
                                </span>
                              </p>
                              <p className="text-xs text-slate-400 mt-0.5 truncate">
                                Giao đến: {order.receiverName} ({order.receiverPhone}) - {order.shippingAddress}, {order.shippingCity}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end shrink-0 self-end sm:self-center">
                            <span className="text-xs text-slate-500">Tổng tiền</span>
                            <span className="text-base font-bold text-rose-600">
                              {(order.totalAmount || (order.price * order.quantity)).toLocaleString("vi-VN")} ₫
                            </span>
                          </div>
                        </div>

                        {/* Footer Actions */}
                        <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                          <span className="text-slate-400">
                            HTVC / {order.shippingMethod === 'IN_PERSON' ? 'Nhận tại shop' : 'Giao hàng COD'}
                          </span>
                          <div className="flex items-center gap-2">
                            {order.listing?.id && (
                              <Link
                                href={`/listings/${order.listing.id}`}
                                className="rounded-lg border border-slate-200 px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-50"
                              >
                                Xem sản phẩm
                              </Link>
                            )}

                            {order.status === "PENDING" && (
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleUpdateOrderStatus(order.id, "CANCELLED")}
                                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                {updatingOrderId === order.id ? "Đang xử lý..." : "Hủy đơn hàng"}
                              </button>
                            )}

                            {order.status === "SHIPPING" && (
                              <button
                                type="button"
                                disabled={updatingOrderId === order.id}
                                onClick={() => handleUpdateOrderStatus(order.id, "COMPLETED")}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                              >
                                {updatingOrderId === order.id ? "Đang xử lý..." : "Đã nhận được hàng"}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
                {purchasedOrders.filter(
                  (order) => orderFilter === "ALL" || order.status === orderFilter,
                ).length === 0 && (
                  <p className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
                    Không có đơn hàng ở trạng thái này.
                  </p>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === "analytics" && (
          <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <BarChart3 className="h-5 w-5 text-cyan-600" /> Thống kê hoạt
                động
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Tổng quan hiệu quả mua bán trên TechMarket.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl bg-emerald-50 p-4">
                <p className="text-xs text-emerald-700">Đơn hoàn tất</p>
                <p className="mt-2 text-2xl font-semibold text-emerald-800">
                  {
                    purchasedOrders.filter(
                      (order) => order.status === "COMPLETED",
                    ).length
                  }
                </p>
              </div>
              <div className="rounded-xl bg-cyan-50 p-4">
                <p className="text-xs text-cyan-700">Tổng chi tiêu</p>
                <p className="mt-2 text-2xl font-semibold text-cyan-800">
                  {purchasedOrders
                    .reduce((sum, order) => sum + (order.totalAmount || order.price * order.quantity), 0)
                    .toLocaleString("vi-VN")}{" "}
                  đ
                </p>
              </div>
            </div>
            <div className="space-y-4">
              <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                <TrendingUp className="h-4 w-4 text-cyan-600" /> Phân bổ chi
                tiêu theo đơn hàng
              </h3>
              {purchasedOrders.map((order) => {
                const total =
                  purchasedOrders.reduce((sum, item) => sum + (item.totalAmount || item.price * item.quantity), 0) ||
                  1;
                const orderAmount = order.totalAmount || order.price * order.quantity;
                const percent = Math.round((orderAmount / total) * 100);
                return (
                  <div key={order.id}>
                    <div className="flex justify-between gap-3 text-xs">
                      <span className="truncate text-slate-600">
                        {order.listing?.title || `Đơn hàng #${order.orderCode}`}
                      </span>
                      <span className="font-semibold text-slate-800">
                        {percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-cyan-500"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {showAddressModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="address-dialog-title"
          onMouseDown={(event) =>
            event.target === event.currentTarget && handleCloseAddressModal()
          }
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              handleCloseAddressModal();
            }}
            className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="relative flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <h2
                id="address-dialog-title"
                className="flex-1 text-center text-base font-semibold text-slate-900"
              >
                Địa chỉ
              </h2>
              <button
                type="button"
                onClick={handleCloseAddressModal}
                aria-label="Đóng"
                className="absolute left-3 top-2 rounded-lg p-1.5 text-slate-700 transition-colors hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-2.5 p-4 sm:p-5">
              {addressOptionsError && (
                <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
                  <span>{addressOptionsError}</span>
                  <button
                    type="button"
                    onClick={handleRetryAddressOptions}
                    className="shrink-0 font-semibold text-cyan-700 underline underline-offset-2"
                  >
                    Thử lại
                  </button>
                </div>
              )}

              <select
                required
                aria-label="Tỉnh / thành phố"
                value={selectedProvinceCode ?? ""}
                onChange={(event) => {
                  void handleProvinceChange(event);
                }}
                disabled={addressOptionsLoading || provinces.length === 0}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option hidden value="">
                  {addressOptionsLoading && provinces.length === 0
                    ? "Đang tải..."
                    : "Chọn tỉnh / thành phố"}
                </option>
                {provinces.map((province) => (
                  <option key={province.code} value={province.code}>
                    {province.name}
                  </option>
                ))}
              </select>

              <select
                required
                disabled={
                  addressOptionsLoading ||
                  selectedProvinceCode === null ||
                  districts.length === 0
                }
                aria-label="Quận / huyện"
                value={selectedDistrictCode ?? ""}
                onChange={(event) => {
                  void handleDistrictChange(event);
                }}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option hidden value="">
                  {addressOptionsLoading &&
                  selectedProvinceCode !== null &&
                  districts.length === 0
                    ? "Đang tải..."
                    : "Chọn quận / huyện"}
                </option>
                {districts.map((districtOption) => (
                  <option key={districtOption.code} value={districtOption.code}>
                    {districtOption.name}
                  </option>
                ))}
              </select>

              <select
                required
                disabled={
                  addressOptionsLoading ||
                  selectedDistrictCode === null ||
                  wards.length === 0
                }
                aria-label="Phường / xã"
                value={selectedWardCode ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  const code = value ? Number(value) : null;
                  const selectedWard =
                    code === null
                      ? undefined
                      : wards.find((item) => item.code === code);
                  setSelectedWardCode(code);
                  setWard(selectedWard?.name ?? "");
                }}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-700 outline-none transition-colors focus:border-cyan-500 focus-visible:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-400"
              >
                <option hidden value="">
                  {addressOptionsLoading &&
                  selectedDistrictCode !== null &&
                  wards.length === 0
                    ? "Đang tải..."
                    : "Chọn phường / xã"}
                </option>
                {wards.map((wardOption) => (
                  <option key={wardOption.code} value={wardOption.code}>
                    {wardOption.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                aria-label="Địa chỉ cụ thể"
                placeholder="Địa chỉ cụ thể"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                className="h-12 w-full rounded-lg border border-slate-300 bg-white px-3.5 text-sm text-slate-700 outline-none transition-colors placeholder:text-slate-500 focus:border-cyan-500 focus-visible:outline-none"
              />
            </div>

            <div className="border-t border-slate-100 p-4 sm:p-5">
              <button
                type="submit"
                className="w-full rounded-lg bg-cyan-600 py-3 text-sm font-semibold text-white transition-colors hover:bg-cyan-700"
              >
                XONG
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
