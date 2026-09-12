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
  Package,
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
  Eye,
  Store,
  BadgeCheck,
  Edit,
  Plus,
  LogOut,
  Camera,
  TrendingUp,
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

interface UserListingItem {
  id: string;
  title: string;
  price: number;
  status: string;
  images: string[];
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
    <div className="w-full max-w-sm h-48 rounded-3xl bg-gradient-to-br from-slate-900 via-cyan-950 to-slate-950 p-6 text-white shadow-2xl relative overflow-hidden border border-cyan-500/30 flex flex-col justify-between transform transition hover:scale-[1.02] shrink-0">
      {/* Background Subtle Tech Rings */}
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

// Visual Digital Identity CCCD Summary Box
function IdentityCardMockup({
  number,
  date,
  place,
}: {
  number: string;
  date: string;
  place: string;
}) {
  return (
    <div className="p-5 rounded-3xl bg-gradient-to-r from-slate-900 via-cyan-950 to-slate-900 border border-cyan-500/30 text-white shadow-xl space-y-3 relative overflow-hidden">
      <div className="flex justify-between items-center border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-cyan-400" />
          <span className="text-xs font-black uppercase text-amber-400 tracking-wider">CĂN CƯỚC CÔNG DÂN (CCCD)</span>
        </div>
        {number ? (
          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-black uppercase border border-emerald-500/40">
            ĐÃ XÁC THỰC 12 SỐ
          </span>
        ) : (
          <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-black uppercase border border-amber-500/40">
            CHƯA CẬP NHẬT
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">Số định danh 12 số</div>
          <div className="font-mono font-extrabold text-cyan-300 text-sm">{number || 'Chưa có thông tin'}</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">Ngày cấp</div>
          <div className="font-bold text-slate-200">{date || 'N/A'}</div>
        </div>
        <div>
          <div className="text-[10px] text-slate-400 font-bold uppercase">Nơi cấp</div>
          <div className="font-bold text-slate-200 truncate">{place || 'Cục CSQLHC về trật tự xã hội'}</div>
        </div>
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated, updateUser, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'info' | 'address' | 'bank' | 'listings' | 'security'>('info');
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [myListings, setMyListings] = useState<UserListingItem[]>([]);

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

  // Address State
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [ward, setWard] = useState('');
  const [address, setAddress] = useState('');

  // Bank Account State
  const [bankName, setBankName] = useState(VIETNAM_BANKS[0]);
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountName, setBankAccountName] = useState('');

  // Password Change State
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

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
    loadMyListings();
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
      }
    } catch {
      setProfileError('Không thể tải thông tin hồ sơ.');
    } finally {
      setLoadingProfile(false);
    }
  };

  const loadMyListings = async () => {
    if (!authUser?.id) return;
    try {
      const res = await fetchApi<{ content: UserListingItem[] }>(`/listings?sellerId=${authUser.id}&size=20`);
      if (res.success && res.data?.content) {
        setMyListings(res.data.content);
      }
    } catch {
      // Ignore listing load failure
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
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

      const res = await fetchApi<UserProfileData>('/users/me', {
        method: 'PUT',
        body: JSON.stringify(payload),
      });

      if (res.success && res.data) {
        setProfile(res.data);
        updateUser({ fullName, avatarUrl, phone });
        setProfileSuccess('Cập nhật trọn bộ hồ sơ người dùng thành công!');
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

  const handleDeleteListing = async (listingId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tin đăng này?')) return;
    try {
      const res = await fetchApi<void>(`/listings/${listingId}`, { method: 'DELETE' });
      if (res.success) {
        setMyListings((prev) => prev.filter((item) => item.id !== listingId));
      }
    } catch {
      alert('Xóa tin đăng thất bại.');
    }
  };

  const formatPrice = (p: number) => {
    if (!p || p === 0) return 'Thỏa thuận';
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3 text-slate-600 font-bold text-xs">
          <Loader2 className="w-8 h-8 text-cyan-600 animate-spin" />
          <span>Đang tải thông tin hồ sơ...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50/50 py-8 px-4 sm:px-6 lg:px-8 text-slate-900">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* TECH HERO COVER BANNER */}
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-xl overflow-hidden relative">
          {/* Cover Image Background */}
          <div className="h-40 sm:h-52 bg-gradient-to-r from-slate-950 via-cyan-950 to-slate-900 relative p-6 flex justify-between items-start">
            <div className="absolute inset-0 bg-[radial-gradient(#06b6d4_1px,transparent_1px)] [background-size:16px_16px] opacity-20 pointer-events-none" />

            <span className="px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-amber-300 font-black text-[11px] uppercase tracking-wider border border-white/10 z-10">
              TRUNG TÂM QUẢN LÝ TÀI KHOẢN TECH
            </span>

            <div className="flex gap-2 z-10">
              {profile?.role === 'ADMIN' && (
                <Link
                  href="/admin"
                  className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 hover:opacity-90 transition"
                >
                  <ShieldAlert className="w-4 h-4" /> Trang Admin
                </Link>
              )}
              <Link
                href="/seller/dashboard"
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-black rounded-xl shadow-lg flex items-center gap-1.5 transition"
              >
                <Store className="w-4 h-4" /> Seller Hub
              </Link>
            </div>
          </div>

          {/* User Profile Bar */}
          <div className="px-6 sm:px-8 pb-6 pt-0 flex flex-col sm:flex-row items-center sm:items-end justify-between gap-6 -mt-16 sm:-mt-20 relative z-20">
            <div className="flex flex-col sm:flex-row items-center sm:items-end gap-5 text-center sm:text-left">
              {/* Large Avatar */}
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-white p-1.5 shadow-2xl shrink-0">
                <div className="w-full h-full rounded-2xl bg-gradient-to-tr from-cyan-600 to-blue-600 text-white font-black text-3xl flex items-center justify-center overflow-hidden border border-slate-200">
                  {avatarUrl ? (
                    <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                  ) : (
                    <span>{fullName ? fullName.charAt(0).toUpperCase() : 'U'}</span>
                  )}
                </div>
              </div>

              {/* User Bio Details */}
              <div className="space-y-1.5 pb-1">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <h1 className="text-2xl font-black text-slate-900">{profile?.fullName}</h1>
                  {profile?.isVerified ? (
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-extrabold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Đã Xác Thực
                    </span>
                  ) : (
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-xs font-extrabold">
                      Chưa Xác Thực
                    </span>
                  )}

                  {profile?.role === 'ADMIN' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800 text-xs font-black">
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

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pb-1">
              <Link
                href={`/shops/${profile?.id}`}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs rounded-2xl transition flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-amber-600" /> Xem Shop Public
              </Link>

              <button
                onClick={logout}
                className="px-4 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-xs rounded-2xl border border-rose-200 transition flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> Đăng xuất
              </button>
            </div>
          </div>
        </div>

        {/* ACCOUNT QUICK STATS SUMMARY BAR */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-[10px] font-black uppercase tracking-wider">Tin đăng bán</span>
              <Package className="w-4 h-4 text-cyan-600" />
            </div>
            <p className="text-2xl font-black text-slate-900">{myListings.length}</p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-[10px] font-black uppercase tracking-wider text-emerald-700">Đã xác minh CCCD</span>
              <BadgeCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-sm font-black text-emerald-600 truncate">
              {identityNumber ? 'Đã cập nhật 12 số' : 'Chưa xác minh'}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-[10px] font-black uppercase tracking-wider text-blue-700">Tài khoản Ngân hàng</span>
              <CreditCard className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-sm font-black text-blue-600 truncate">
              {bankAccountNumber ? bankName.split(' ')[0] : 'Chưa liên kết'}
            </p>
          </div>

          <div className="p-5 rounded-3xl bg-white border border-slate-200/80 shadow-sm space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-[10px] font-black uppercase tracking-wider">Khu vực shop</span>
              <MapPin className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-sm font-black text-slate-900 truncate">{city || 'Hà Nội'}</p>
          </div>
        </div>

        {/* SLEEK SEGMENTED PILL TAB NAVIGATION */}
        <div className="p-1.5 bg-slate-200/60 rounded-2xl flex gap-1.5 overflow-x-auto">
          {[
            { id: 'info', label: '👤 Hồ Sơ & Định Danh CCCD', icon: UserIcon },
            { id: 'address', label: '📍 Địa Chỉ Giao Nhận', icon: MapPin },
            { id: 'bank', label: '💳 Ngân Hàng Thanh Toán', icon: CreditCard },
            { id: 'listings', label: `📦 Bài Đăng (${myListings.length})`, icon: Package },
            { id: 'security', label: '🔒 Mật Khẩu & Bảo Mật', icon: Lock },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`px-4 py-2.5 rounded-xl font-black text-xs transition whitespace-nowrap flex items-center gap-2 ${
                activeTab === tab.id
                  ? 'bg-slate-900 text-white shadow-md'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
              }`}
            >
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* NOTIFICATION MESSAGES */}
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

        {/* TAB 1: PERSONAL & CCCD IDENTITY */}
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-8 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xl space-y-6">
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-4 h-4 text-cyan-600" />
                <span>Thông tin Cá Nhân & Định Danh Hồ Sơ</span>
              </h2>

              <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tải ảnh đại diện mới (Avatar)</label>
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
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Số điện thoại *</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0912345678"
                      className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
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

                {/* CCCD Form Box */}
                <div className="p-5 bg-cyan-50/50 rounded-2xl border border-cyan-200 space-y-3 pt-3">
                  <h3 className="text-xs font-extrabold text-cyan-900 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cyan-600" />
                    <span>Xác minh Căn cước công dân (CCCD 12 số)</span>
                  </h3>

                  <div className="space-y-1">
                    <label className="font-bold text-slate-700">Số CCCD (12 chữ số) *</label>
                    <input
                      type="text"
                      maxLength={12}
                      placeholder="001204012345"
                      value={identityNumber}
                      onChange={(e) => setIdentityNumber(e.target.value)}
                      className="w-full p-3 bg-white border border-slate-300 rounded-xl font-mono font-extrabold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Ngày cấp CCCD</label>
                      <input
                        type="date"
                        value={identityIssueDate}
                        onChange={(e) => setIdentityIssueDate(e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="font-bold text-slate-700">Nơi cấp CCCD</label>
                      <input
                        type="text"
                        placeholder="Cục CSQLHC về trật tự xã hội"
                        value={identityIssuePlace}
                        onChange={(e) => setIdentityIssuePlace(e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tiểu sử / Mô tả bản thân & Cửa hàng</label>
                  <textarea
                    rows={3}
                    placeholder="Giới thiệu kinh nghiệm bán linh kiện PC chính hãng..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-2xl font-medium text-xs text-slate-900 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={updatingProfile}
                  className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>LƯU HỒ SƠ CÁ NHÂN</span>
                </button>
              </form>
            </div>

            {/* Right Side CCCD Summary Card */}
            <div className="lg:col-span-4 space-y-5">
              <IdentityCardMockup number={identityNumber} date={identityIssueDate} place={identityIssuePlace} />

              <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-md space-y-3 text-xs">
                <h3 className="font-black text-slate-900 uppercase text-[11px] tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" /> Về Chính Sách Bảo Mật Định Danh
                </h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  Thông tin CCCD chỉ được dùng để xác minh tính chính chủ của chủ gian hàng bán linh kiện, đảm bảo tuân thủ quy định giao dịch thương mại điện tử.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ADDRESS DETAILS */}
        {activeTab === 'address' && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xl max-w-3xl space-y-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <MapPin className="w-4 h-4 text-cyan-600" />
              <span>Địa chỉ Giao Nhận & Địa Điểm Cửa Hàng</span>
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Tỉnh / Thành phố *</label>
                  <input
                    type="text"
                    required
                    placeholder="Hà Nội"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Quận / Huyện *</label>
                  <input
                    type="text"
                    required
                    placeholder="Quận Cầu Giấy"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Phường / Xã *</label>
                  <input
                    type="text"
                    required
                    placeholder="Phường Dịch Vọng"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Địa chỉ chi tiết (Số nhà, Tên đường) *</label>
                <input
                  type="text"
                  required
                  placeholder="Số 123 Đường Xuân Thủy"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full p-3.5 bg-slate-50 border border-slate-300 rounded-2xl font-bold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                />
              </div>

              <button
                type="submit"
                disabled={updatingProfile}
                className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>LƯU ĐỊA CHỈ GIAO NHẬN</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: BANK PAYOUT DETAILS */}
        {activeTab === 'bank' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xl space-y-6">
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
                <CreditCard className="w-4 h-4 text-cyan-600" />
                <span>Tài khoản Ngân hàng Thanh toán & Rút tiền</span>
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
                    className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl font-mono font-extrabold text-xs text-slate-900 focus:outline-none focus:border-cyan-600"
                  />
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
                  className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-extrabold text-xs rounded-2xl shadow-lg shadow-cyan-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>LƯU TÀI KHOẢN NGÂN HÀNG</span>
                </button>
              </form>
            </div>

            {/* Visual ATM Card Mockup Preview */}
            <div className="lg:col-span-5 space-y-4">
              <div className="text-xs font-extrabold text-slate-500 uppercase tracking-wider">Xem trước Thẻ Thanh Toán</div>
              <BankCardMockup bankName={bankName} accountNumber={bankAccountNumber} accountName={String(bankAccountName)} />
            </div>
          </div>
        )}

        {/* TAB 4: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">Danh sách sản phẩm của tôi</h2>
                <p className="text-xs text-slate-500">Tất cả bài đăng rao bán trên TechMarket</p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/seller/dashboard"
                  className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-2xl shadow-md transition flex items-center gap-1.5"
                >
                  <Store className="w-4 h-4 text-amber-400" />
                  <span>Kênh Quản Lý Cửa Hàng</span>
                </Link>
                <Link
                  href="/listings/create"
                  className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-extrabold rounded-2xl shadow-md transition flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" /> Đăng tin mới
                </Link>
              </div>
            </div>

            {myListings.length === 0 ? (
              <div className="p-12 text-center rounded-3xl bg-white border border-slate-200 space-y-3">
                <Package className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-xs font-bold text-slate-600">Bạn chưa đăng bán sản phẩm nào.</p>
                <Link
                  href="/listings/create"
                  className="inline-block text-xs font-extrabold text-cyan-600 hover:underline"
                >
                  Đăng sản phẩm bán ngay &rarr;
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-3xl bg-white border border-slate-200/80 overflow-hidden shadow-md space-y-3 p-4 flex flex-col justify-between"
                  >
                    <div className="space-y-3">
                      <div className="w-full h-40 bg-slate-100 rounded-2xl overflow-hidden relative border border-slate-200">
                        {item.images && item.images.length > 0 ? (
                          <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                            Không có ảnh
                          </div>
                        )}
                        <span className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-slate-900/80 backdrop-blur-md text-white text-[10px] font-bold uppercase">
                          {item.status}
                        </span>
                      </div>

                      <Link href={`/listings/${item.id}`} className="font-bold text-xs text-slate-900 hover:text-cyan-600 line-clamp-2">
                        {item.title}
                      </Link>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                      <span className="font-black text-cyan-700">{formatPrice(item.price)}</span>
                      <button
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                        title="Xóa"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 5: SECURITY & PASSWORD */}
        {activeTab === 'security' && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200/80 shadow-xl max-w-xl space-y-6">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-100 pb-3">
              <KeyRound className="w-4 h-4 text-cyan-600" />
              <span>Đổi Mật Khẩu & Bảo Mật Tài Khoản</span>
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
  );
}
