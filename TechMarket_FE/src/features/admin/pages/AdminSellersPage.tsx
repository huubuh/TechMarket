import { Store, Loader2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import { formatProvinceAndWard, joinAddressParts, useProvinceDetails } from "@/features/address";
import StatusBadge, { type StatusTone } from "@/components/ui/StatusBadge";
import type { SellerRequestItem } from "../types";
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

function SellerAddress({ request }: { request: SellerRequestItem }) {
  const { province } = useProvinceDetails(request.provinceCode);
  const location = province ? formatProvinceAndWard(province, request.wardCode) : "";
  return <>{joinAddressParts(request.addressDetail, location)}</>;
}

export default function AdminSellersPage() {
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
  } = useAdminWorkspace();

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
              <SellerAddress request={request} />
            </div>
          )}
          <div className="italic line-clamp-2 text-slate-500">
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
        <Button onClick={() => void openSellerRequest(request.id)}>
          Xem chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <Store className="w-5 h-5 text-slate-400" />
        <span>Hồ sơ mở cửa hàng</span>
      </h2>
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
            ...Object.entries(SELLER_STATUS_LABELS).map(([value, label]) => ({ value, label })),
          ]}
        />
      </div>

      {loadingSellers ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-center text-slate-500">
          <Loader2 className="w-5 h-5 text-slate-400 animate-spin" /> Đang
          tải hồ sơ mở cửa hàng...
        </div>
      ) : sellerRequests.length === 0 ? (
        <div className="p-8 text-xs font-bold text-center text-slate-400">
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
      {selectedSellerRequest && (
        <Modal
          open
          onCancel={() => setSelectedSellerRequest(null)}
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
                  <SellerAddress request={selectedSellerRequest} />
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
              <p className="p-3 mt-5 rounded-lg bg-status-danger-soft text-status-danger-strong">
                Lý do từ chối: {selectedSellerRequest.rejectionReason}
              </p>
            )}
            {selectedSellerRequest.status === "PENDING" && (
              <div className="pt-5 mt-6 space-y-3 border-t border-slate-200">
                <label className="block font-medium">
                  Lý do từ chối
                  <Input.TextArea
                    value={sellerRejectReason}
                    onChange={(event) =>
                      setSellerRejectReason(event.target.value)
                    }
                    maxLength={500}
                    rows={3}
                    placeholder="Bắt buộc khi từ chối"
                  />
                </label>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    danger
                    disabled={sellerActionLoading}
                    onClick={() =>
                      void handleRejectSeller(selectedSellerRequest.id)
                    }
                  >
                    Từ chối
                  </Button>
                  <Button
                    type="primary"
                    disabled={sellerActionLoading}
                    onClick={() =>
                      void handleApproveSeller(selectedSellerRequest.id)
                    }
                  >
                    Phê duyệt
                  </Button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
