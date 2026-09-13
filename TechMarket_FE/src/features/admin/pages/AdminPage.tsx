import { useState, useEffect } from 'react';
import Link from '@/components/ui/Link';
import { useAuth, useRouter } from '@/app/hooks';
import { normalizeUserRole } from '@/features/auth/types';
import { authApi } from '@/features/auth/authApi';
import {
  Users,
  ShieldCheck,
  ShieldAlert,
  Package,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
  Cpu,
  ArrowLeft,
  Store,
  AlertTriangle,
  Building,
  MessageCircle,
  PlusCircle,
  Hash,
  X,
} from 'lucide-react';
import { adminApi } from '@/features/admin/adminApi';
import { communityApi } from '@/features/community/communityApi';

interface AdminStats {
  totalUsers: number;
  totalSellers: number;
  totalAdmins: number;
  totalListings: number;
  activeListings: number;
  verifiedUsers: number;
}

interface UserAdmin {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
  phone: string;
  role: 'USER' | 'SELLER' | 'ADMIN';
  city: string;
  isVerified: boolean;
  provider: string;
  createdAt: string;
}

interface SellerRequestItem {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userPhone: string;
  shopName: string;
  identityNumber: string;
  businessAddress: string;
  description: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  rejectionReason?: string;
  createdAt: string;
}

interface ReportItem {
  id: string;
  reporterId: string;
  reporterFullName: string;
  reporterEmail: string;
  listingId?: string;
  listingTitle?: string;
  sellerId?: string;
  sellerFullName?: string;
  reason: string;
  description: string;
  status: 'PENDING' | 'RESOLVED' | 'DISMISSED';
  createdAt: string;
}

interface ChannelItem {
  id: string;
  name: string;
  description: string;
  categoryName: string;
}

interface ForumThreadItem {
  id: string;
  channelName: string;
  authorFullName: string;
  prefix: string;
  title: string;
  viewCount: number;
  commentCount: number;
  createdAt: string;
}

type AdminAccessState = 'checking' | 'allowed' | 'denied';

function getErrorMessage(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated } = useAuth();

  const [activeTab, setActiveTab] = useState<'users' | 'sellers' | 'reports' | 'forum'>('users');
  const [stats, setStats] = useState<AdminStats | null>(null);

  // Users Tab
  const [users, setUsers] = useState<UserAdmin[]>([]);
  const [keyword, setKeyword] = useState('');
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Seller Requests Tab
  const [sellerRequests, setSellerRequests] = useState<SellerRequestItem[]>([]);
  const [loadingSellers, setLoadingSellers] = useState(false);

  // Reports Tab
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [loadingReports, setLoadingReports] = useState(false);

  // Forum Tab
  const [channels, setChannels] = useState<ChannelItem[]>([]);
  const [threads, setThreads] = useState<ForumThreadItem[]>([]);
  const [loadingForum, setLoadingForum] = useState(false);

  // Admin Modal Create Channel
  const [showChannelModal, setShowChannelModal] = useState(false);
  const [newBoxName, setNewBoxName] = useState('');
  const [newBoxDesc, setNewBoxDesc] = useState('');
  const [newBoxCategory, setNewBoxCategory] = useState('BUILD PC & TƯ VẤN');
  const [creatingBox, setCreatingBox] = useState(false);

  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [adminAccess, setAdminAccess] = useState<AdminAccessState>('checking');
  const [verifiedRole, setVerifiedRole] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    let cancelled = false;

    const verifyAdminAccess = async () => {
      setAdminAccess('checking');
      setAdminError(null);

      // The profile endpoint is authoritative. This also fixes the common
      // case where an administrator role was changed while an old user
      // object is still cached in localStorage.
      let role = normalizeUserRole(authUser?.role);
      try {
        const response = await authApi.getProfile<{ role?: string }>();
        const serverRole = normalizeUserRole(response.data?.role);
        if (serverRole) role = serverRole;
      } catch {
        // Keep the locally persisted role as a fallback when the profile
        // request is unavailable; admin API calls below still remain secured
        // by the backend.
      }

      if (cancelled) return;

      setVerifiedRole(role ?? null);
      const allowed = role === 'ADMIN';
      setAdminAccess(allowed ? 'allowed' : 'denied');

      if (allowed) {
        await Promise.allSettled([
          loadAdminStats(),
          loadUsers(),
          loadSellerRequests(),
          loadReports(),
          loadForumData(),
        ]);
      }
    };

    void verifyAdminAccess();

    return () => {
      cancelled = true;
    };
  // The loader functions are declared below and are only invoked after this
  // post-render authorization check has completed.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, authUser?.id, authUser?.role, router]);

  const setRequestError = (error: unknown, fallback: string) => {
    setAdminError((current) => current ?? getErrorMessage(error, fallback));
  };

  const loadAdminStats = async () => {
    try {
      const res = await adminApi.getStats<AdminStats>();
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch (error: unknown) {
      setRequestError(error, 'Không thể tải thống kê quản trị.');
    }
  };

  const loadUsers = async (searchKeyword = '') => {
    setLoadingUsers(true);
    try {
      const res = await adminApi.getUsers<{ content: UserAdmin[] }>(searchKeyword);
      if (res.success && res.data?.content) {
        setUsers(res.data.content);
      }
    } catch (error: unknown) {
      setRequestError(error, 'Không thể tải danh sách người dùng.');
    } finally {
      setLoadingUsers(false);
    }
  };

  const loadSellerRequests = async () => {
    setLoadingSellers(true);
    try {
      const res = await adminApi.getSellerRequests<{ content: SellerRequestItem[] }>();
      if (res.success && res.data?.content) {
        setSellerRequests(res.data.content);
      }
    } catch (error: unknown) {
      setRequestError(error, 'Không thể tải danh sách đơn đăng ký Seller.');
    } finally {
      setLoadingSellers(false);
    }
  };

  const loadReports = async () => {
    setLoadingReports(true);
    try {
      const res = await adminApi.getReports<{ content: ReportItem[] }>();
      if (res.success && res.data?.content) {
        setReports(res.data.content);
      }
    } catch (error: unknown) {
      setRequestError(error, 'Không thể tải danh sách báo cáo.');
    } finally {
      setLoadingReports(false);
    }
  };

  const loadForumData = async () => {
    setLoadingForum(true);
    try {
      const resChan = await communityApi.getChannels<ChannelItem[]>();
      if (resChan.success && resChan.data) {
        setChannels(resChan.data);
        if (resChan.data.length > 0) {
          const resPosts = await communityApi.getThreads<{ content: ForumThreadItem[] }>(
            resChan.data[0].id,
            50,
          );
          if (resPosts.success && resPosts.data?.content) {
            setThreads(resPosts.data.content);
          }
        }
      }
    } catch (error: unknown) {
      setRequestError(error, 'Không thể tải dữ liệu cộng đồng.');
    } finally {
      setLoadingForum(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(keyword);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await adminApi.updateUserRole<UserAdmin>(userId, newRole);

      if (res.success) {
        setActionSuccess(`Cập nhật vai trò thành ${newRole} thành công!`);
        loadUsers(keyword);
        loadAdminStats();
      }
    } catch {
      alert('Cập nhật vai trò thất bại.');
    }
  };

  const handleToggleVerify = async (userId: string) => {
    try {
      const res = await adminApi.toggleUserVerification<UserAdmin>(userId);

      if (res.success) {
        setActionSuccess('Thay đổi trạng thái xác thực thành công!');
        loadUsers(keyword);
      }
    } catch {
      alert('Thay đổi trạng thái thất bại.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tài khoản người dùng này?')) return;
    try {
      const res = await adminApi.deleteUser(userId);
      if (res.success) {
        setActionSuccess('Xóa tài khoản thành công!');
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        loadAdminStats();
      }
    } catch {
      alert('Xóa tài khoản thất bại.');
    }
  };

  // Seller Applications Actions
  const handleApproveSeller = async (requestId: string) => {
    try {
      const res = await adminApi.approveSeller<SellerRequestItem>(requestId);

      if (res.success) {
        setActionSuccess('Phê duyệt nâng cấp Seller thành công! Tài khoản đã được chuyển sang vai trò SELLER.');
        loadSellerRequests();
        loadAdminStats();
        loadUsers();
      }
    } catch {
      alert('Phê duyệt thất bại.');
    }
  };

  const handleRejectSeller = async (requestId: string) => {
    const reason = prompt('Nhập lý do từ chối đơn đăng ký Seller:');
    if (reason === null) return;

    try {
      const res = await adminApi.rejectSeller<SellerRequestItem>(requestId, reason);

      if (res.success) {
        setActionSuccess('Đã từ chối đơn đăng ký Seller.');
        loadSellerRequests();
      }
    } catch {
      alert('Từ chối thất bại.');
    }
  };

  // Report Moderation Actions
  const handleResolveReport = async (reportId: string, status: string) => {
    try {
      const res = await adminApi.resolveReport<ReportItem>(reportId, status);

      if (res.success) {
        setActionSuccess('Cập nhật trạng thái báo cáo thành công!');
        loadReports();
      }
    } catch {
      alert('Cập nhật thất bại.');
    }
  };

  const handleDeleteReportedListing = async (listingId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa bài đăng vi phạm này khỏi sàn?')) return;
    try {
      const res = await adminApi.deleteListing(listingId);
      if (res.success) {
        setActionSuccess('Đã xóa tin đăng vi phạm thành công!');
        loadAdminStats();
      }
    } catch {
      alert('Xóa bài đăng thất bại.');
    }
  };

  // Forum Moderation Actions
  const handleDeleteThread = async (postId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa thớt diễn đàn vi phạm này?')) return;

    try {
      const res = await adminApi.deleteCommunityPost(postId);
      if (res.success) {
        setActionSuccess('Xóa thớt diễn đàn vi phạm thành công!');
        setThreads((prev) => prev.filter((t) => t.id !== postId));
      }
    } catch {
      alert('Xóa thớt thất bại.');
    }
  };

  const handleCreateBoxChannel = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingBox(true);

    try {
      const res = await adminApi.createCommunityChannel<ChannelItem>({
        name: newBoxName,
        description: newBoxDesc,
        categoryName: newBoxCategory,
      });

      if (res.success && res.data) {
        setActionSuccess('Tạo Box Diễn Đàn mới thành công!');
        setShowChannelModal(false);
        setNewBoxName('');
        setNewBoxDesc('');
        loadForumData();
      }
    } catch {
      alert('Tạo Box thất bại.');
    } finally {
      setCreatingBox(false);
    }
  };

  if (!isAuthenticated) {
    return null;
  }

  if (adminAccess === 'checking') {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" />
          Đang xác thực quyền quản trị...
        </div>
      </div>
    );
  }

  if (adminAccess !== 'allowed') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md space-y-4 rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Truy cập bị từ chối</h2>
          <p className="text-xs text-slate-500">
            Chỉ tài khoản Admin mới có quyền truy cập trang này.
            {verifiedRole && ` Vai trò hiện tại: ${verifiedRole}.`}
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white"
          >
            <ArrowLeft className="w-4 h-4" /> Quay về Trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-7">
        {/* Header */}
        <div className="flex flex-col items-start justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <div className="rounded-xl bg-cyan-600 p-2 text-white">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-semibold text-slate-900">Quản trị hệ thống</h1>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Quản lý người dùng, người bán, cộng đồng và báo cáo vi phạm.
            </p>
          </div>

          <Link
            href="/"
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="w-4 h-4" /> Trang chủ
          </Link>
        </div>

        {adminError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{adminError}</span>
          </div>
        )}

        {/* Analytics Stat Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Tổng User</span>
              <Users className="w-4 h-4 text-cyan-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900">{stats?.totalUsers || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Cửa hàng Seller</span>
              <Store className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-extrabold text-amber-600">{stats?.totalSellers || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Quản trị viên</span>
              <ShieldAlert className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-2xl font-extrabold text-purple-600">{stats?.totalAdmins || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Đã xác thực</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-600">{stats?.verifiedUsers || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Tổng tin bán</span>
              <Package className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-2xl font-extrabold text-slate-900">{stats?.totalListings || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Tin hoạt động</span>
              <Cpu className="w-4 h-4 text-cyan-600" />
            </div>
            <p className="text-2xl font-extrabold text-cyan-600">{stats?.activeListings || 0}</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'users' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Người dùng ({users.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('sellers')}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'sellers' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Store className="w-4 h-4 text-amber-600" />
            <span>Duyệt người bán ({sellerRequests.filter(r => r.status === 'PENDING').length})</span>
          </button>

          <button
            onClick={() => setActiveTab('forum')}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'forum' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <MessageCircle className="w-4 h-4 text-cyan-600" />
            <span>Cộng đồng ({threads.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('reports')}
            className={`flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition ${
              activeTab === 'reports' ? 'bg-cyan-50 text-cyan-700' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <AlertTriangle className="w-4 h-4 text-rose-600" />
            <span>Báo cáo ({reports.filter(r => r.status === 'PENDING').length})</span>
          </button>
        </div>

        {actionSuccess && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{actionSuccess}</span>
          </div>
        )}

        {/* TAB 1: USER MANAGEMENT */}
        {activeTab === 'users' && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <h2 className="text-base font-semibold text-slate-900">Danh sách người dùng</h2>

              <form onSubmit={handleSearch} className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-64">
                  <input
                    type="text"
                    placeholder="Tìm theo tên, email, sđt..."
                    value={keyword}
                    onChange={(e) => setKeyword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-purple-600 transition"
                  />
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                </div>
                <button type="submit" className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition">
                  Tìm kiếm
                </button>
              </form>
            </div>

            {loadingUsers ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-purple-600 animate-spin" /> Đang tải danh sách người dùng...
              </div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Người dùng</th>
                      <th className="p-3.5">Email</th>
                      <th className="p-3.5">SĐT</th>
                      <th className="p-3.5">Vai trò</th>
                      <th className="p-3.5">Xác thực</th>
                      <th className="p-3.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {users.map((u) => (
                      <tr key={u.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5 flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-purple-600 shrink-0 overflow-hidden">
                            {u.avatarUrl ? <img src={u.avatarUrl} alt={u.fullName} className="w-full h-full object-cover" /> : <span>{u.fullName?.charAt(0).toUpperCase()}</span>}
                          </div>
                          <span className="font-bold text-slate-900">{u.fullName}</span>
                        </td>
                        <td className="p-3.5 text-slate-600">{u.email}</td>
                        <td className="p-3.5 text-slate-600">{u.phone || 'Chưa cập nhật'}</td>
                        <td className="p-3.5">
                          <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${u.role === 'ADMIN' ? 'bg-purple-50 text-purple-700 border-purple-200' : u.role === 'SELLER' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {u.role}
                          </span>
                        </td>
                        <td className="p-3.5">
                          {u.isVerified ? (
                            <span className="text-emerald-600 font-semibold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực</span>
                          ) : (
                            <span className="text-amber-600 font-semibold flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Chưa xác thực</span>
                          )}
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <select value={u.role} onChange={(e) => handleRoleChange(u.id, e.target.value)} className="px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-800 focus:outline-none">
                            <option value="USER">USER</option>
                            <option value="SELLER">SELLER</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                          <button onClick={() => handleToggleVerify(u.id)} className="p-1.5 text-cyan-600 hover:bg-cyan-50 rounded-lg transition" title="Bật/Tắt xác thực">
                            <ShieldCheck className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDeleteUser(u.id)} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition" title="Xóa người dùng">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: SELLER APPLICATIONS QUEUE */}
        {activeTab === 'sellers' && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Store className="w-5 h-5 text-amber-600" />
              <span>Đơn đăng ký người bán</span>
            </h2>

            {loadingSellers ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-amber-600 animate-spin" /> Đang tải danh sách đăng ký Seller...
              </div>
            ) : sellerRequests.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-bold">Hiện tại không có đơn đăng ký Seller nào.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Chủ Shop</th>
                      <th className="p-3.5">Tên Cửa hàng</th>
                      <th className="p-3.5">Số CCCD / MST</th>
                      <th className="p-3.5">Địa chỉ / Mô tả</th>
                      <th className="p-3.5">Trạng thái</th>
                      <th className="p-3.5 text-right">Hành động Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {sellerRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">{req.userFullName}</div>
                          <div className="text-[11px] text-slate-500">{req.userEmail}</div>
                          <div className="text-[11px] text-slate-500">{req.userPhone}</div>
                        </td>

                        <td className="p-3.5 font-bold text-amber-700">{req.shopName}</td>

                        <td className="p-3.5 font-mono text-slate-800">{req.identityNumber}</td>

                        <td className="p-3.5 max-w-xs space-y-1">
                          {req.businessAddress && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-600">
                              <Building className="w-3 h-3 text-slate-400 shrink-0" /> {req.businessAddress}
                            </div>
                          )}
                          <div className="text-slate-500 italic line-clamp-2">{req.description || 'Không có mô tả'}</div>
                        </td>

                        <td className="p-3.5">
                          {req.status === 'PENDING' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-bold">
                              Chờ duyệt ⏳
                            </span>
                          )}
                          {req.status === 'APPROVED' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
                              Đã duyệt ✅
                            </span>
                          )}
                          {req.status === 'REJECTED' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                              Bị từ chối ❌
                            </span>
                          )}
                        </td>

                        <td className="p-3.5 text-right space-x-2">
                          {req.status === 'PENDING' && (
                            <>
                              <button
                                onClick={() => handleApproveSeller(req.id)}
                                className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-[11px] shadow-sm transition"
                              >
                                Phê duyệt Seller
                              </button>
                              <button
                                onClick={() => handleRejectSeller(req.id)}
                                className="px-3 py-1.5 bg-slate-100 hover:bg-rose-50 text-rose-600 font-bold rounded-lg text-[11px] transition border border-slate-200"
                              >
                                Từ chối
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: VOZ FORUM MODERATION */}
        {activeTab === 'forum' && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="space-y-0.5">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <MessageCircle className="w-5 h-5 text-cyan-600" />
                  <span>Quản lý cộng đồng</span>
                </h2>
                <p className="text-xs text-slate-500">Quản lý chuyên mục và nội dung thảo luận.</p>
              </div>

              <button
                onClick={() => setShowChannelModal(true)}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-700"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Tạo chuyên mục</span>
              </button>
            </div>

            {/* Channels Summary */}
            <div className="flex flex-wrap gap-2">
              {channels.map((chan) => (
                <div key={chan.id} className="px-3.5 py-1.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-800 flex items-center gap-2">
                  <Hash className="w-3.5 h-3.5 text-cyan-600" />
                  <span>{chan.name}</span>
                </div>
              ))}
            </div>

            {/* Threads Moderation Table */}
            {loadingForum ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải danh sách thớt diễn đàn...
              </div>
            ) : threads.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-bold">Hiện không có thớt nào.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Tiêu đề Thớt</th>
                      <th className="p-3.5">Thớt thủ</th>
                      <th className="p-3.5">Xem / Trả lời</th>
                      <th className="p-3.5">Ngày lập</th>
                      <th className="p-3.5 text-right">Xử lý Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {threads.map((t) => (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5 max-w-xs space-y-1">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 font-bold text-[10px]">
                              {t.prefix || '[Tư vấn]'}
                            </span>
                            <span className="font-bold text-slate-900 line-clamp-1">{t.title}</span>
                          </div>
                        </td>
                        <td className="p-3.5 font-semibold text-slate-800">{t.authorFullName}</td>
                        <td className="p-3.5 font-mono text-slate-700">
                          {t.viewCount || 0} lượt xem • {t.commentCount || 0} trả lời
                        </td>
                        <td className="p-3.5 text-slate-500">
                          {new Date(t.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="p-3.5 text-right space-x-2">
                          <Link
                            href={`/community/thread/${t.id}`}
                            className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-lg text-[11px] inline-block"
                          >
                            Xem thớt
                          </Link>
                          <button
                            onClick={() => handleDeleteThread(t.id)}
                            className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-[11px] shadow-sm"
                          >
                            Xóa thớt vi phạm
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: REPORTS QUEUE */}
        {activeTab === 'reports' && (
          <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-rose-600" />
              <span>Báo cáo vi phạm</span>
            </h2>

            {loadingReports ? (
              <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
                <Loader2 className="w-5 h-5 text-rose-600 animate-spin" /> Đang tải danh sách tố cáo...
              </div>
            ) : reports.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs font-bold">Hiện chưa có báo cáo vi phạm nào từ người dùng.</div>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-slate-200">
                <table className="w-full text-left text-xs text-slate-700">
                  <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Người báo cáo</th>
                      <th className="p-3.5">Sản phẩm / Seller bị báo cáo</th>
                      <th className="p-3.5">Lý do</th>
                      <th className="p-3.5">Chi tiết mô tả</th>
                      <th className="p-3.5">Trạng thái</th>
                      <th className="p-3.5 text-right">Xử lý Admin</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {reports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-3.5">
                          <div className="font-bold text-slate-900">{rep.reporterFullName}</div>
                          <div className="text-[11px] text-slate-500">{rep.reporterEmail}</div>
                        </td>

                        <td className="p-3.5">
                          {rep.listingTitle && <div className="font-bold text-cyan-700 line-clamp-1">{rep.listingTitle}</div>}
                          {rep.sellerFullName && <div className="text-slate-500">Seller: {rep.sellerFullName}</div>}
                        </td>

                        <td className="p-3.5">
                          <span className="px-2 py-0.5 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[10px] font-bold">
                            {rep.reason}
                          </span>
                        </td>

                        <td className="p-3.5 max-w-xs text-slate-600 italic line-clamp-2">
                          {rep.description || 'Không có mô tả chi tiết'}
                        </td>

                        <td className="p-3.5">
                          {rep.status === 'PENDING' ? (
                            <span className="text-amber-600 font-bold">Chưa xử lý ⏳</span>
                          ) : (
                            <span className="text-emerald-600 font-bold">Đã xử lý ✅</span>
                          )}
                        </td>

                        <td className="p-3.5 text-right space-x-2">
                          {rep.listingId && (
                            <button
                              onClick={() => handleDeleteReportedListing(rep.listingId!)}
                              className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-[11px] shadow-sm transition"
                            >
                              Xóa tin vi phạm
                            </button>
                          )}
                          <button
                            onClick={() => handleResolveReport(rep.id, 'RESOLVED')}
                            className="px-2.5 py-1 bg-slate-900 text-white font-bold rounded-lg text-[11px] shadow-sm"
                          >
                            Đánh dấu Đã xử lý
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* CREATE BOX MODAL */}
      {showChannelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="relative w-full max-w-md space-y-5 rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-xl sm:p-6">
            <button onClick={() => setShowChannelModal(false)} className="absolute top-4 right-4 p-1 text-slate-400 hover:text-slate-600">
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2 text-lg font-semibold text-slate-900">
              <PlusCircle className="h-5 w-5 text-cyan-600" />
              <span>Tạo chuyên mục</span>
            </div>

            <form onSubmit={handleCreateBoxChannel} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-700">Chủ đề phân loại *</label>
                <select value={newBoxCategory} onChange={(e) => setNewBoxCategory(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none">
                  <option value="BUILD PC & TƯ VẤN">BUILD PC & TƯ VẤN</option>
                  <option value="GAMING GEAR">GAMING GEAR & PHÍM CƠ</option>
                  <option value="THỜI NGHỆ MUA BÁN">THỜI NGHỆ MUA BÁN</option>
                  <option value="THẢO LUẬN CHUNG">THẢO LUẬN CHUNG</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Tên Box Diễn Đàn (VD: f68 - Máy Tính)*</label>
                <input type="text" required placeholder="VD: f68 - Máy Tính Để Bàn..." value={newBoxName} onChange={(e) => setNewBoxName(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-900 focus:outline-none" />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-slate-700">Mô tả Box</label>
                <textarea rows={3} placeholder="Mô tả mục đích box..." value={newBoxDesc} onChange={(e) => setNewBoxDesc(e.target.value)} className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl text-xs text-slate-900 focus:outline-none" />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowChannelModal(false)} className="px-4 py-2 bg-slate-100 text-slate-700 font-bold rounded-xl">Hủy bỏ</button>
                <button type="submit" disabled={creatingBox} className="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl shadow-md transition">{creatingBox ? 'Đang tạo...' : 'Tạo Box ngay'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
