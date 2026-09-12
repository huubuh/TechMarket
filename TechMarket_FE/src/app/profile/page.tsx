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

export default function ProfilePage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated, updateUser, logout } = useAuthStore();

  const [activeTab, setActiveTab] = useState<'info' | 'address' | 'bank' | 'listings'>('info');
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

  if (loadingProfile) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-slate-600 text-sm font-semibold">
          <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải thông tin cá nhân...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header Profile Banner Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-xl flex flex-col sm:flex-row items-center sm:items-start justify-between gap-6 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row items-center gap-5 z-10">
            <div className="relative group">
              <div className="w-24 h-24 rounded-full bg-slate-100 border-2 border-cyan-500 overflow-hidden flex items-center justify-center font-bold text-2xl text-cyan-600 shadow-inner">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <span>{fullName ? fullName.charAt(0).toUpperCase() : 'U'}</span>
                )}
              </div>
            </div>

            <div className="space-y-1.5 text-center sm:text-left">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{profile?.fullName}</h1>
                {profile?.isVerified ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> Đã xác thực
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                    Chưa xác thực
                  </span>
                )}

                {profile?.identityNumber && (
                  <span className="px-2.5 py-0.5 rounded-full bg-cyan-50 border border-cyan-200 text-cyan-700 text-xs font-bold flex items-center gap-1">
                    <UserCheck className="w-3.5 h-3.5 text-cyan-600" /> Đã cập nhật CCCD
                  </span>
                )}

                {profile?.role === 'ADMIN' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-50 border border-purple-200 text-purple-700 text-xs font-bold">
                    ADMIN
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-500 flex items-center justify-center sm:justify-start gap-1.5">
                <Mail className="w-3.5 h-3.5 text-cyan-600" /> {profile?.email}
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-500 pt-1">
                {profile?.phone && (
                  <span className="flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-slate-400" /> {profile.phone}
                  </span>
                )}
                {profile?.city && (
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-slate-400" /> {profile.city} {profile.district ? `, ${profile.district}` : ''}
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Ngày tham gia:{' '}
                  {profile?.createdAt ? new Date(profile.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex sm:flex-col items-center gap-2 z-10">
            {profile?.role === 'ADMIN' && (
              <Link
                href="/admin"
                className="px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-600/20 flex items-center gap-1.5 transition"
              >
                <ShieldAlert className="w-4 h-4" />
                <span>Trang Quản trị Admin</span>
              </Link>
            )}
            <button
              onClick={logout}
              className="px-4 py-2 bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-600 text-xs font-semibold rounded-xl border border-slate-200 transition"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('info')}
            className={`pb-3 px-4 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'info' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <UserIcon className="w-4 h-4" />
            <span>1. Cá nhân & Định danh CCCD</span>
          </button>

          <button
            onClick={() => setActiveTab('address')}
            className={`pb-3 px-4 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'address' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-4 h-4" />
            <span>2. Địa chỉ Giao nhận</span>
          </button>

          <button
            onClick={() => setActiveTab('bank')}
            className={`pb-3 px-4 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'bank' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>3. Ngân hàng Thanh toán</span>
          </button>

          <button
            onClick={() => setActiveTab('listings')}
            className={`pb-3 px-4 font-bold text-xs sm:text-sm flex items-center gap-2 border-b-2 transition whitespace-nowrap ${
              activeTab === 'listings' ? 'border-cyan-600 text-cyan-600' : 'border-transparent text-slate-500 hover:text-slate-900'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>4. Tin đăng bán ({myListings.length})</span>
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
        {activeTab === 'info' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-6">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
                <FileText className="w-5 h-5 text-cyan-600" />
                <span>Thông tin Định danh & Nhân khẩu học</span>
              </h2>

              <form onSubmit={handleUpdateProfile} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Ảnh đại diện (Avatar)</label>
                  <ImageUpload
                    images={avatarUrl ? [{ url: avatarUrl, publicId: 'avatar' }] : []}
                    onChange={(imgs) => setAvatarUrl(imgs[0]?.url || '')}
                    maxFiles={1}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Họ và tên *</label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Số điện thoại *</label>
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
                    <label className="text-xs font-semibold text-slate-700">Giới tính</label>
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
                    <label className="text-xs font-semibold text-slate-700">Ngày tháng năm sinh</label>
                    <input
                      type="date"
                      value={dateOfBirth}
                      onChange={(e) => setDateOfBirth(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                    />
                  </div>
                </div>

                {/* CCCD Identity Section */}
                <div className="p-4 bg-cyan-50/50 rounded-2xl border border-cyan-200 space-y-4 pt-4">
                  <h3 className="text-xs font-bold text-cyan-800 flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-cyan-600" />
                    <span>Xác minh Căn cước công dân (CCCD / CMND 12 số)</span>
                  </h3>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-700">Số CCCD / CMND (12 chữ số) *</label>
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
                      <label className="text-xs font-semibold text-slate-700">Ngày cấp CCCD</label>
                      <input
                        type="date"
                        value={identityIssueDate}
                        onChange={(e) => setIdentityIssueDate(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Nơi cấp CCCD</label>
                      <input
                        type="text"
                        placeholder="Cục CSQLHC về trật tự xã hội"
                        value={identityIssuePlace}
                        onChange={(e) => setIdentityIssuePlace(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Tiểu sử / Mô tả bản thân & Cửa hàng</label>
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
                  className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
                >
                  {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  <span>Lưu thông tin hồ sơ</span>
                </button>
              </form>
            </div>

            {/* Right Column: Password Change */}
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-lg space-y-6">
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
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
                  <label className="text-xs font-semibold text-slate-700">Mật khẩu hiện tại</label>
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
                  <label className="text-xs font-semibold text-slate-700">Mật khẩu mới</label>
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
                  className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition disabled:opacity-50"
                >
                  {changingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                </button>
              </form>
            </div>
          </div>
        )}

        {/* TAB 2: ADDRESS DETAILS */}
        {activeTab === 'address' && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-lg max-w-2xl space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <MapPin className="w-5 h-5 text-cyan-600" />
              <span>Địa chỉ Giao nhận & Kinh doanh Cửa hàng</span>
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Tỉnh / Thành phố *</label>
                  <input
                    type="text"
                    required
                    placeholder="TP. Hồ Chí Minh"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Quận / Huyện *</label>
                  <input
                    type="text"
                    required
                    placeholder="Quận 1"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-700">Phường / Xã *</label>
                  <input
                    type="text"
                    required
                    placeholder="Phường Bến Nghé"
                    value={ward}
                    onChange={(e) => setWard(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Địa chỉ chi tiết (Số nhà, Tên đường) *</label>
                <div className="relative">
                  <input
                    type="text"
                    required
                    placeholder="Số 123 Đường Nguyễn Huệ"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                  />
                  <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                </div>
              </div>

              <button
                type="submit"
                disabled={updatingProfile}
                className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Lưu địa chỉ giao nhận</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: BANK PAYOUT DETAILS */}
        {activeTab === 'bank' && (
          <div className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-lg max-w-2xl space-y-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2 border-b border-slate-100 pb-3">
              <CreditCard className="w-5 h-5 text-cyan-600" />
              <span>Tài khoản Ngân hàng Thanh toán & Rút tiền</span>
            </h2>

            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Tên Ngân hàng *</label>
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold text-slate-900 focus:outline-none focus:border-cyan-600 transition"
                >
                  {VIETNAM_BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700">Số tài khoản ngân hàng *</label>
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
                <label className="text-xs font-semibold text-slate-700">Tên chủ tài khoản (Viết hoa không dấu) *</label>
                <input
                  type="text"
                  required
                  placeholder="NGUYEN VAN A"
                  value={bankAccountName}
                  onChange={(e) => setBankAccountName(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-bold uppercase text-slate-900 focus:outline-none focus:border-cyan-600 focus:bg-white transition"
                />
              </div>

              <button
                type="submit"
                disabled={updatingProfile}
                className="px-6 py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm rounded-xl shadow-lg shadow-cyan-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
              >
                {updatingProfile ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                <span>Lưu thông tin ngân hàng</span>
              </button>
            </form>
          </div>
        )}

        {/* TAB 4: MY LISTINGS */}
        {activeTab === 'listings' && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
              <h2 className="text-lg font-bold text-slate-900">Quản lý tin đăng bán linh kiện</h2>
              <div className="flex items-center gap-2">
                <Link
                  href="/seller/dashboard"
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-md transition flex items-center gap-1.5"
                >
                  <span>⚙️ Kênh Quản Lý Cửa Hàng</span>
                </Link>
                <Link
                  href="/listings/create"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-xl shadow-md transition"
                >
                  + Đăng tin mới
                </Link>
              </div>
            </div>

            {myListings.length === 0 ? (
              <div className="p-12 text-center rounded-2xl bg-white border border-slate-200 space-y-3">
                <Package className="w-12 h-12 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-slate-600">Bạn chưa đăng tin bán linh kiện nào.</p>
                <Link
                  href="/listings/create"
                  className="inline-block text-xs font-bold text-cyan-600 hover:underline"
                >
                  Đăng tin bán linh kiện ngay &rarr;
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {myListings.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-md space-y-3 p-4 flex flex-col justify-between"
                  >
                    <div className="space-y-2">
                      <div className="w-full h-36 bg-slate-100 rounded-xl overflow-hidden relative">
                        {item.images && item.images.length > 0 ? (
                          <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-slate-400 text-xs">
                            Không có ảnh
                          </div>
                        )}
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold">
                          {item.status || 'ACTIVE'}
                        </span>
                      </div>

                      <h3 className="font-bold text-sm text-slate-900 line-clamp-1">{item.title}</h3>
                      <p className="text-cyan-600 font-extrabold text-sm">
                        {item.price ? `${item.price.toLocaleString('vi-VN')} đ` : 'Thỏa thuận'}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <Link
                        href={`/listings/${item.id}`}
                        className="p-1.5 text-slate-500 hover:text-cyan-600 rounded-lg transition"
                        title="Xem chi tiết"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>

                      <button
                        onClick={() => handleDeleteListing(item.id)}
                        className="p-1.5 text-rose-500 hover:text-rose-700 rounded-lg transition"
                        title="Xóa tin đăng"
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
      </div>
    </div>
  );
}
