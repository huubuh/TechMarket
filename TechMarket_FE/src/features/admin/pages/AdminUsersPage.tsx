import {
  Search,
  ShieldCheck,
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
import type { UserAdmin } from "../types";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

export default function AdminUsersPage() {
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
          <div className="flex items-center justify-center w-8 h-8 overflow-hidden font-bold border rounded-full shrink-0 border-slate-300 bg-slate-100 text-cyan-700">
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
      render: (role: UserAdmin["role"]) => (
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${role === "ADMIN" ? "border-cyan-200 bg-cyan-50 text-cyan-700" : role === "SELLER" ? "border-status-warning-border bg-status-warning-soft text-status-warning" : "border-slate-200 bg-slate-100 text-slate-700"}`}
        >
          {role}
        </span>
      ),
    },
    {
      title: "Xác thực",
      dataIndex: "isVerified",
      key: "isVerified",
      render: (isVerified: boolean) =>
        isVerified ? (
          <span className="flex items-center gap-1 font-medium text-status-success">
            <CheckCircle2 className="h-3.5 w-3.5" /> Đã xác thực
          </span>
        ) : (
          <span className="flex items-center gap-1 font-medium text-status-warning">
            <XCircle className="h-3.5 w-3.5" /> Chưa xác thực
          </span>
        ),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, user) => (
        <div className="flex items-center justify-end gap-2">
          <Select
            size="small"
            value={user.role}
            aria-label={`Vai trò của ${user.fullName}`}
            onChange={(role: UserAdmin["role"]) =>
              handleRoleChange(user.id, role)
            }
            options={[
              { value: "USER", label: "USER" },
              { value: "SELLER", label: "SELLER" },
              { value: "ADMIN", label: "ADMIN" },
            ]}
          />
          <Button
            type="text"
            title="Bật/Tắt xác thực"
            aria-label={`Bật hoặc tắt xác thực cho ${user.fullName}`}
            className="!text-cyan-700 hover:!bg-cyan-50"
            icon={<ShieldCheck className="w-4 h-4" />}
            onClick={() => handleToggleVerify(user.id)}
          />
          <Button
            type="text"
            danger
            title="Xóa người dùng"
            aria-label={`Xóa người dùng ${user.fullName}`}
            icon={<Trash2 className="w-4 h-4" />}
            onClick={() => handleDeleteUser(user.id)}
          />
        </div>
      ),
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
