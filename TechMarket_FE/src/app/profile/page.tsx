'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  ShieldCheck,
  KeyRound,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Lock,
  Trash2,
  ExternalLink,
  ShieldAlert,
  CreditCard,
  FileText,
  Building,
  UserCheck,
  Sparkles,
  Plus,
  Edit,
  Check,
  Home,
  Briefcase,
  ChevronRight,
  LogOut,
  Store,
  X,
  BadgeCheck,
  ShoppingBag,
  BarChart3,
  TrendingUp,
  Truck,
  Clock,
  XCircle,
  Filter,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import ImageUpload from '@/components/common/ImageUpload';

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
  bankAccountName: String;

  isVerified: boolean;
  createdAt: string;
}

export interface DeliveryAddressItem {
  id: string;
  recipientName: string;
  phone: string;
  city: string;
  district: string;
  ward: string;
  streetAddress: string;
  label: 'NHÀ RIÊNG' | 'VĂN PHÒNG';
  isDefault: boolean;
}

export interface PurchasedOrderItem {
  id: string;
  orderCode: string;
  listingTitle: string;
  categoryName: string;
  primaryImage: string;
  shopName: string;
  totalPrice: number;
  quantity: number;
  orderDate: string;
  status: 'COMPLETED' | 'SHIPPING' | 'PROCESSING' | 'CANCELLED';
}

const VIETNAM_BANKS = [
  'Vietcombank (VCB)',
  'MB Bank (MB)',
  'Techcombank (TCB)',
  'BIDV',
  'VPBank',
  'Agribank',
  'ACB',
  'Sacombank',
  'TPBank',
  'VIB',
  'VietinBank',
];

// Sample Initial Purchased Orders Data
const INITIAL_PURCHASED_ORDERS: PurchasedOrderItem[] = [
  {
    id: 'ord-101',
    orderCode: '#ORD-2026-8941',
    listingTitle: 'VGA Colorful iGame GeForce RTX 5060 Ultra W OC 8GB GDDR6',
    categoryName: 'Card màn hình (VGA)',
    primaryImage: 'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=400&q=80',
    shopName: 'Ngọc Hiền Tech Store',
    totalPrice: 8490000,
    quantity: 1,
    orderDate: '10/09/2026',
    status: 'COMPLETED',
  },
  {
    id: 'ord-102',
    orderCode: '#ORD-2026-7620',
    listingTitle: 'CPU Intel Core i5-14400F Tray BH 36 Tháng Chính Hãng',
    categoryName: 'Vi xử lý (CPU)',
    primaryImage: 'https://images.unsplash.com/photo-1591799264318-7e6ef8ddb7ea?auto=format&fit=crop&w=400&q=80',
    shopName: 'KCCShop Partner',
    totalPrice: 3850000,
    quantity: 1,
    orderDate: '11/09/2026',
    status: 'SHIPPING',
  },
  {
    id: 'ord-103',
    orderCode: '#ORD-2026-6511',
    listingTitle: 'RAM Corsair Vengeance RGB 32GB (2x16GB) DDR5 6000MHz White',
    categoryName: 'Bộ nhớ RAM',
    primaryImage: 'https://images.unsplash.com/photo-1562976540-1502c2145186?auto=format&fit=crop&w=400&q=80',
    shopName: 'GearVN Flagship Store',
    totalPrice: 2990000,
    quantity: 1,
    orderDate: '05/09/2026',
    status: 'COMPLETED',
  },
];

// 3D Visual ATM Bank Card Component
function BankCardMockup({
  bankName,
  accountNumber,
  accountName,
}: {
  bankName: string;
  accountNumber: string;
  accountName: string;
}) {
  const maskedNumber = accountNumber
    ? accountNumber.replace(/\d(?=\d{4})/g, '• ').replace(/(.{4})/g, '$1 ').trim()
    : '•••• •••• •••• 8888';

  return (
    <div className="w-full max-w-sm h-48 rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-950 p-6 text-white shadow-xl relative overflow-hidden border border-cyan-500/30 flex flex-col justify-between transform transition hover:scale-[1.02] shrink-0">
      <div className="absolute -right-10 -bottom-10 w-44 h-44 rounded-full bg-cyan-500/10 blur-xl pointer-events-none" />
      <div className="absolute -left-10 -top-10 w-36 h-36 rounded-full bg-blue-500/10 blur-lg pointer-events-none" />

      {/* Card Header: Chip & Bank Name */}
      <div className="flex justify-between items-center z-10">
        <div className="flex items-center gap-2">
          <div className="w-9 h-7 rounded-md bg-amber-400/90 border border-amber-300 flex items-center justify-center shadow-inner">
            <div className="w-6 h-4 border border-amber-600/50 rounded-sm grid grid-cols-2 gap-0.5 p-0.5">
              <div className="bg-amber-500/40 rounded-sm" />
              <div className="bg-amber-500/40 rounded-sm" />
            </div>
          </div>
          <span className="text-[10px] font-black uppercase text-cyan-400 tracking-widest">DEBIT CARD</span>
        </div>
        <span className="text-xs font-black uppercase text-amber-300 tracking-wider bg-white/10 px-2.5 py-0.5 rounded-lg border border-white/10 truncate max-w-[140px]">
          {bankName || 'VIETNAM BANK'}
        </span>
      </div>

      {/* Card Number */}
      <div className="z-10 tracking-widest font-mono text-lg font-bold text-slate-100 shadow-sm pt-2">
        {maskedNumber}
      </div>

      {/* Card Footer: Owner Name */}
      <div className="flex justify-between items-end z-10 text-xs">
        <div>
          <div className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">CHỦ TÀI KHOẢN</div>
          <div className="font-extrabold text-amber-400 uppercase tracking-wide truncate max-w-[180px]">
            {accountName || 'TÊN CHỦ THẺ'}
          </div>
        </div>
        <div className="text-right">
          <div className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">TRẠNG THÁI</div>
          <div className="text-[10px] font-black text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" /> ĐÃ LIÊN KẾT
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated, updateUser, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState<
    'info' | 'address' | 'orders' | 'analytics' | 'bank' | 'security'
  >('info');
  const [profile, setProfile] = useState<UserProfileData | null>(null);

  // Personal & Identity State
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState('MALE');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  // Identity CCCD State
  const [identityNumber, setIdentityNumber] = useState('');
  const [identityIssueDate, setIdentityIssueDate] = useState('');
  const [identityIssuePlace, setIdentityIssuePlace] = useState('');

  // Address State & Multi-Address Manager
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [address, setAddress] = useState('');
  const [deliveryAddresses, setDeliveryAddresses] = useState<DeliveryAddressItem[]>([]);

  // Purchased Orders State
  const [orders, setOrders] = useState<PurchasedOrderItem[]>(INITIAL_PURCHASED_ORDERS);
  const [orderStatusFilter, setOrderStatusFilter] = useState<'ALL' | 'COMPLETED' | 'SHIPPING' | 'PROCESSING' | 'CANCELLED'>('ALL');

  // Add Address Modal State
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [newRecipientName, setNewRecipientName] = useState('');
  const [newRecipientPhone, setNewRecipientPhone] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newDistrict, setNewDistrict] = useState('');
  const [newWard, setNewWard] = useState('');
  const [newStreetAddress, setNewStreetAddress] = useState('');
  const [newLabel, setNewLabel] = useState<'NHÀ RIÊNG' | 'VĂN PHÒNG'>('NHÀ RIÊNG');
  const [newIsDefault, setNewIsDefault] = useState(false);

  // Bank Account State
  const [bankName, setBankName] = useState(VIETNAM_BANKS[0]);
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  // Real-time Form Field Validation Errors Map
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  // Loading & Alert States
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }
    loadProfileData();
  }, [isAuthenticated, router]);

  const loadProfileData = async () => {
    setLoadingProfile(true);
    try {
      const res = await fetchApi<UserProfileData>('/users/me');
      if (res.success && res.data) {
        const d = res.data;
        setProfile(d);
        setFullName(d.fullName || '');
        setPhone(d.phone || '');
        setGender(d.gender || 'MALE');
        setDateOfBirth(d.dateOfBirth || '');
        setBio(d.bio || '');
        setAvatarUrl(d.avatarUrl || '');

        setIdentityNumber(d.identityNumber || '');
        setIdentityIssueDate(d.identityIssueDate || '');
        setIdentityIssuePlace(d.identityIssuePlace || '');

        setCity(d.city || '');
        setDistrict(d.district || '');
        setWard(d.ward || '');
        setAddress(d.address || '');

        setBankName(d.bankName || VIETNAM_BANKS[0]);
        setBankAccountNumber(d.bankAccountNumber || '');
        setBankAccountName(d.bankAccountName ? String(d.bankAccountName) : '');

        // Load delivery addresses from localStorage or initialize with default
        const savedAddresses = localStorage.getItem(`addresses_${d.id}`);
        if (savedAddresses) {
          try {
            setDeliveryAddresses(JSON.parse(savedAddresses));
          } catch {
            initDefaultAddress(d);
          }
        } else {
          initDefaultAddress(d);
        }
      }
    } catch {
      setProfileError('Không thể tải thông tin hồ sơ.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const initDefaultAddress = (d: UserProfileData) => {
    if (d.city || d.address) {
      const defaultAddr: DeliveryAddressItem = {
        id: 'default-1',
        recipientName: d.fullName || 'Người nhận',
        phone: d.phone || '',
        city: d.city || 'Hà Nội',
        district: d.district || '',
        ward: d.ward || '',
        streetAddress: d.address || '',
        label: 'NHÀ RIÊNG',
        isDefault: true,
      };
      setDeliveryAddresses([defaultAddr]);
      if (d.id) {
        localStorage.setItem(`addresses_${d.id}`, JSON.stringify([defaultAddr]));
      }
    }
  };

  const saveAddressesToStorage = (list: DeliveryAddressItem[]) => {
    setDeliveryAddresses(list);
    if (profile?.id) {
      localStorage.setItem(`addresses_${profile.id}`, JSON.stringify(list));
    }
  };

  // Real-Time Form Field Validation Rules
  const validateFormFields = (): boolean => {
    const errors: Record<string, string> = {};

    if (!fullName || fullName.trim().length < 2) {
      errors.fullName = 'Họ và tên phải chứa ít nhất 2 ký tự.';
    }

    const phoneRegex = /^0[35789]\d{8}$/;
    if (phone && !phoneRegex.test(phone.trim())) {
      errors.phone = 'Số điện thoại không hợp lệ (Phải gồm 10 chữ số, bắt đầu bằng 03, 05, 07, 08, 09).';
    }

    const identityRegex = /^\d{12}$/;
    if (identityNumber && !identityRegex.test(identityNumber.trim())) {
      errors.identityNumber = 'Số CCCD phải gồm đúng 12 chữ số nguyên.';
    }

    const bankAccountRegex = /^\d{6,20}$/;
    if (bankAccountNumber && !bankAccountRegex.test(bankAccountNumber.trim())) {
      errors.bankAccountNumber = 'Số tài khoản ngân hàng chỉ chứa số (từ 6-20 chữ số).';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRecipientName || !newRecipientPhone || !newCity || !newStreetAddress) {
      alert('Vui lòng điền đầy đủ thông tin địa chỉ.');
      return;
    }

    const phoneRegex = /^0[35789]\d{8}$/;
    if (!phoneRegex.test(newRecipientPhone.trim())) {
      alert('Số điện thoại người nhận không hợp lệ (Phải gồm 10 chữ số).');
      return;
    }

    const newId = `addr-${Date.now()}`;
    let updatedList = [...deliveryAddresses];

    if (newIsDefault || updatedList.length === 0) {
      updatedList = updatedList.map((a) => ({ ...a, isDefault: false }));
    }

    const newAddr: DeliveryAddressItem = {
      id: newId,
      recipientName: newRecipientName,
      phone: newRecipientPhone,
      city: newCity,
      district: newDistrict,
      ward: newWard,
      streetAddress: newStreetAddress,
      label: newLabel,
      isDefault: newIsDefault || updatedList.length === 0,
    };

    updatedList.unshift(newAddr);
    saveAddressesToStorage(updatedList);

    setShowAddressModal(false);
    setNewRecipientName('');
    setNewRecipientPhone('');
    setNewCity('');
    setNewDistrict('');
    setNewWard('');
    setNewStreetAddress('');
    setNewIsDefault(false);
    setProfileSuccess('Đã thêm địa chỉ giao nhận mới!');
  };

  const handleSetDefaultAddress = (id: string) => {
    const updatedList = deliveryAddresses.map((a) => ({
      ...a,
      isDefault: a.id === id,
    }));
    saveAddressesToStorage(updatedList);

    const target = updatedList.find((a) => a.id === id);
    if (target) {
      setCity(target.city);
      setDistrict(target.district);
      setWard(target.ward);
      setAddress(target.streetAddress);
    }
    setProfileSuccess('Đã đổi địa chỉ giao nhận mặc định!');
  };

  const handleDeleteAddress = (id: string) => {
    const target = deliveryAddresses.find((a) => a.id === id);
    if (target?.isDefault && deliveryAddresses.length > 1) {
      alert('Vui lòng chọn địa chỉ khác làm mặc định trước khi xóa.');
      return;
    }
    const updated = deliveryAddresses.filter((a) => a.id !== id);
    saveAddressesToStorage(updated);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSuccess(null);
    setProfileError(null);

    if (!validateFormFields()) {
      setProfileError('Vui lòng kiểm tra lại các trường thông tin bị lỗi phía dưới.');
      return;
    }

    setUpdatingProfile(true);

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

      const res = await fetchApi<UserProfileData>('/users/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        setProfile(res.data);
        updateUser({ fullName, avatarUrl, phone });
        setProfileSuccess('Lưu thông tin thành công!');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setProfileError(err.message);
      } else {
        setProfileError('Cập nhật hồ sơ thất bại.');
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
      const res = await fetchApi<void>('/users/me/password', {
        method: 'PUT',
        body: JSON.stringify({ oldPassword, newPassword }),
      });

      if (res.success) {
        setPasswordSuccess('Đổi mật khẩu thành công!');
        setOldPassword('');
        setNewPassword('');
      }
    } catch (err: unknown) {
      if (err instanceof Error) {
        setPasswordError(err.message);
      } else {
        setPasswordError('Mật khẩu hiện tại không chính xác.');
      }
    } finally {
      setChangingPassword(false);
    }
  };

  const formatPrice = (p: number) => {
    if (!p || p === 0) return 'Thỏa thuận';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  // Spending Analytics Calculations
  const completedOrders = orders.filter((o) => o.status === 'COMPLETED');
  const totalSpending = completedOrders.reduce((sum, o) => sum + o.totalPrice, 0);

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter === 'ALL') return true;
    return o.status === orderStatusFilter;
  });

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-slate-600 font-bold text-xs">
          <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
          <span>Đang tải hồ sơ cá nhân...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white py-8 px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* COMPACT PURE WHITE PROFILE HEADER CARD */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-cyan-600 text-white font-black text-2xl flex items-center justify-center overflow-hidden border border-slate-200 shrink-0 shadow-md">
              {avatarUrl ? (
                <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
              ) : (
                <span>{fullName ? fullName.charAt(0).toUpperCase() : 'U'}</span>
              )}
            </div>

            <div className="space-y-1 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-xl font-black text-slate-900">{profile?.fullName}</h1>
                {profile?.isVerified ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-black flex items-center gap-1">
                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-600" /> Đã Xác Thực
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                    Chưa Xác Thực
                  </span>
                )}

                {profile?.role === 'ADMIN' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-800 text-[10px] font-black">
                    ADMIN
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500 font-medium flex items-center justify-center sm:justify-start gap-3">
                <span className="flex items-center gap-1">
                  <Mail className="w-3.5 h-3.5 text-cyan-600" /> {profile?.email}
                </span>
                {profile?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {profile.phone}
                  </span>
                )}
              </p>
            </div>
          </div>

          {/* Quick Shortcuts */}
          <div className="flex items-center gap-2">
            {profile?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-xs font-extrabold rounded-xl transition flex items-center gap-1"
              >
                <ShieldAlert className="w-4 h-4 text-purple-600" /> Trang Admin
              </Link>
            )}

            <Link
              href="/seller/dashboard"
              className="px-3.5 py-2 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 text-cyan-800 text-xs font-extrabold rounded-xl transition flex items-center gap-1"
            >
              <Store className="w-4 h-4 text-cyan-600" /> Seller Hub
            </Link>

            <button
              onClick={logout}
              className="px-3.5 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-bold rounded-xl transition border border-slate-200"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* NOTIFICATIONS */}
        {profileSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-bold shadow-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{profileSuccess}</span>
          </div>
        )}

        {profileError && (
          <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-bold shadow-sm">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{profileError}</span>
          </div>
        )}

        {/* MAIN PROFILE LAYOUT WITH VERTICAL SIDEBAR TABS */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT VERTICAL SIDEBAR MENU (3 cols) */}
          <div className="lg:col-span-3 space-y-1 bg-white p-2 rounded-3xl border border-slate-200 shadow-sm">
            {[
              { id: 'info', label: '👤 Hồ Sơ & CCCD', icon: UserIcon },
              { id: 'address', label: `📍 Địa Chỉ Giao Nhận (${deliveryAddresses.length})`, icon: MapPin },
              { id: 'orders', label: `🛍️ Đơn Hàng Đã Mua (${orders.length})`, icon: ShoppingBag },
              { id: 'analytics', label: '📊 Thống Kê Chi Tiêu', icon: BarChart3 },
              { id: 'bank', label: '💳 Ngân Hàng Thanh Toán', icon: CreditCard },
              { id: 'security', label: '🔒 Mật Khẩu & Bảo Mật', icon: Lock },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full px-4 py-3 rounded-2xl font-bold text-xs transition flex items-center justify-between ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white shadow-md'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>{tab.label}</span>
                <ChevronRight className={`w-4 h-4 ${activeTab === tab.id ? 'text-amber-400' : 'text-slate-300'}`} />
              </button>
            ))}
          </div>

          {/* RIGHT MAIN CONTENT AREA (9 cols) */}
          <div className="lg:col-span-9 space-y-6">
            {/* TAB 1: PERSONAL INFO & CCCD WITH REAL-TIME FIELD VALIDATIONS */}
            {activeTab === 'info' && (
              <div className="space-y-6">
                <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                    <UserIcon className="w-4 h-4 text-cyan-600" />
                    <span>Thông Tin Cá Nhân & Định Danh Hồ Sơ</span>
                  </h2>

                  <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Ảnh đại diện (Avatar)</label>
                      <ImageUpload
                        images={avatarUrl ? [{ url: avatarUrl, publicId: 'avatar' }] : []}
                        onChange={(imgs) => setAvatarUrl(imgs[0]?.url || '')}
                        maxFiles={1}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Họ và tên *</label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          className={`w-full p-3 bg-slate-50 border rounded-xl font-bold text-xs text-slate-900 focus:outline-none ${
                            fieldErrors.fullName ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300 focus:border-cyan-600'
                          }`}
                        />
                        {fieldErrors.fullName && (
                          <p className="text-[10px] text-rose-600 font-bold">{fieldErrors.fullName}</p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Số điện thoại *</label>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="0912345678"
                          className={`w-full p-3 bg-slate-50 border rounded-xl font-bold text-xs text-slate-900 focus:outline-none ${
                            fieldErrors.phone ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300 focus:border-cyan-600'
                          }`}
                        />
                        {fieldErrors.phone && (
                          <p className="text-[10px] text-rose-600 font-bold">{fieldErrors.phone}</p>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Giới tính</label>
                        <select
                          value={gender}
                          onChange={(e) => setGender(e.target.value)}
                          className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                        >
                          <option value="MALE">Nam</option>
                          <option value="FEMALE">Nữ</option>
                          <option value="OTHER">Khác</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="font-bold text-slate-700">Ngày sinh</label>
                        <input
                          type="date"
                          value={dateOfBirth}
                          onChange={(e) => setDateOfBirth(e.target.value)}
                          className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                        />
                      </div>
                    </div>

                    {/* COMPACT CCCD FORM BOX */}
                    <div className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-3 pt-3">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                          <UserCheck className="w-4 h-4 text-cyan-600" />
                          <span>Định Danh Căn Cước Công Dân (CCCD 12 số)</span>
                        </h3>
                        {identityNumber && (
                          <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-extrabold text-[10px] rounded-md">
                            Đã xác minh
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1 sm:col-span-1">
                          <label className="font-bold text-slate-700">Số CCCD 12 số *</label>
                          <input
                            type="text"
                            maxLength={12}
                            placeholder="001204012345"
                            value={identityNumber}
                            onChange={(e) => setIdentityNumber(e.target.value)}
                            className={`w-full p-2.5 bg-white border rounded-xl font-mono font-bold text-xs text-slate-900 focus:outline-none ${
                              fieldErrors.identityNumber ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300'
                            }`}
                          />
                          {fieldErrors.identityNumber && (
                            <p className="text-[10px] text-rose-600 font-bold">{fieldErrors.identityNumber}</p>
                          )}
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Ngày cấp</label>
                          <input
                            type="date"
                            value={identityIssueDate}
                            onChange={(e) => setIdentityIssueDate(e.target.value)}
                            className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="font-bold text-slate-700">Nơi cấp</label>
                          <input
                            type="text"
                            placeholder="Cục CSQLHC"
                            value={identityIssuePlace}
                            onChange={(e) => setIdentityIssuePlace(e.target.value)}
                            className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Tiểu sử / Giới thiệu bản thân & Shop</label>
                      <textarea
                        rows={2}
                        placeholder="Kinh nghiệm bán linh kiện PC chính hãng..."
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-medium text-xs text-slate-900 focus:outline-none"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={updatingProfile}
                      className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-cyan-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>LƯU HỒ SƠ TÀI KHOẢN</span>
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* TAB 2: DELIVERY ADDRESSES MANAGER */}
            {activeTab === 'address' && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-cyan-600" />
                      <span>Sổ Địa Chỉ Giao Nhận & Đặt Mặc Định</span>
                    </h2>
                    <p className="text-xs text-slate-500 font-medium pt-0.5">
                      Quản lý các địa chỉ nhận hàng để nhanh chóng chọn khi mua linh kiện
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowAddressModal(true)}
                    className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold rounded-2xl shadow-md transition flex items-center gap-1.5 shrink-0"
                  >
                    <Plus className="w-4 h-4" /> Thêm Địa Chỉ Mới
                  </button>
                </div>

                <div className="space-y-4">
                  {deliveryAddresses.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-500">
                      Chưa có địa chỉ giao nhận nào. Hãy nhấn "+ Thêm Địa Chỉ Mới" phía trên!
                    </div>
                  ) : (
                    deliveryAddresses.map((item) => (
                      <div
                        key={item.id}
                        className={`p-5 rounded-2xl border transition space-y-3 ${
                          item.isDefault
                            ? 'bg-cyan-50/40 border-cyan-300 shadow-sm'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-slate-900 text-xs">{item.recipientName}</span>
                            <span className="text-slate-400 text-xs">•</span>
                            <span className="font-mono text-xs font-bold text-slate-700">{item.phone}</span>

                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-black uppercase flex items-center gap-1 ${
                                item.label === 'NHÀ RIÊNG'
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-purple-100 text-purple-800'
                              }`}
                            >
                              {item.label === 'NHÀ RIÊNG' ? <Home className="w-3 h-3" /> : <Briefcase className="w-3 h-3" />}
                              <span>{item.label}</span>
                            </span>

                            {item.isDefault && (
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase flex items-center gap-1">
                                <Check className="w-3 h-3" /> Mặc định mua hàng
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-xs">
                            {!item.isDefault && (
                              <button
                                type="button"
                                onClick={() => handleSetDefaultAddress(item.id)}
                                className="px-3 py-1 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-bold rounded-xl transition"
                              >
                                Đặt làm mặc định
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => handleDeleteAddress(item.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 transition"
                              title="Xóa địa chỉ"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div className="text-xs text-slate-700 font-medium leading-relaxed">
                          {item.streetAddress}, {item.ward}, {item.district}, <span className="font-bold text-slate-900">{item.city}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: NEW! PURCHASED ORDERS HISTORY */}
            {activeTab === 'orders' && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                      <ShoppingBag className="w-4 h-4 text-cyan-600" />
                      <span>Lịch Sử Đơn Hàng Đã Mua</span>
                    </h2>
                    <p className="text-xs text-slate-500 font-medium pt-0.5">
                      Theo dõi trạng thái đơn mua sắm linh kiện của bạn
                    </p>
                  </div>

                  {/* Filter Bar */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                    {(['ALL', 'COMPLETED', 'SHIPPING', 'PROCESSING', 'CANCELLED'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setOrderStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition ${
                          orderStatusFilter === st
                            ? 'bg-slate-900 text-white shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'ALL'
                          ? 'Tất cả'
                          : st === 'COMPLETED'
                          ? 'Hoàn thành'
                          : st === 'SHIPPING'
                          ? 'Đang giao'
                          : st === 'PROCESSING'
                          ? 'Đang xử lý'
                          : 'Đã hủy'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-4">
                  {filteredOrders.length === 0 ? (
                    <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs font-bold text-slate-500">
                      Không tìm thấy đơn hàng nào thuộc trạng thái này.
                    </div>
                  ) : (
                    filteredOrders.map((ord) => (
                      <div key={ord.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-4 shadow-sm hover:border-cyan-300 transition">
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-100 pb-3 text-xs">
                          <div className="flex items-center gap-2 font-bold text-slate-900">
                            <span className="font-mono text-cyan-700 font-black">{ord.orderCode}</span>
                            <span>•</span>
                            <span className="text-slate-500 font-medium">Shop: {ord.shopName}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-medium">Ngày đặt: {ord.orderDate}</span>
                            {ord.status === 'COMPLETED' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[10px] flex items-center gap-1">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Đã hoàn thành
                              </span>
                            )}
                            {ord.status === 'SHIPPING' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-black text-[10px] flex items-center gap-1">
                                <Truck className="w-3 h-3 text-blue-600" /> Đang vận chuyển
                              </span>
                            )}
                            {ord.status === 'PROCESSING' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-black text-[10px] flex items-center gap-1">
                                <Clock className="w-3 h-3 text-amber-600" /> Đang xử lý
                              </span>
                            )}
                            {ord.status === 'CANCELLED' && (
                              <span className="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 font-black text-[10px] flex items-center gap-1">
                                <XCircle className="w-3 h-3 text-rose-600" /> Đã hủy
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl bg-slate-100 border border-slate-200 overflow-hidden shrink-0">
                              <img src={ord.primaryImage} alt={ord.listingTitle} className="w-full h-full object-cover" />
                            </div>
                            <div className="space-y-1">
                              <h3 className="font-extrabold text-xs text-slate-900 line-clamp-1">{ord.listingTitle}</h3>
                              <div className="text-[11px] text-slate-500 font-medium">
                                {ord.categoryName} • Số lượng: {ord.quantity}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <div className="text-[10px] text-slate-400 uppercase font-bold">Tổng thanh toán</div>
                            <div className="text-sm font-black text-cyan-700">{formatPrice(ord.totalPrice)}</div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: NEW! PERSONAL SPENDING ANALYTICS DASHBOARD */}
            {activeTab === 'analytics' && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                <div className="border-b border-slate-100 pb-3">
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-cyan-600" />
                    <span>Tổng Quan Chi Tiêu Mua Sắm Linh Kiện</span>
                  </h2>
                  <p className="text-xs text-slate-500 font-medium pt-0.5">
                    Thống kê tự động danh mục đầu tư & ngân sách sắm linh kiện PC
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-3xl bg-gradient-to-br from-cyan-950 to-slate-900 text-white space-y-1 shadow-md">
                    <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
                      <span>Tổng ngân sách chi</span>
                      <TrendingUp className="w-4 h-4 text-cyan-400" />
                    </div>
                    <p className="text-xl font-black text-cyan-300">{formatPrice(totalSpending)}</p>
                  </div>

                  <div className="p-5 rounded-3xl bg-slate-900 text-white space-y-1 shadow-md">
                    <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
                      <span>Đơn thành công</span>
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <p className="text-xl font-black text-emerald-400">{completedOrders.length} đơn</p>
                  </div>

                  <div className="p-5 rounded-3xl bg-slate-900 text-white space-y-1 shadow-md">
                    <div className="flex justify-between items-center text-slate-400 text-xs font-bold uppercase">
                      <span>Tỷ lệ hoàn tất</span>
                      <BadgeCheck className="w-4 h-4 text-amber-400" />
                    </div>
                    <p className="text-xl font-black text-amber-400">100% Giao dịch thành công</p>
                  </div>
                </div>

                {/* Spending Progress Category Bars */}
                <div className="space-y-4 pt-2 text-xs font-bold">
                  <h3 className="text-slate-800 uppercase tracking-wider text-[11px] font-black">
                    Phân bổ chi tiêu theo nhóm sản phẩm:
                  </h3>

                  <div className="space-y-3">
                    <div className="space-y-1">
                      <div className="flex justify-between text-slate-700">
                        <span>Card màn hình (VGA)</span>
                        <span className="font-extrabold text-cyan-700">8.490.000 đ (55%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-cyan-600 rounded-full w-[55%]" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-slate-700">
                        <span>Vi xử lý (CPU)</span>
                        <span className="font-extrabold text-blue-700">3.850.000 đ (25%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-blue-600 rounded-full w-[25%]" />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-slate-700">
                        <span>Bộ nhớ RAM</span>
                        <span className="font-extrabold text-purple-700">2.990.000 đ (20%)</span>
                      </div>
                      <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-600 rounded-full w-[20%]" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 5: BANK PAYOUT DETAILS */}
            {activeTab === 'bank' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-6">
                  <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                    <CreditCard className="w-4 h-4 text-cyan-600" />
                    <span>Tài Khoản Ngân Hàng Thanh Toán</span>
                  </h2>

                  <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Ngân hàng *</label>
                      <select
                        value={bankName}
                        onChange={(e) => setBankName(e.target.value)}
                        className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                      >
                        {VIETNAM_BANKS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Số tài khoản ngân hàng *</label>
                      <input
                        type="text"
                        required
                        placeholder="10123456789"
                        value={bankAccountNumber}
                        onChange={(e) => setBankAccountNumber(e.target.value)}
                        className={`w-full p-3 bg-slate-50 border rounded-xl font-mono font-extrabold text-xs text-slate-900 focus:outline-none ${
                          fieldErrors.bankAccountNumber ? 'border-rose-500 bg-rose-50/30' : 'border-slate-300 focus:border-cyan-600'
                        }`}
                      />
                      {fieldErrors.bankAccountNumber && (
                        <p className="text-[10px] text-rose-600 font-bold">{fieldErrors.bankAccountNumber}</p>
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Tên chủ tài khoản (Viết hoa không dấu) *</label>
                      <input
                        type="text"
                        required
                        placeholder="NGUYEN VAN A"
                        value={bankAccountName}
                        onChange={(e) => setBankAccountName(e.target.value.toUpperCase())}
                        className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-black uppercase text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={updatingProfile}
                      className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-md shadow-cyan-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                    >
                      {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>LƯU NGÂN HÀNG</span>
                    </button>
                  </form>
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <div className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Xem trước Thẻ Thanh Toán</div>
                  <BankCardMockup bankName={bankName} accountNumber={bankAccountNumber} accountName={String(bankAccountName)} />
                </div>
              </div>
            )}

            {/* TAB 6: SECURITY & PASSWORD */}
            {activeTab === 'security' && (
              <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm max-w-xl space-y-6">
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                  <KeyRound className="w-4 h-4 text-cyan-600" />
                  <span>Đổi Mật Khẩu & Bảo Mật</span>
                </h2>

                {passwordSuccess && (
                  <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{passwordSuccess}</span>
                  </div>
                )}

                {passwordError && (
                  <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 flex items-center gap-2 text-rose-700 text-xs font-bold">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-4 text-xs">
                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Mật khẩu hiện tại *</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        value={oldPassword}
                        onChange={(e) => setOldPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Mật khẩu mới *</label>
                    <div className="relative">
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full pl-9 pr-3 py-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                      />
                      <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white font-black text-xs rounded-2xl shadow-md transition disabled:opacity-50"
                  >
                    {changingPassword ? 'Đang đổi mật khẩu...' : 'CẬP NHẬT MẬT KHẨU MỚI'}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ADD DELIVERY ADDRESS MODAL */}
      {showAddressModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white rounded-3xl p-6 sm:p-8 shadow-2xl space-y-5 border border-slate-200 relative text-slate-900">
            <button onClick={() => setShowAddressModal(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-cyan-700 font-black text-base">
              <MapPin className="w-5 h-5 text-cyan-600" />
              <span>Thêm Địa Chỉ Giao Nhận Mới</span>
            </div>

            <form onSubmit={handleAddAddress} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tên người nhận *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ngọc Hiền Nguyễn"
                    value={newRecipientName}
                    onChange={(e) => setNewRecipientName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Số điện thoại *</label>
                  <input
                    type="tel"
                    required
                    placeholder="0987654321"
                    value={newRecipientPhone}
                    onChange={(e) => setNewRecipientPhone(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tỉnh/Thành *</label>
                  <input
                    type="text"
                    required
                    placeholder="Hà Nội"
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Quận/Huyện</label>
                  <input
                    type="text"
                    placeholder="Cầu Giấy"
                    value={newDistrict}
                    onChange={(e) => setNewDistrict(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Phường/Xã</label>
                  <input
                    type="text"
                    placeholder="Dịch Vọng"
                    value={newWard}
                    onChange={(e) => setNewWard(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Địa chỉ chi tiết (Số nhà, đường) *</label>
                <input
                  type="text"
                  required
                  placeholder="Số 45 Đường Trần Thái Tông"
                  value={newStreetAddress}
                  onChange={(e) => setNewStreetAddress(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs"
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setNewLabel('NHÀ RIÊNG')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                      newLabel === 'NHÀ RIÊNG' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Nhà Riêng
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewLabel('VĂN PHÒNG')}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition ${
                      newLabel === 'VĂN PHÒNG' ? 'bg-purple-600 text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    Văn Phòng
                  </button>
                </div>

                <label className="flex items-center gap-1.5 cursor-pointer font-bold text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={newIsDefault}
                    onChange={(e) => setNewIsDefault(e.target.checked)}
                    className="w-4 h-4 rounded text-cyan-600"
                  />
                  <span>Đặt làm mặc định</span>
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button type="button" onClick={() => setShowAddressModal(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl">
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold rounded-xl shadow-md"
                >
                  Lưu Địa Chỉ Mới
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
