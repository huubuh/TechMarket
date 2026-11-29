import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  Eye,
  Loader2,
  Lock,
  MailCheck,
  MapPin,
  Phone,
  RotateCcw,
  Search,
  Shield,
  ShieldOff,
  Store,
  Unlock,
  Users,
  XCircle,
} from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  message,
  type TableColumnsType,
} from "@/components/ui/antd";
import { Pagination } from "@/components/ui/pagination";
import StatusBadge, { type StatusTone } from "@/components/ui/StatusBadge";
import { useAuthStore } from "@/features/auth/authStore";
import { adminApi } from "../services/adminApi";
import { adminQueryKeys } from "../queryKeys";
import type { UserAdmin, UserLockDuration } from "../types";
import { getErrorMessage } from "../utils/adminError";

interface UsersPageResponse {
  content: UserAdmin[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

const PAGE_SIZE = 15;

const ROLE_META: Record<UserAdmin["role"], { label: string; tone: StatusTone }> = {
  USER: { label: "Người dùng", tone: "neutral" },
  SELLER: { label: "Người bán", tone: "success" },
  ADMIN: { label: "Quản trị viên", tone: "warning" },
};

const LOCK_DURATION_OPTIONS: Array<{
  value: UserLockDuration;
  label: string;
  desc: string;
}> = [
  { value: "7_DAYS", label: "Khóa 7 ngày", desc: "Tự động mở khóa sau 7 ngày" },
  { value: "30_DAYS", label: "Khóa 30 ngày", desc: "Tự động mở khóa sau 30 ngày" },
  {
    value: "PERMANENT",
    label: "Khóa vô thời hạn",
    desc: "Chỉ mở lại khi Admin gỡ khóa thủ công",
  },
];

const QUICK_LOCK_REASONS = [
  "Đăng tin giả mạo / sai sự thật nhiều lần",
  "Có dấu hiệu lừa đảo giao dịch hoặc spam",
  "Vi phạm tiêu chuẩn cộng đồng / ngôn từ xúc phạm",
];

function formatDateTime(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("vi-VN");
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const currentUserId = useAuthStore((state) => state.user?.id);

  const [keywordDraft, setKeywordDraft] = useState("");
  const [keyword, setKeyword] = useState("");
  const [roleFilter, setRoleFilter] = useState("ALL");
  const [lockFilter, setLockFilter] = useState("ALL");
  const [verifiedFilter, setVerifiedFilter] = useState<"ALL" | "VERIFIED" | "UNVERIFIED">("ALL");
  const [page, setPage] = useState(0);

  // Modals state
  const [detailUser, setDetailUser] = useState<UserAdmin | null>(null);
  const [lockTarget, setLockTarget] = useState<UserAdmin | null>(null);
  const [lockDuration, setLockDuration] = useState<UserLockDuration>("7_DAYS");
  const [lockReason, setLockReason] = useState("");
  const [lockError, setLockError] = useState("");

  const filterParams = {
    keyword,
    role: roleFilter,
    lockStatus: lockFilter,
    verified:
      verifiedFilter === "ALL"
        ? undefined
        : verifiedFilter === "VERIFIED",
    page,
    size: PAGE_SIZE,
  };

  const usersQuery = useQuery({
    queryKey: adminQueryKeys.usersFiltered(filterParams),
    queryFn: async () => {
      const response = await adminApi.getUsers<UsersPageResponse>(filterParams);
      if (!response.success || !response.data) {
        throw new Error(response.message || "Không thể tải danh sách người dùng.");
      }
      return response.data;
    },
  });

  const invalidateAll = async (updated?: UserAdmin | null) => {
    if (updated && detailUser?.id === updated.id) {
      setDetailUser(updated);
    }
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.usersRoot }),
      queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
    ]);
  };

  const lockMutation = useMutation({
    mutationFn: async (input: { userId: string; duration: UserLockDuration; reason: string }) => {
      const res = await adminApi.lockUser<UserAdmin>(input.userId, {
        duration: input.duration,
        reason: input.reason,
      });
      if (!res.success || !res.data) {
        throw new Error(res.message || "Không thể khóa tài khoản.");
      }
      return res.data;
    },
    onSuccess: async (updated) => {
      message.success(`Đã khóa tài khoản "${updated.fullName}".`);
      setLockTarget(null);
      setLockReason("");
      setLockError("");
      await invalidateAll(updated);
    },
    onError: (error) => {
      message.error(getErrorMessage(error, "Khóa tài khoản thất bại."));
    },
  });

  const unlockMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await adminApi.unlockUser<UserAdmin>(userId);
      if (!res.success || !res.data) {
        throw new Error(res.message || "Không thể mở khóa tài khoản.");
      }
      return res.data;
    },
    onSuccess: async (updated) => {
      message.success(`Đã mở khóa tài khoản "${updated.fullName}".`);
      await invalidateAll(updated);
    },
    onError: (error) => {
      message.error(getErrorMessage(error, "Mở khóa tài khoản thất bại."));
    },
  });

  const adminPrivilegeMutation = useMutation({
    mutationFn: async (input: { userId: string; grantAdmin: boolean }) => {
      const res = await adminApi.updateAdminPrivilege<UserAdmin>(
        input.userId,
        input.grantAdmin,
      );
      if (!res.success || !res.data) {
        throw new Error(res.message || "Không thể cập nhật quyền quản trị.");
      }
      return { updated: res.data, grantAdmin: input.grantAdmin };
    },
    onSuccess: async ({ updated, grantAdmin }) => {
      message.success(
        grantAdmin
          ? `Đã cấp quyền Quản trị viên cho "${updated.fullName}".`
          : `Đã thu hồi quyền Quản trị viên của "${updated.fullName}".`,
      );
      await invalidateAll(updated);
    },
    onError: (error) => {
      message.error(getErrorMessage(error, "Cập nhật quyền quản trị thất bại."));
    },
  });

  const verifyEmailMutation = useMutation({
    mutationFn: async (userId: string) => {
      const res = await adminApi.toggleUserVerification<UserAdmin>(userId);
      if (!res.success || !res.data) {
        throw new Error(res.message || "Không thể cập nhật trạng thái xác thực Email.");
      }
      return res.data;
    },
    onSuccess: async (updated) => {
      message.success(
        updated.isVerified
          ? `Đã xác thực Email cho "${updated.fullName}".`
          : `Đã gỡ trạng thái xác thực Email của "${updated.fullName}".`,
      );
      await invalidateAll(updated);
    },
    onError: (error) => {
      message.error(getErrorMessage(error, "Cập nhật xác thực Email thất bại."));
    },
  });

  const openLockModal = (user: UserAdmin) => {
    setLockTarget(user);
    setLockDuration("7_DAYS");
    setLockReason("");
    setLockError("");
  };

  const closeLockModal = () => {
    if (lockMutation.isPending) return;
    setLockTarget(null);
    setLockReason("");
    setLockError("");
  };

  const handleSubmitLock = () => {
    if (!lockTarget) return;
    const trimmed = lockReason.trim();
    if (!trimmed || trimmed.length > 500) {
      setLockError("Vui lòng nhập lý do khóa tài khoản (1–500 ký tự).");
      return;
    }
    lockMutation.mutate({
      userId: lockTarget.id,
      duration: lockDuration,
      reason: trimmed,
    });
  };

  const confirmUnlock = (user: UserAdmin) => {
    Modal.confirm({
      title: `Mở khóa tài khoản "${user.fullName}"?`,
      content: `Tài khoản ${user.email} sẽ có thể đăng nhập và giao dịch trở lại ngay lập tức.`,
      okText: "Mở khóa",
      cancelText: "Hủy",
      centered: true,
      onOk: () => unlockMutation.mutateAsync(user.id),
    });
  };

  const confirmAdminPrivilege = (user: UserAdmin, grantAdmin: boolean) => {
    Modal.confirm({
      title: grantAdmin
        ? `Cấp quyền Quản trị viên (Admin)?`
        : `Thu hồi quyền Quản trị viên?`,
      content: grantAdmin
        ? `Tài khoản "${user.fullName}" (${user.email}) sẽ có toàn quyền truy cập trang Quản trị hệ thống. Bạn chắc chắn muốn cấp quyền?`
        : `Thu hồi quyền Admin của "${user.fullName}" (${user.email})? Tài khoản sẽ trở về vai trò ${user.hasShop ? "Người bán (Seller)" : "Người dùng (User)"}.`,
      okText: grantAdmin ? "Cấp quyền Admin" : "Thu hồi quyền",
      cancelText: "Hủy",
      okButtonProps: grantAdmin ? undefined : { danger: true },
      centered: true,
      onOk: () =>
        adminPrivilegeMutation.mutateAsync({ userId: user.id, grantAdmin }),
    });
  };

  const confirmToggleEmailVerify = (user: UserAdmin) => {
    const willVerify = !user.isVerified;
    Modal.confirm({
      title: willVerify
        ? "Xác thực Email thủ công?"
        : "Gỡ trạng thái xác thực Email?",
      content: willVerify
        ? `Đánh dấu Email "${user.email}" của ${user.fullName} là đã xác thực (dùng khi người dùng gặp sự cố không nhận được mã OTP).`
        : `Gỡ trạng thái đã xác thực Email của "${user.fullName}". Tài khoản sẽ cần xác thực OTP lại ở lần đăng nhập kế tiếp.`,
      okText: willVerify ? "Xác thực Email" : "Gỡ xác thực",
      cancelText: "Hủy",
      okButtonProps: willVerify ? undefined : { danger: true },
      centered: true,
      onOk: () => verifyEmailMutation.mutateAsync(user.id),
    });
  };

  const hasActiveFilter =
    Boolean(keyword) ||
    roleFilter !== "ALL" ||
    lockFilter !== "ALL" ||
    verifiedFilter !== "ALL";

  const resetFilters = () => {
    setKeywordDraft("");
    setKeyword("");
    setRoleFilter("ALL");
    setLockFilter("ALL");
    setVerifiedFilter("ALL");
    setPage(0);
  };

  const users = usersQuery.data?.content ?? [];
  const totalElements = usersQuery.data?.totalElements ?? 0;
  const totalPages = usersQuery.data?.totalPages ?? 0;

  const columns: TableColumnsType<UserAdmin> = [
    {
      title: "Người dùng",
      key: "user",
      width: 260,
      render: (_value, user) => {
        const isSelf = currentUserId === user.id;
        return (
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-xs font-bold text-slate-700">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.fullName}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{user.fullName?.charAt(0).toUpperCase() || "U"}</span>
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {user.fullName}
                </span>
                {isSelf && (
                  <span className="shrink-0 rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    Bạn
                  </span>
                )}
                {user.provider === "GOOGLE" && (
                  <span className="shrink-0 rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                    Google
                  </span>
                )}
              </div>
              <div className="truncate text-xs text-slate-500">{user.email}</div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Liên hệ & Địa chỉ",
      key: "contact",
      width: 260,
      render: (_value, user) => (
        <div className="space-y-1 text-xs min-w-0">
          <div className="flex items-center gap-1.5 text-slate-700">
            <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span className={user.phone ? "font-medium text-slate-800" : "text-slate-400"}>
              {user.phone || "Chưa có SĐT"}
            </span>
          </div>
          <div
            className="flex items-start gap-1.5"
            title={user.fullAddress || undefined}
          >
            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
            <span
              className={`line-clamp-2 ${
                user.fullAddress ? "text-slate-600" : "text-slate-400"
              }`}
            >
              {user.fullAddress || "Chưa cập nhật địa chỉ"}
            </span>
          </div>
        </div>
      ),
    },
    {
      title: "Vai trò",
      dataIndex: "role",
      key: "role",
      width: 136,
      render: (role: UserAdmin["role"], user) => {
        const meta = ROLE_META[role] ?? ROLE_META.USER;
        return (
          <div className="space-y-1">
            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
            {user.shopName && (
              <div className="flex items-center gap-1 text-[11px] text-slate-500">
                <Store className="h-3 w-3 shrink-0 text-slate-400" />
                <span className="max-w-[130px] truncate">{user.shopName}</span>
              </div>
            )}
          </div>
        );
      },
    },
    {
      title: "Trạng thái",
      key: "status",
      width: 168,
      render: (_value, user) => {
        const locked = Boolean(user.currentlyLocked);
        return (
          <div className="space-y-1">
            {locked ? (
              <div title={user.lockReason || undefined}>
                <StatusBadge tone="danger">
                  {user.lockedUntil
                    ? `Khóa đến ${formatDate(user.lockedUntil)}`
                    : "Khóa vô thời hạn"}
                </StatusBadge>
              </div>
            ) : (
              <StatusBadge tone="success">Đang hoạt động</StatusBadge>
            )}
            <div
              className={`flex items-center gap-1 pl-0.5 text-[11px] ${
                user.isVerified ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {user.isVerified ? (
                <CheckCircle2 className="h-3 w-3 shrink-0" />
              ) : (
                <XCircle className="h-3 w-3 shrink-0" />
              )}
              <span className="whitespace-nowrap">
                {user.isVerified ? "Email đã xác thực" : "Chưa xác thực Email"}
              </span>
            </div>
          </div>
        );
      },
    },
    {
      title: "Ngày tham gia",
      dataIndex: "createdAt",
      key: "createdAt",
      width: 112,
      align: "center",
      render: (date: string) => (
        <span className="whitespace-nowrap text-xs tabular-nums text-slate-600">
          {formatDate(date)}
        </span>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      width: 168,
      align: "right",
      render: (_value, user) => {
        const isSelf = currentUserId === user.id;
        const locked = Boolean(user.currentlyLocked);
        const canLock = !isSelf && user.role !== "ADMIN";

        return (
          <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
            {canLock &&
              (locked ? (
                <Button
                  size="small"
                  type="primary"
                  icon={<Unlock className="h-3.5 w-3.5" />}
                  onClick={() => confirmUnlock(user)}
                >
                  Mở khóa
                </Button>
              ) : (
                <Button
                  size="small"
                  danger
                  icon={<Lock className="h-3.5 w-3.5" />}
                  onClick={() => openLockModal(user)}
                >
                  Khóa
                </Button>
              ))}
            <Button
              size="small"
              icon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => setDetailUser(user)}
            >
              Chi tiết
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="admin-panel min-w-0 space-y-5 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      {/* Header + Search */}
      <div className="flex flex-col items-start justify-between gap-3 border-b border-slate-100 pb-4 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Users className="h-5 w-5 text-slate-600" />
            <span>Danh sách người dùng</span>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
              {totalElements}
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Quản lý tài khoản, khóa vi phạm và phân quyền Admin. Nâng cấp Người bán duyệt tại mục Cửa hàng.
          </p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setKeyword(keywordDraft.trim());
            setPage(0);
          }}
          className="flex w-full shrink-0 items-center gap-2 lg:w-auto"
        >
          <div className="flex-1 lg:w-72">
            <Input
              placeholder="Tìm tên, email, SĐT, địa chỉ..."
              value={keywordDraft}
              allowClear
              prefix={<Search className="h-4 w-4 text-slate-400" />}
              onChange={(e) => {
                const next = e.target.value;
                setKeywordDraft(next);
                if (!next) {
                  setKeyword("");
                  setPage(0);
                }
              }}
            />
          </div>
          <Button type="primary" htmlType="submit">
            Tìm kiếm
          </Button>
        </form>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <Select
          aria-label="Lọc theo vai trò"
          className="w-full sm:w-44"
          value={roleFilter}
          onChange={(value: string) => {
            setRoleFilter(value);
            setPage(0);
          }}
          options={[
            { value: "ALL", label: "Tất cả vai trò" },
            { value: "USER", label: "Người dùng" },
            { value: "SELLER", label: "Người bán (Seller)" },
            { value: "ADMIN", label: "Quản trị viên (Admin)" },
          ]}
        />
        <Select
          aria-label="Lọc theo trạng thái tài khoản"
          className="w-full sm:w-44"
          value={lockFilter}
          onChange={(value: string) => {
            setLockFilter(value);
            setPage(0);
          }}
          options={[
            { value: "ALL", label: "Tất cả trạng thái" },
            { value: "ACTIVE", label: "Đang hoạt động" },
            { value: "LOCKED", label: "Đang bị khóa" },
          ]}
        />
        <Select
          aria-label="Lọc theo xác thực Email"
          className="w-full sm:w-48"
          value={verifiedFilter}
          onChange={(value: "ALL" | "VERIFIED" | "UNVERIFIED") => {
            setVerifiedFilter(value);
            setPage(0);
          }}
          options={[
            { value: "ALL", label: "Tất cả trạng thái Email" },
            { value: "VERIFIED", label: "Email đã xác thực" },
            { value: "UNVERIFIED", label: "Chưa xác thực Email" },
          ]}
        />
        {hasActiveFilter && (
          <Button
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={resetFilters}
          >
            Xóa bộ lọc
          </Button>
        )}
      </div>

      {/* Table */}
      {usersQuery.isPending ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-600" />
          Đang tải danh sách người dùng...
        </div>
      ) : usersQuery.isError ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-status-danger-soft p-4 text-sm text-status-danger-strong"
        >
          <span>{getErrorMessage(usersQuery.error, "Không thể tải danh sách người dùng.")}</span>
          <Button onClick={() => void usersQuery.refetch()}>Thử lại</Button>
        </div>
      ) : (
        <>
          <Table<UserAdmin>
            rowKey="id"
            size="middle"
            pagination={false}
            scroll={{ x: 1020 }}
            columns={columns}
            dataSource={users}
            locale={{ emptyText: "Không tìm thấy người dùng phù hợp với bộ lọc." }}
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            onPageChange={setPage}
            disabled={usersQuery.isFetching}
          />
        </>
      )}

      {/* Modal Chi tiết người dùng & Phân quyền Admin */}
      <Modal
        open={Boolean(detailUser)}
        centered
        width={620}
        footer={null}
        onCancel={() => setDetailUser(null)}
        title={
          detailUser && (
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-sm font-bold text-slate-700">
                {detailUser.avatarUrl ? (
                  <img
                    src={detailUser.avatarUrl}
                    alt={detailUser.fullName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  detailUser.fullName?.charAt(0).toUpperCase() || "U"
                )}
              </div>
              <div className="min-w-0">
                <h3 className="truncate text-base font-bold text-slate-900">
                  {detailUser.fullName}
                </h3>
                <p className="truncate text-xs font-normal text-slate-500">
                  {detailUser.email}
                </p>
              </div>
            </div>
          )
        }
      >
        {detailUser && (() => {
          const isSelf = currentUserId === detailUser.id;
          const locked = Boolean(detailUser.currentlyLocked);
          const roleMeta = ROLE_META[detailUser.role] ?? ROLE_META.USER;

          return (
            <div className="space-y-5 pt-2 text-sm">
              <div className="flex flex-wrap gap-2">
                <StatusBadge tone={roleMeta.tone}>{roleMeta.label}</StatusBadge>
                {locked ? (
                  <StatusBadge tone="danger">
                    {detailUser.lockedUntil
                      ? `Đang bị khóa đến ${formatDateTime(detailUser.lockedUntil)}`
                      : "Đang bị khóa vô thời hạn"}
                  </StatusBadge>
                ) : (
                  <StatusBadge tone="success">Đang hoạt động</StatusBadge>
                )}
                <StatusBadge tone={detailUser.isVerified ? "success" : "warning"}>
                  {detailUser.isVerified
                    ? "Email đã xác thực (OTP / Google)"
                    : "Chưa xác thực Email"}
                </StatusBadge>
              </div>

              {locked && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                  <p className="font-semibold">Thông tin khóa tài khoản</p>
                  <p className="mt-1">
                    <strong>Thời điểm khóa:</strong> {formatDateTime(detailUser.lockedAt)}
                  </p>
                  <p className="mt-0.5">
                    <strong>Thời hạn:</strong>{" "}
                    {detailUser.lockedUntil
                      ? `Đến ${formatDateTime(detailUser.lockedUntil)}`
                      : "Vô thời hạn"}
                  </p>
                  {detailUser.lockReason && (
                    <p className="mt-0.5">
                      <strong>Lý do:</strong> {detailUser.lockReason}
                    </p>
                  )}
                </div>
              )}

              <dl className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-slate-500">Số điện thoại</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {detailUser.phone || "Chưa cập nhật"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Phương thức đăng nhập</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {detailUser.provider === "GOOGLE"
                      ? "Tài khoản Google"
                      : "Email & Mật khẩu"}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-slate-500">Địa chỉ</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {detailUser.fullAddress || "Chưa cập nhật địa chỉ"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Cửa hàng</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {detailUser.shopName || "Chưa mở cửa hàng"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Ngày tham gia</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {formatDateTime(detailUser.createdAt)}
                  </dd>
                </div>
              </dl>

              {/* Quản lý quyền & trạng thái */}
              {!isSelf && (
                <div className="space-y-2.5 border-t border-slate-200 pt-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Thao tác quản trị
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {detailUser.role === "ADMIN" ? (
                      <Button
                        danger
                        icon={<ShieldOff className="h-4 w-4" />}
                        loading={adminPrivilegeMutation.isPending}
                        onClick={() => confirmAdminPrivilege(detailUser, false)}
                      >
                        Thu hồi quyền Admin
                      </Button>
                    ) : (
                      <Button
                        icon={<Shield className="h-4 w-4" />}
                        disabled={locked}
                        loading={adminPrivilegeMutation.isPending}
                        onClick={() => confirmAdminPrivilege(detailUser, true)}
                      >
                        Cấp quyền Admin
                      </Button>
                    )}

                    {!detailUser.isVerified && (
                      <Button
                        icon={<MailCheck className="h-4 w-4" />}
                        loading={verifyEmailMutation.isPending}
                        onClick={() => confirmToggleEmailVerify(detailUser)}
                      >
                        Xác thực Email thủ công
                      </Button>
                    )}

                    {detailUser.role !== "ADMIN" &&
                      (locked ? (
                        <Button
                          type="primary"
                          icon={<Unlock className="h-4 w-4" />}
                          loading={unlockMutation.isPending}
                          onClick={() => confirmUnlock(detailUser)}
                        >
                          Mở khóa tài khoản
                        </Button>
                      ) : (
                        <Button
                          danger
                          type="primary"
                          icon={<Lock className="h-4 w-4" />}
                          onClick={() => openLockModal(detailUser)}
                        >
                          Khóa tài khoản
                        </Button>
                      ))}
                  </div>
                  {detailUser.role === "ADMIN" && (
                    <p className="text-xs text-slate-500">
                      Muốn khóa tài khoản Admin này, vui lòng thu hồi quyền Admin trước.
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-end border-t border-slate-100 pt-3">
                <Button onClick={() => setDetailUser(null)}>Đóng</Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Modal Khóa tài khoản (7 ngày / 30 ngày / Vô thời hạn) */}
      <Modal
        open={Boolean(lockTarget)}
        centered
        title={
          lockTarget ? `Khóa tài khoản "${lockTarget.fullName}"` : "Khóa tài khoản"
        }
        okText="Xác nhận khóa"
        cancelText="Hủy"
        confirmLoading={lockMutation.isPending}
        okButtonProps={{ danger: true }}
        cancelButtonProps={{ disabled: lockMutation.isPending }}
        onCancel={closeLockModal}
        onOk={handleSubmitLock}
      >
        {lockTarget && (
          <div className="space-y-4 pt-1 text-sm">
            <p className="text-slate-600">
              Tài khoản <strong className="text-slate-900">{lockTarget.email}</strong>{" "}
              sẽ bị đăng xuất và không thể đăng nhập hay giao dịch trong thời gian bị khóa.
            </p>

            <div className="space-y-2">
              <span className="block font-medium text-slate-700">
                Thời hạn khóa *
              </span>
              <div className="grid gap-2">
                {LOCK_DURATION_OPTIONS.map((opt) => {
                  const selected = lockDuration === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLockDuration(opt.value)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition ${
                        selected
                          ? "border-rose-600 bg-rose-50/70 text-rose-900"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <div>
                        <p className="text-xs font-bold">{opt.label}</p>
                        <p className="text-[11px] text-slate-500">{opt.desc}</p>
                      </div>
                      <span
                        className={`h-4 w-4 rounded-full border-2 ${
                          selected
                            ? "border-rose-600 bg-rose-600"
                            : "border-slate-300"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="admin-lock-reason"
                className="block font-medium text-slate-700"
              >
                Lý do khóa tài khoản *
              </label>
              <div className="flex flex-wrap gap-1.5 pb-1">
                {QUICK_LOCK_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setLockReason(preset);
                      setLockError("");
                    }}
                    className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 transition hover:border-slate-400 hover:text-slate-900"
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <Input.TextArea
                id="admin-lock-reason"
                rows={3}
                maxLength={500}
                showCount
                value={lockReason}
                onChange={(e) => {
                  setLockReason(e.target.value);
                  setLockError("");
                }}
                placeholder="Nhập lý do vi phạm để hiển thị khi người dùng cố đăng nhập..."
              />
              {lockError && (
                <p role="alert" className="text-xs text-status-danger-strong">
                  {lockError}
                </p>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
