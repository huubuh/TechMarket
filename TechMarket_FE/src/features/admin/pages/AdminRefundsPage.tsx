import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Loader2, Undo2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Segmented,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import type { OrderItemData } from "@/features/order/services/orderApi";
import { formatTime } from "@/features/order/utils/orderFormatters";
import { formatPrice } from '@/lib/format';
import { adminApi } from "../services/adminApi";
import { adminQueryKeys } from "../queryKeys";
import { getErrorMessage } from "../utils/adminError";

type RefundStatus = "REFUND_PENDING" | "REFUNDED";

interface RefundPage {
  content: OrderItemData[];
  totalElements: number;
}

const PAGE_SIZE = 20;

// Danh sách đơn cần hoàn tiền và xác nhận đã hoàn.
export default function AdminRefundsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<RefundStatus>("REFUND_PENDING");
  const [page, setPage] = useState(0);
  const [target, setTarget] = useState<OrderItemData | null>(null);
  const [reference, setReference] = useState("");

  const query = useQuery({
    queryKey: adminQueryKeys.refunds(status, page),
    queryFn: async () => (await adminApi.getRefunds<RefundPage>(status, page)).data,
  });

  const confirmMutation = useMutation({
    mutationFn: async () => {
      const response = await adminApi.confirmRefund(target!.id, reference.trim());
      if (!response.success) throw new Error(response.message || "Không ghi nhận được hoàn tiền.");
    },
    onSuccess: async () => {
      setTarget(null);
      await queryClient.invalidateQueries({ queryKey: adminQueryKeys.refundsRoot });
    },
  });

  const openConfirm = (order: OrderItemData) => {
    confirmMutation.reset();
    setReference("");
    setTarget(order);
  };

  const columns: TableColumnsType<OrderItemData> = [
    {
      title: "Đơn hàng",
      key: "order",
      render: (_value, order) => (
        <div className="max-w-xs">
          <div className="font-mono text-xs text-slate-500">#{order.orderCode}</div>
          <div className="line-clamp-1 font-medium text-slate-900">{order.listing.title}</div>
        </div>
      ),
    },
    {
      title: "Người mua",
      key: "buyer",
      render: (_value, order) => (
        <div>
          <div className="font-medium text-slate-900">{order.buyer.fullName}</div>
          <div className="text-xs text-slate-500">{order.buyer.phone || order.buyer.email}</div>
        </div>
      ),
    },
    {
      title: "Số tiền",
      key: "amount",
      align: "right",
      render: (_value, order) => (
        <span className="font-semibold text-slate-900">{formatPrice(order.totalAmount)}</span>
      ),
    },
    {
      title: "Mã giao dịch VNPay",
      dataIndex: "paymentTransactionNo",
      key: "transaction",
      render: (value?: string | null) => <span className="font-mono text-xs">{value || "—"}</span>,
    },
    status === "REFUND_PENDING"
      ? {
          title: "Chờ từ",
          key: "requested",
          render: (_value, order) => formatTime(order.refundRequestedAt ?? order.updatedAt),
        }
      : {
          title: "Đã hoàn",
          key: "refunded",
          render: (_value, order) => (
            <div>
              <div>{formatTime(order.refundedAt)}</div>
              <div className="font-mono text-xs text-slate-500">{order.refundReference}</div>
            </div>
          ),
        },
    ...(status === "REFUND_PENDING"
      ? [
          {
            title: "",
            key: "actions",
            align: "right" as const,
            render: (_value: unknown, order: OrderItemData) => (
              <Button type="primary" size="small" onClick={() => openConfirm(order)}>
                Xác nhận đã hoàn
              </Button>
            ),
          },
        ]
      : []),
  ];

  return (
    <div className="admin-panel min-w-0 space-y-5 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Undo2 className="h-5 w-5 text-cyan-700" />
          <span>Hoàn tiền</span>
        </h2>
        <Segmented<RefundStatus>
          value={status}
          onChange={(next) => {
            setStatus(next);
            setPage(0);
          }}
          options={[
            { label: "Chờ hoàn tiền", value: "REFUND_PENDING" },
            { label: "Đã hoàn tiền", value: "REFUNDED" },
          ]}
        />
      </div>
      <p className="text-xs text-slate-500">
        Đơn đã thanh toán nhưng bị hủy. Hoàn tiền cho người mua qua cổng VNPay rồi nhập mã giao dịch hoàn để đối chiếu.
      </p>

      {query.isPending ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-cyan-700" /> Đang tải danh sách...
        </div>
      ) : query.isError ? (
        <p role="alert" className="p-8 text-center text-sm text-status-danger-strong">
          {getErrorMessage(query.error, "Không thể tải danh sách hoàn tiền.")}
        </p>
      ) : (
        <Table<OrderItemData>
          rowKey="id"
          size="middle"
          scroll={{ x: "max-content" }}
          columns={columns}
          dataSource={query.data?.content ?? []}
          locale={{ emptyText: status === "REFUND_PENDING" ? "Không có đơn nào chờ hoàn tiền." : "Chưa có đơn nào được hoàn tiền." }}
          pagination={{
            current: page + 1,
            pageSize: PAGE_SIZE,
            total: query.data?.totalElements ?? 0,
            hideOnSinglePage: true,
            onChange: (next) => setPage(next - 1),
          }}
        />
      )}

      <Modal
        open={!!target}
        title={target ? `Xác nhận hoàn tiền đơn #${target.orderCode}` : ""}
        okText="Xác nhận đã hoàn"
        cancelText="Hủy"
        confirmLoading={confirmMutation.isPending}
        okButtonProps={{ disabled: !reference.trim() }}
        onOk={() => confirmMutation.mutate()}
        onCancel={() => setTarget(null)}
        destroyOnHidden
      >
        {target && (
          <div className="space-y-3 text-sm">
            <p>
              Hoàn <strong>{formatPrice(target.totalAmount)}</strong> cho {target.buyer.fullName}. Chỉ xác nhận khi
              tiền đã được chuyển.
            </p>
            <label className="block">
              <span className="mb-1 block text-xs text-slate-500">Mã giao dịch hoàn tiền</span>
              <Input
                autoFocus
                maxLength={100}
                value={reference}
                onChange={(event) => setReference(event.target.value)}
                placeholder="Ví dụ: mã hoàn trên cổng VNPay hoặc mã chuyển khoản"
              />
            </label>
            {confirmMutation.isError && (
              <p role="alert" className="text-xs text-status-danger-strong">{confirmMutation.error.message}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
