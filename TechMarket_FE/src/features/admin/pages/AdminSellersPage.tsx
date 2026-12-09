import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BellRing,
  ExternalLink,
  FileCheck2,
  Loader2,
  Lock,
  Search,
  Star,
  Store,
  Unlock,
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
import Link from "@/components/ui/Link";
import {
  formatProvinceAndWard,
  joinAddressParts,
  useProvinceDetails,
} from "@/features/address";
import StatusBadge, { type StatusTone } from "@/components/ui/StatusBadge";
import type { AdminShopItem, SellerRequestItem } from "../types";
import { adminApi } from "../services/adminApi";
import { adminQueryKeys } from "../queryKeys";
import { getErrorMessage } from "../utils/adminError";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

const SELLER_STATUS_LABELS: Record<SellerRequestItem["status"], string> = {
  PENDING: "Chờ duyệt",
  APPROVED: "Đã duyệt",
  REJECTED: "Bị từ chối",
};

const SELLER_STATUS_TONES: Record<SellerRequestItem["status"], StatusTone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

const QUICK_WARNING_REASONS = [
  "Đăng sản phẩm sai mô tả hoặc hình ảnh không đúng thực tế.",
  "Niêm yết giá ảo, gây hiểu nhầm cho người mua.",
  "Nhận nhiều phản ánh về thái độ phục vụ / giao tiếp chưa phù hợp.",
  "Vi phạm chính sách bảo hành hoặc giao hàng chậm nhiều lần.",
];

const QUICK_SUSPEND_REASONS = [
  "Có dấu hiệu lừa đảo hoặc gian lận trong giao dịch.",
  "Tái phạm nhiều lần sau khi đã nhận cảnh cáo từ Ban Quản Trị.",
  "Đăng bán linh kiện giả / hàng cấm hoặc vi phạm nghiêm trọng chính sách sàn.",
];

function AddressText({
  provinceCode,
  wardCode,
  addressDetail,
}: {
  provinceCode?: string | null;
  wardCode?: string | null;
  addressDetail?: string | null;
}) {
  const { province } = useProvinceDetails(provinceCode ?? undefined);
  const location = province
    ? formatProvinceAndWard(province, wardCode ?? undefined)
    : "";
  return <>{joinAddressParts(addressDetail ?? "", location) || "Chưa cập nhật"}</>;
}

export default function AdminSellersPage() {
  const queryClient = useQueryClient();
  const {
    sellerRequests,
    loadingSellers,
    sellerStatusFilter,
    setSellerStatusFilter,
    loadSellerRequests,
    selectedSellerRequest,
    setSelectedSellerRequest,
    sellerRejectReason,
    setSellerRejectReason,
    sellerActionLoading,
    openSellerRequest,
    handleApproveSeller,
    handleRejectSeller,
    stats,
  } = useAdminWorkspace();

  const [activeTab, setActiveTab] = useState<"shops" | "requests">("shops");

  // --- Quản lý Cửa hàng (ACTIVE / SUSPENDED) ---
  const [shopKeywordInput, setShopKeywordInput] = useState("");
  const [shopKeyword, setShopKeyword] = useState("");
  const [shopStatusFilter, setShopStatusFilter] = useState<string>("ALL");
  const [detailShop, setDetailShop] = useState<AdminShopItem | null>(null);
  const [moderationModal, setModerationModal] = useState<{
    mode: "warn" | "suspend";
    shop: AdminShopItem;
  } | null>(null);
  const [moderationReason, setModerationReason] = useState("");
  const [moderationError, setModerationError] = useState("");

  // --- Hồ sơ đăng ký ---
  const [reviewAction, setReviewAction] = useState<"approve" | "reject" | null>(
    null,
  );
  const [rejectValidationError, setRejectValidationError] = useState("");

  const shopsQuery = useQuery({
    queryKey: adminQueryKeys.shops({
      keyword: shopKeyword,
      status: shopStatusFilter,
    }),
    queryFn: async () => {
      const response = await adminApi.getShops<{ content: AdminShopItem[] }>({
        keyword: shopKeyword,
        status: shopStatusFilter,
        size: 50,
      });
      return response.success ? (response.data?.content ?? []) : [];
    },
  });

  const shops = shopsQuery.data ?? [];

  const warnShopMutation = useMutation({
    mutationFn: ({ shopId, reason }: { shopId: string; reason: string }) =>
      adminApi.warnShop<AdminShopItem>(shopId, reason),
    onSuccess: async (res) => {
      if (!res.success) return;
      message.success("Đã gửi cảnh cáo vi phạm đến cửa hàng.");
      if (res.data && detailShop?.id === res.data.id) {
        setDetailShop(res.data);
      }
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.shopsRoot });
    },
  });

  const suspendShopMutation = useMutation({
    mutationFn: ({ shopId, reason }: { shopId: string; reason: string }) =>
      adminApi.suspendShop<AdminShopItem>(shopId, reason),
    onSuccess: async (res) => {
      if (!res.success) return;
      message.success("Đã tạm khóa cửa hàng và gửi thông báo cho chủ cửa hàng.");
      if (res.data && detailShop?.id === res.data.id) {
        setDetailShop(res.data);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.shopsRoot }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });

  const unsuspendShopMutation = useMutation({
    mutationFn: (shopId: string) => adminApi.unsuspendShop<AdminShopItem>(shopId),
    onSuccess: async (res) => {
      if (!res.success) return;
      message.success("Đã mở khóa cửa hàng thành công.");
      if (res.data && detailShop?.id === res.data.id) {
        setDetailShop(res.data);
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.shopsRoot }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });

  const moderatingShop =
    warnShopMutation.isPending ||
    suspendShopMutation.isPending ||
    unsuspendShopMutation.isPending;

  const openModerationModal = (mode: "warn" | "suspend", shop: AdminShopItem) => {
    setModerationModal({ mode, shop });
    setModerationReason("");
    setModerationError("");
  };

  const closeModerationModal = () => {
    if (moderatingShop) return;
    setModerationModal(null);
    setModerationReason("");
    setModerationError("");
  };

  const submitShopModeration = async () => {
    if (!moderationModal) return;
    const trimmed = moderationReason.trim();
    if (trimmed.length < 5 || trimmed.length > 500) {
      setModerationError("Vui lòng nhập rõ lý do vi phạm (từ 5 đến 500 ký tự).");
      return;
    }

    try {
      if (moderationModal.mode === "warn") {
        await warnShopMutation.mutateAsync({
          shopId: moderationModal.shop.id,
          reason: trimmed,
        });
      } else {
        await suspendShopMutation.mutateAsync({
          shopId: moderationModal.shop.id,
          reason: trimmed,
        });
      }
      setModerationModal(null);
      setModerationReason("");
      setModerationError("");
    } catch (error) {
      message.error(getErrorMessage(error, "Không thể thực hiện thao tác."));
    }
  };

  const confirmUnsuspendShop = (shop: AdminShopItem) => {
    Modal.confirm({
      title: `Mở khóa cửa hàng "${shop.shopName}"?`,
      content:
        "Cửa hàng và các tin đăng đang hoạt động sẽ hiển thị trở lại trên sàn, đồng thời hệ thống sẽ gửi thông báo cho chủ cửa hàng.",
      okText: "Mở khóa",
      cancelText: "Hủy",
      centered: true,
      onOk: async () => {
        try {
          await unsuspendShopMutation.mutateAsync(shop.id);
        } catch (error) {
          message.error(getErrorMessage(error, "Mở khóa cửa hàng thất bại."));
        }
      },
    });
  };

  const closeDetailModal = () => {
    if (sellerActionLoading) return;
    setReviewAction(null);
    setRejectValidationError("");
    setSellerRejectReason("");
    setSelectedSellerRequest(null);
  };

  const confirmSellerAction = async () => {
    if (!selectedSellerRequest || !reviewAction) return;
    if (reviewAction === "approve") {
      const ok = await handleApproveSeller(selectedSellerRequest.id);
      if (ok) {
        setReviewAction(null);
        setSelectedSellerRequest(null);
        await queryClient.invalidateQueries({ queryKey: adminQueryKeys.shopsRoot });
      }
      return;
    }

    const trimmed = sellerRejectReason.trim();
    if (!trimmed || trimmed.length > 500) {
      setRejectValidationError("Vui lòng nhập lý do từ chối (1–500 ký tự).");
      return;
    }
    const ok = await handleRejectSeller(selectedSellerRequest.id, trimmed);
    if (ok) {
      setReviewAction(null);
      setRejectValidationError("");
      setSelectedSellerRequest(null);
    }
  };

  const shopColumns: TableColumnsType<AdminShopItem> = [
    {
      title: "Cửa hàng",
      key: "shop",
      render: (_value, shop) => (
        <div className="flex items-center gap-3">
          {shop.avatarUrl ? (
            <img
              src={shop.avatarUrl}
              alt={shop.shopName}
              className="h-10 w-10 shrink-0 rounded-full border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
              <Store className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-slate-900">
                {shop.shopName}
              </span>
              {shop.status === "ACTIVE" && (
                <Link
                  href={`/shops/${shop.id}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-slate-400 hover:text-cyan-700"
                  title="Xem trang cửa hàng"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
            <div className="text-xs text-slate-500">
              {shop.contactPhone || "Chưa có SĐT"}
            </div>
          </div>
        </div>
      ),
    },
    {
      title: "Chủ cửa hàng",
      key: "owner",
      render: (_value, shop) => (
        <div>
          <div className="font-medium text-slate-900">{shop.ownerFullName}</div>
          <div className="text-xs text-slate-500">{shop.ownerEmail}</div>
        </div>
      ),
    },
    {
      title: "Hoạt động",
      key: "metrics",
      render: (_value, shop) => (
        <div className="space-y-0.5 text-xs text-slate-600">
          <div>{shop.totalProducts} tin đang bán</div>
          <div className="flex items-center gap-1 text-slate-500">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {shop.averageRating != null
              ? `${shop.averageRating} (${shop.totalReviews} đánh giá)`
              : "Chưa có đánh giá"}
          </div>
        </div>
      ),
    },
    {
      title: "Trạng thái & Cảnh cáo",
      key: "status",
      render: (_value, shop) => (
        <div className="space-y-1">
          <StatusBadge tone={shop.status === "ACTIVE" ? "success" : "danger"}>
            {shop.status === "ACTIVE" ? "Đang hoạt động" : "Đang bị khóa"}
          </StatusBadge>
          {shop.warningCount > 0 && (
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                <AlertTriangle className="h-3 w-3" />
                {shop.warningCount} lần cảnh cáo
              </span>
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, shop) => (
        <div className="flex flex-wrap items-center justify-end gap-1.5">
          <Button size="small" onClick={() => setDetailShop(shop)}>
            Chi tiết
          </Button>
          <Button
            size="small"
            icon={<BellRing className="h-3.5 w-3.5" />}
            onClick={() => openModerationModal("warn", shop)}
          >
            Cảnh cáo
          </Button>
          {shop.status === "ACTIVE" ? (
            <Button
              danger
              size="small"
              icon={<Lock className="h-3.5 w-3.5" />}
              onClick={() => openModerationModal("suspend", shop)}
            >
              Khóa shop
            </Button>
          ) : (
            <Button
              type="primary"
              size="small"
              icon={<Unlock className="h-3.5 w-3.5" />}
              onClick={() => confirmUnsuspendShop(shop)}
            >
              Mở khóa
            </Button>
          )}
        </div>
      ),
    },
  ];

  const sellerColumns: TableColumnsType<SellerRequestItem> = [
    {
      title: "Chủ cửa hàng",
      key: "owner",
      render: (_value, request) => (
        <div>
          <div className="font-semibold text-slate-900">
            {request.userFullName}
          </div>
          <div className="text-xs text-slate-500">{request.userEmail}</div>
          <div className="text-xs text-slate-500">{request.userPhone}</div>
        </div>
      ),
    },
    {
      title: "Tên cửa hàng",
      dataIndex: "shopName",
      key: "shopName",
      render: (shopName: string) => (
        <span className="font-semibold text-slate-900">{shopName}</span>
      ),
    },
    {
      title: "Địa chỉ / Mô tả",
      key: "address",
      render: (_value, request) => (
        <div className="max-w-xs space-y-1">
          {request.addressDetail && (
            <div className="text-xs text-slate-600">
              <AddressText
                provinceCode={request.provinceCode}
                wardCode={request.wardCode}
                addressDetail={request.addressDetail}
              />
            </div>
          )}
          <div className="line-clamp-2 italic text-slate-500">
            {request.description || "Không có mô tả"}
          </div>
        </div>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status: SellerRequestItem["status"]) => (
        <StatusBadge tone={SELLER_STATUS_TONES[status]}>
          {SELLER_STATUS_LABELS[status]}
        </StatusBadge>
      ),
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, request) => (
        <Button size="small" onClick={() => void openSellerRequest(request.id)}>
          Xem chi tiết
        </Button>
      ),
    },
  ];

  const pendingRequestCount = stats?.pendingSellerRequests ?? 0;

  return (
    <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Store className="h-5 w-5 text-slate-700" />
            <span>Quản lý cửa hàng</span>
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Theo dõi cửa hàng trên sàn, gửi cảnh cáo vi phạm, tạm khóa / mở khóa và duyệt hồ sơ mở cửa hàng mới.
          </p>
        </div>

        {/* Tab chuyển đổi rõ ràng */}
        <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1">
          <button
            type="button"
            onClick={() => setActiveTab("shops")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "shops"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Store className="h-3.5 w-3.5" />
            Danh sách cửa hàng
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("requests")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "requests"
                ? "bg-slate-900 text-white shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            Hồ sơ đăng ký
            {pendingRequestCount > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === "requests"
                    ? "bg-amber-400 text-slate-950"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {pendingRequestCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === "shops" ? (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setShopKeyword(shopKeywordInput.trim());
              }}
              className="flex flex-1 gap-2"
            >
              <Input
                allowClear
                prefix={<Search className="h-4 w-4 text-slate-400" />}
                placeholder="Tìm tên cửa hàng, chủ cửa hàng, email, SĐT..."
                value={shopKeywordInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setShopKeywordInput(val);
                  if (!val.trim()) setShopKeyword("");
                }}
              />
              <Button htmlType="submit">Tìm</Button>
            </form>
            <div className="w-full sm:w-48">
              <Select
                aria-label="Lọc trạng thái cửa hàng"
                className="w-full"
                value={shopStatusFilter}
                onChange={setShopStatusFilter}
                options={[
                  { value: "ALL", label: "Tất cả trạng thái" },
                  { value: "ACTIVE", label: "Đang hoạt động" },
                  { value: "SUSPENDED", label: "Đang bị khóa" },
                ]}
              />
            </div>
          </div>

          {shopsQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
              Đang tải danh sách cửa hàng...
            </div>
          ) : shops.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs font-medium text-slate-400">
              Không tìm thấy cửa hàng nào phù hợp.
            </div>
          ) : (
            <Table<AdminShopItem>
              rowKey="id"
              size="middle"
              pagination={{ pageSize: 15 }}
              scroll={{ x: "max-content" }}
              columns={shopColumns}
              dataSource={shops}
            />
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-xs">
            <Select
              aria-label="Lọc trạng thái"
              className="block w-full"
              value={sellerStatusFilter || "ALL"}
              onChange={(status: string) => {
                const nextStatus = status === "ALL" ? "" : status;
                setSellerStatusFilter(nextStatus);
                void loadSellerRequests(nextStatus);
              }}
              options={[
                { value: "ALL", label: "Tất cả" },
                ...Object.entries(SELLER_STATUS_LABELS).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          </div>

          {loadingSellers ? (
            <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-slate-400" /> Đang tải
              hồ sơ mở cửa hàng...
            </div>
          ) : sellerRequests.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs font-medium text-slate-400">
              Không có hồ sơ nào ở trạng thái này.
            </div>
          ) : (
            <Table<SellerRequestItem>
              rowKey="id"
              size="middle"
              pagination={false}
              scroll={{ x: "max-content" }}
              columns={sellerColumns}
              dataSource={sellerRequests}
            />
          )}
        </div>
      )}

      {/* Modal chi tiết cửa hàng */}
      {detailShop && (
        <Modal
          open
          onCancel={() => setDetailShop(null)}
          title={
            <div className="flex items-center gap-3">
              {detailShop.avatarUrl ? (
                <img
                  src={detailShop.avatarUrl}
                  alt={detailShop.shopName}
                  className="h-11 w-11 rounded-full border border-slate-200 object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                  <Store className="h-5 w-5" />
                </div>
              )}
              <div>
                <h3 className="text-lg font-semibold text-slate-900">
                  {detailShop.shopName}
                </h3>
                <p className="text-xs font-normal text-slate-500">
                  {detailShop.ownerFullName} · {detailShop.ownerEmail}
                </p>
              </div>
            </div>
          }
          footer={null}
          width={620}
          centered
        >
          <div className="space-y-4 pt-2 text-sm">
            {detailShop.status === "SUSPENDED" && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800">
                <div className="font-semibold">
                  Cửa hàng đang bị tạm khóa
                  {detailShop.suspendedAt
                    ? ` (${new Date(detailShop.suspendedAt).toLocaleString("vi-VN")})`
                    : ""}
                </div>
                <p className="mt-1">
                  Lý do: {detailShop.suspensionReason || "Chưa ghi nhận lý do."}
                </p>
              </div>
            )}

            {detailShop.warningCount > 0 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <div className="font-semibold">
                  Đã gửi {detailShop.warningCount} cảnh cáo vi phạm
                  {detailShop.lastWarnedAt
                    ? ` · Gần nhất: ${new Date(detailShop.lastWarnedAt).toLocaleString("vi-VN")}`
                    : ""}
                </div>
                {detailShop.lastWarningReason && (
                  <p className="mt-1">Nội dung gần nhất: {detailShop.lastWarningReason}</p>
                )}
              </div>
            )}

            <dl className="grid gap-3 sm:grid-cols-2">
              <div>
                <dt className="text-xs text-slate-500">Trạng thái</dt>
                <dd className="mt-0.5">
                  <StatusBadge
                    tone={detailShop.status === "ACTIVE" ? "success" : "danger"}
                  >
                    {detailShop.status === "ACTIVE"
                      ? "Đang hoạt động"
                      : "Đang bị khóa"}
                  </StatusBadge>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Số điện thoại liên hệ</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailShop.contactPhone || "Chưa có"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Sản phẩm đang bán</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailShop.totalProducts} tin đăng
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Đánh giá cửa hàng</dt>
                <dd className="mt-0.5 font-medium text-slate-900">
                  {detailShop.averageRating != null
                    ? `${detailShop.averageRating}/5 (${detailShop.totalReviews} lượt)`
                    : "Chưa có đánh giá"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Địa chỉ cửa hàng</dt>
                <dd className="mt-0.5 text-slate-800">
                  <AddressText
                    provinceCode={detailShop.provinceCode}
                    wardCode={detailShop.wardCode}
                    addressDetail={detailShop.addressDetail}
                  />
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-slate-500">Mô tả</dt>
                <dd className="mt-0.5 text-slate-700">
                  {detailShop.description || "Không có mô tả."}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-4">
              <Button onClick={() => setDetailShop(null)}>Đóng</Button>
              <Button
                icon={<BellRing className="h-4 w-4" />}
                onClick={() => openModerationModal("warn", detailShop)}
              >
                Gửi cảnh cáo
              </Button>
              {detailShop.status === "ACTIVE" ? (
                <Button
                  danger
                  type="primary"
                  icon={<Lock className="h-4 w-4" />}
                  onClick={() => openModerationModal("suspend", detailShop)}
                >
                  Khóa cửa hàng
                </Button>
              ) : (
                <Button
                  type="primary"
                  icon={<Unlock className="h-4 w-4" />}
                  onClick={() => confirmUnsuspendShop(detailShop)}
                >
                  Mở khóa cửa hàng
                </Button>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Gửi cảnh cáo / Khóa cửa hàng */}
      {moderationModal && (
        <Modal
          open
          centered
          title={
            moderationModal.mode === "warn"
              ? `Gửi cảnh cáo tới "${moderationModal.shop.shopName}"`
              : `Tạm khóa cửa hàng "${moderationModal.shop.shopName}"`
          }
          okText={
            moderationModal.mode === "warn" ? "Gửi cảnh cáo" : "Xác nhận khóa shop"
          }
          cancelText="Hủy"
          confirmLoading={moderatingShop}
          okButtonProps={{ danger: moderationModal.mode === "suspend" }}
          cancelButtonProps={{ disabled: moderatingShop }}
          onCancel={closeModerationModal}
          onOk={() => void submitShopModeration()}
          width={540}
        >
          <div className="space-y-3 pt-1 text-sm">
            <p className="text-xs text-slate-600">
              {moderationModal.mode === "warn"
                ? "Hệ thống sẽ gửi thông báo cảnh cáo trực tiếp tới chủ cửa hàng và hiển thị ngay trong trang Quản lý cửa hàng để họ biết lỗi vi phạm và khắc phục."
                : "Toàn bộ gian hàng và sản phẩm của cửa hàng sẽ tạm ẩn khỏi sàn cho đến khi được mở khóa. Chủ cửa hàng sẽ nhận thông báo kèm lý do khóa."}
            </p>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold text-slate-600">
                Chọn nhanh lý do gợi ý:
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(moderationModal.mode === "warn"
                  ? QUICK_WARNING_REASONS
                  : QUICK_SUSPEND_REASONS
                ).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setModerationReason(preset);
                      setModerationError("");
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-xs text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="shop-moderation-reason"
                className="block text-sm font-medium text-slate-700"
              >
                {moderationModal.mode === "warn"
                  ? "Nội dung cảnh cáo vi phạm *"
                  : "Lý do tạm khóa cửa hàng *"}
              </label>
              <Input.TextArea
                id="shop-moderation-reason"
                autoFocus
                rows={4}
                maxLength={500}
                showCount
                value={moderationReason}
                onChange={(e) => {
                  setModerationReason(e.target.value);
                  setModerationError("");
                }}
                placeholder="Nhập chi tiết vi phạm để chủ cửa hàng nắm rõ..."
              />
              {moderationError && (
                <p role="alert" className="text-xs text-status-danger-strong">
                  {moderationError}
                </p>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Modal chi tiết hồ sơ mở cửa hàng */}
      {selectedSellerRequest && (
        <Modal
          open
          onCancel={closeDetailModal}
          title={
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                {selectedSellerRequest.shopName}
              </h3>
              <p className="mt-1 text-sm font-normal text-slate-500">
                {selectedSellerRequest.userFullName} ·{" "}
                {selectedSellerRequest.userEmail}
              </p>
            </div>
          }
          footer={null}
          width={672}
          centered
        >
          <div className="max-h-[70vh] overflow-y-auto text-sm">
            <dl className="grid gap-3 sm:grid-cols-2">
              {selectedSellerRequest.avatarUrl && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Ảnh đại diện cửa hàng</dt>
                  <dd className="mt-2">
                    <img
                      src={selectedSellerRequest.avatarUrl}
                      alt={selectedSellerRequest.shopName}
                      className="h-20 w-20 rounded-full border border-slate-200 object-cover"
                    />
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-slate-500">Trạng thái</dt>
                <dd className="font-semibold">
                  {SELLER_STATUS_LABELS[selectedSellerRequest.status]}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Số điện thoại</dt>
                <dd>
                  {selectedSellerRequest.contactPhone ||
                    selectedSellerRequest.userPhone ||
                    "Chưa có"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Địa chỉ</dt>
                <dd>
                  <AddressText
                    provinceCode={selectedSellerRequest.provinceCode}
                    wardCode={selectedSellerRequest.wardCode}
                    addressDetail={selectedSellerRequest.addressDetail}
                  />
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-slate-500">Mô tả</dt>
                <dd>{selectedSellerRequest.description || "Không có"}</dd>
              </div>
              {selectedSellerRequest.reviewedBy && (
                <div className="sm:col-span-2">
                  <dt className="text-slate-500">Đã xử lý</dt>
                  <dd>
                    {selectedSellerRequest.reviewedBy} ·{" "}
                    {selectedSellerRequest.reviewedAt
                      ? new Date(
                          selectedSellerRequest.reviewedAt,
                        ).toLocaleString("vi-VN")
                      : ""}
                  </dd>
                </div>
              )}
            </dl>
            {selectedSellerRequest.rejectionReason && (
              <p className="mt-5 rounded-lg bg-status-danger-soft p-3 text-status-danger-strong">
                Lý do từ chối: {selectedSellerRequest.rejectionReason}
              </p>
            )}
            <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-5">
              <Button disabled={sellerActionLoading} onClick={closeDetailModal}>
                Đóng
              </Button>
              {selectedSellerRequest.status === "PENDING" && (
                <>
                  <Button
                    danger
                    disabled={sellerActionLoading}
                    onClick={() => {
                      setRejectValidationError("");
                      setSellerRejectReason("");
                      setReviewAction("reject");
                    }}
                  >
                    Từ chối hồ sơ
                  </Button>
                  <Button
                    type="primary"
                    disabled={sellerActionLoading}
                    onClick={() => setReviewAction("approve")}
                  >
                    Phê duyệt cửa hàng
                  </Button>
                </>
              )}
            </div>
          </div>

          <Modal
            open={Boolean(reviewAction)}
            centered
            title={
              reviewAction === "approve"
                ? "Xác nhận phê duyệt cửa hàng?"
                : "Từ chối hồ sơ mở cửa hàng"
            }
            okText={
              reviewAction === "approve"
                ? "Xác nhận duyệt"
                : "Xác nhận từ chối"
            }
            cancelText="Hủy"
            confirmLoading={sellerActionLoading}
            okButtonProps={{ danger: reviewAction === "reject" }}
            cancelButtonProps={{ disabled: sellerActionLoading }}
            onCancel={() => {
              if (!sellerActionLoading) {
                setReviewAction(null);
                setRejectValidationError("");
              }
            }}
            onOk={() => void confirmSellerAction()}
          >
            {reviewAction === "approve" ? (
              <p className="text-sm text-slate-600">
                Phê duyệt cửa hàng{" "}
                <strong className="text-slate-900">
                  {selectedSellerRequest.shopName}
                </strong>{" "}
                cho tài khoản{" "}
                <strong className="text-slate-900">
                  {selectedSellerRequest.userFullName}
                </strong>
                ? Tài khoản sẽ được nâng cấp lên vai trò Người bán (SELLER).
              </p>
            ) : (
              <div className="space-y-2">
                <label
                  htmlFor="seller-reject-reason"
                  className="block text-sm font-medium text-slate-700"
                >
                  Lý do từ chối *
                </label>
                <Input.TextArea
                  id="seller-reject-reason"
                  autoFocus
                  value={sellerRejectReason}
                  onChange={(event) => {
                    setSellerRejectReason(event.target.value);
                    setRejectValidationError("");
                  }}
                  maxLength={500}
                  showCount
                  rows={4}
                  placeholder="Nhập rõ lý do để người dùng bổ sung và gửi lại..."
                />
                {rejectValidationError && (
                  <p role="alert" className="text-xs text-status-danger-strong">
                    {rejectValidationError}
                  </p>
                )}
              </div>
            )}
          </Modal>
        </Modal>
      )}
    </div>
  );
}
