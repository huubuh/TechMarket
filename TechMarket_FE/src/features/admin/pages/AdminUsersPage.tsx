import {
  Search,
  CheckCircle2,
  XCircle,
  Trash2,
  Loader2,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import { useAuthStore } from "@/features/auth/authStore";
import type { UserAdmin } from "../types";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

const ROLE_OPTIONS = [
  { value: "USER", label: "Người dùng" },
  { value: "SELLER", label: "Người bán" },
  { value: "ADMIN", label: "Admin" },
];

export default function AdminUsersPage() {
  const currentUserId = useAuthStore((state) => state.user?.id);
  const {
    users,
    keyword,
    setKeyword,
    loadingUsers,
    handleSearch,
    handleRoleChange,
    handleToggleVerify,
    handleDeleteUser,
  } = useAdminWorkspace();

  const userColumns: TableColumnsType<UserAdmin> = [
    {
      title: "Người dùng",
      dataIndex: "fullName",
      key: "fullName",
      render: (_value, user) => (
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-8 h-8 overflow-hidden font-bold border rounded-full shrink-0 border-slate-300 bg-slate-100 text-slate-700">
            {user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={user.fullName}
                className="object-cover w-full h-full"
              />
            ) : (
              <span>{user.fullName?.charAt(0).toUpperCase()}</span>
            )}
          </div>
          <span className="font-semibold text-slate-900">{user.fullName}</span>
        </div>
      ),
    },
    { title: "Email", dataIndex: "email", key: "email" },
    {
      title: "SĐT",
      dataIndex: "phone",
      key: "phone",
      render: (phone: string) => phone || "Chưa cập nhật",
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      key: "role",
      render: (_value, user) => {
        const isSelf = currentUserId === user.id;
        return (
          <Select
            size="small"
            className="w-32"
            value={user.role}
            disabled={isSelf}
            aria-label={`Vai trò của ${user.fullName}`}
            onChange={(role: UserAdmin["role"]) => handleRoleChange(user.id, role)}
            options={ROLE_OPTIONS}
          />
        );
      },
    },
    {
      title: "Xác thực",
      dataIndex: "isVerified",
      key: "isVerified",
      render: (isVerified: boolean, user) => (
        <button
          type="button"
          title="Bấm để đổi trạng thái xác thực"
          aria-label={`Đổi trạng thái xác thực của ${user.fullName}`}
          onClick={() => handleToggleVerify(user.id)}
          className={`admin-focus flex cursor-pointer items-center gap-1 rounded-md px-1.5 py-0.5 font-medium transition-colors hover:bg-slate-100 ${isVerified ? "text-status-success" : "text-status-warning"}`}
        >
          {isVerified ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}
          {isVerified ? "Đã xác thực" : "Chưa xác thực"}
        </button>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, user) => {
        const isSelf = currentUserId === user.id;
        return (
          <Button
            type="text"
            disabled={isSelf}
            title={isSelf ? "Không thể tự xóa tài khoản của bạn" : "Xóa người dùng"}
            aria-label={`Xóa người dùng ${user.fullName}`}
            className="icon-delete-btn"
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => handleDeleteUser(user.id)}
          />
        );
      },
    },
  ];

  return (
    <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 className="text-base font-semibold text-slate-900">
          Danh sách người dùng
        </h2>

        <form
          onSubmit={handleSearch}
          className="flex items-center w-full gap-2 sm:w-auto"
        >
          <div className="flex-1 sm:w-64">
            <Input
              placeholder="Tìm theo tên, email, sđt..."
              value={keyword}
              prefix={<Search className="w-4 h-4 text-slate-400" />}
              onChange={(e) => setKeyword(e.target.value)}
            />
          </div>
          <Button type="primary" htmlType="submit">
            Tìm kiếm
          </Button>
        </form>
      </div>

      {loadingUsers ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-center text-slate-500">
          <Loader2 className="w-5 h-5 text-cyan-600 animate-spin" /> Đang tải
          danh sách người dùng...
        </div>
      ) : (
        <Table<UserAdmin>
          rowKey="id"
          size="middle"
          pagination={false}
          scroll={{ x: "max-content" }}
          columns={userColumns}
          dataSource={users}
        />
      )}
    </div>
  );
}
