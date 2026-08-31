'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Users,
  ShieldCheck,
  ShieldAlert,
  Package,
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  UserCheck,
  UserPlus,
  Loader2,
  AlertCircle,
  Cpu,
  ArrowLeft,
  Filter,
} from 'lucide-react';
import { fetchApi } from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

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

export default function AdminDashboardPage() {
  const router = useRouter();
  const { user: authUser, isAuthenticated } = useAuthStore();

  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<UserAdmin[]>([]);
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
      return;
    }

    if (authUser?.role !== 'ADMIN') {
      setError('Bạn không có quyền truy cập trang Quản trị Admin.');
      setLoading(false);
      return;
    }

    loadAdminStats();
    loadUsers();
  }, [isAuthenticated, authUser, router]);

  const loadAdminStats = async () => {
    try {
      const res = await fetchApi<AdminStats>('/admin/stats');
      if (res.success && res.data) {
        setStats(res.data);
      }
    } catch {
      // Ignore stats error
    }
  };

  const loadUsers = async (searchKeyword = '') => {
    setLoading(true);
    try {
      const url = searchKeyword ? `/admin/users?keyword=${encodeURIComponent(searchKeyword)}` : '/admin/users';
      const res = await fetchApi<{ content: UserAdmin[] }>(url);
      if (res.success && res.data?.content) {
        setUsers(res.data.content);
      }
    } catch {
      setError('Không thể tải danh sách người dùng.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    loadUsers(keyword);
  };

  const handleRoleChange = async (userId: string, newRole: string) => {
    try {
      const res = await fetchApi<UserAdmin>(`/admin/users/${userId}/role`, {
        method: 'PUT',
        body: JSON.stringify({ role: newRole }),
      });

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
      const res = await fetchApi<UserAdmin>(`/admin/users/${userId}/verify`, {
        method: 'PUT',
      });

      if (res.success) {
        setActionSuccess('Thay đổi trạng thái xác thực thành công!');
        loadUsers(keyword);
      }
    } catch {
      alert('Thay đổi trạng thái xác thực thất bại.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Bạn có chắc chắn muốn xóa tài khoản người dùng này?')) return;
    try {
      const res = await fetchApi<void>(`/admin/users/${userId}`, {
        method: 'DELETE',
      });

      if (res.success) {
        setActionSuccess('Xóa tài khoản người dùng thành công!');
        setUsers((prev) => prev.filter((u) => u.id !== userId));
        loadAdminStats();
      }
    } catch {
      alert('Xóa tài khoản thất bại.');
    }
  };

  if (authUser?.role !== 'ADMIN') {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-md p-8 rounded-2xl bg-white border border-slate-200 shadow-xl text-center space-y-4">
          <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">Truy cập bị từ chối</h2>
          <p className="text-xs text-slate-500">Chỉ tài khoản Admin mới có quyền truy cập trang này.</p>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" /> Quay về Trang chủ
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-600 text-white shadow-lg shadow-purple-600/30">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">Bảng Quản trị Admin (Admin Console)</h1>
            </div>
            <p className="text-xs text-slate-500 pt-1">
              Quản lý hệ thống người dùng, phân quyền và duyệt tin đăng linh kiện PC
            </p>
          </div>

          <Link
            href="/"
            className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl transition flex items-center gap-1.5 shadow-sm"
          >
            <ArrowLeft className="w-4 h-4" /> Quay lại Trang chủ
          </Link>
        </div>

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
              <span className="text-xs font-semibold">Đã xác thực</span>
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-extrabold text-emerald-600">{stats?.verifiedUsers || 0}</p>
          </div>

          <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-md space-y-1">
            <div className="flex justify-between items-center text-slate-400">
              <span className="text-xs font-semibold">Người bán</span>
              <UserCheck className="w-4 h-4 text-indigo-600" />
            </div>
            <p className="text-2xl font-extrabold text-indigo-600">{stats?.totalSellers || 0}</p>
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
              <span className="text-xs font-semibold">Tổng tin đăng</span>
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

        {/* User Management Section */}
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-purple-600" />
              <span>Quản lý danh sách Người dùng</span>
            </h2>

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
              <button
                type="submit"
                className="px-3.5 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-xl transition"
              >
                Tìm kiếm
              </button>
            </form>
          </div>

          {actionSuccess && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-emerald-700 text-xs font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {loading ? (
            <div className="p-12 text-center text-slate-500 text-xs font-semibold flex items-center justify-center gap-2">
              <Loader2 className="w-5 h-5 text-purple-600 animate-spin" /> Đang tải danh sách người dùng...
            </div>
          ) : users.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">Không tìm thấy người dùng phù hợp.</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-100 font-bold text-slate-900 uppercase text-[11px] tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Người dùng</th>
                    <th className="p-3.5">Email</th>
                    <th className="p-3.5">SĐT</th>
                    <th className="p-3.5">Vai trò</th>
                    <th className="p-3.5">Xác thực</th>
                    <th className="p-3.5">Ngày tạo</th>
                    <th className="p-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-3.5 flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 flex items-center justify-center font-bold text-purple-600 shrink-0 overflow-hidden">
                          {u.avatarUrl ? (
                            <img src={u.avatarUrl} alt={u.fullName} className="w-full h-full object-cover" />
                          ) : (
                            <span>{u.fullName ? u.fullName.charAt(0).toUpperCase() : 'U'}</span>
                          )}
                        </div>
                        <span className="font-bold text-slate-900">{u.fullName}</span>
                      </td>

                      <td className="p-3.5 text-slate-600">{u.email}</td>
                      <td className="p-3.5 text-slate-600">{u.phone || 'Chưa cập nhật'}</td>

                      <td className="p-3.5">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                            u.role === 'ADMIN'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : u.role === 'SELLER'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-100 text-slate-700 border-slate-200'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>

                      <td className="p-3.5">
                        {u.isVerified ? (
                          <span className="text-emerald-600 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Đã xác thực
                          </span>
                        ) : (
                          <span className="text-amber-600 font-semibold flex items-center gap-1">
                            <XCircle className="w-3.5 h-3.5" /> Chưa xác thực
                          </span>
                        )}
                      </td>

                      <td className="p-3.5 text-slate-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString('vi-VN') : 'N/A'}
                      </td>

                      <td className="p-3.5 text-right space-x-2">
                        {/* Role Selector */}
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className="px-2 py-1 bg-slate-50 border border-slate-300 rounded-lg text-[11px] font-semibold text-slate-800 focus:outline-none"
                        >
                          <option value="USER">USER</option>
                          <option value="SELLER">SELLER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>

                        {/* Toggle Verify */}
                        <button
                          onClick={() => handleToggleVerify(u.id)}
                          className="p-1.5 text-cyan-600 hover:bg-cyan-50 rounded-lg transition"
                          title="Bật/Tắt xác thực"
                        >
                          <ShieldCheck className="w-4 h-4" />
                        </button>

                        {/* Delete User */}
                        <button
                          onClick={() => handleDeleteUser(u.id)}
                          className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg transition"
                          title="Xóa người dùng"
                        >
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
      </div>
    </div>
  );
}
