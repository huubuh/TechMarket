import { useState } from "react";
import { AlertTriangle, ExternalLink, Loader2 } from "lucide-react";
import {
  Button,
  Input,
  Modal,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import Link from "@/components/ui/Link";
import StatusBadge from "@/components/ui/StatusBadge";
import type { ReportItem } from "../types";
import { reportReasonLabel } from "@/features/listing/config/reportReasonConfig";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

export default function AdminReportsPage() {
  const {
    reports,
    loadingReports,
    reportFilter,
    setReportFilter,
    handleResolveReport,
    hideReportedListing,
    hidingListing,
  } = useAdminWorkspace();

  const [hideTarget, setHideTarget] = useState<ReportItem | null>(null);
  const [hideReason, setHideReason] = useState("");
  const [hideError, setHideError] = useState("");
  const [alsoResolve, setAlsoResolve] = useState(true);

  const openHideModal = (report: ReportItem) => {
    setHideTarget(report);
    setHideReason(`Vi phạm quy định: ${reportReasonLabel(report.reason)}`);
    setHideError("");
    setAlsoResolve(true);
  };

  const closeHideModal = () => {
    if (hidingListing) return;
    setHideTarget(null);
    setHideReason("");
    setHideError("");
  };

  const submitHideListing = async () => {
    if (!hideTarget?.listingId) return;
    const trimmed = hideReason.trim();
    if (!trimmed || trimmed.length > 500) {
      setHideError("Vui lòng nhập lý do ẩn tin từ 1 đến 500 ký tự.");
      return;
    }
    const ok = await hideReportedListing(hideTarget.listingId, trimmed);
    if (!ok) return;
    if (alsoResolve && hideTarget.status === "PENDING") {
      await handleResolveReport(hideTarget.id, "RESOLVED", true);
    }
    setHideTarget(null);
    setHideReason("");
    setHideError("");
  };

  const reportColumns: TableColumnsType<ReportItem> = [
    {
      title: "Người báo cáo",
      key: "reporter",
      render: (_value, report) => (
        <div>
          <div className="font-semibold text-slate-900">
            {report.reporterFullName}
          </div>
          <div className="text-xs text-slate-500">{report.reporterEmail}</div>
        </div>
      ),
    },
    {
      title: "Sản phẩm / Seller bị báo cáo",
      key: "reported",
      render: (_value, report) => (
        <div>
          {report.listingTitle && (
            report.listingId ? (
              <Link
                href={`/listings/${report.listingId}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:underline"
              >
                <span className="line-clamp-1">{report.listingTitle}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </Link>
            ) : (
              <div className="font-semibold line-clamp-1 text-cyan-700">
                {report.listingTitle}
              </div>
            )
          )}
          {report.sellerFullName && (
            <div className="text-xs text-slate-500">
              Người bán: {report.sellerFullName}
            </div>
          )}
        </div>
      ),
    },
    {
      title: "Lý do",
      dataIndex: "reason",
      key: "reason",
      render: (reason: string) => (
        <StatusBadge tone="danger">{reportReasonLabel(reason)}</StatusBadge>
      ),
    },
    {
      title: "Chi tiết mô tả",
      dataIndex: "description",
      key: "description",
      render: (description: string) => (
        <span className="max-w-xs italic line-clamp-2 text-slate-600">
          {description || "Không có mô tả chi tiết"}
        </span>
      ),
    },
    {
      title: "Trạng thái",
      dataIndex: "status",
      key: "status",
      render: (status: ReportItem["status"]) =>
        status === "PENDING" ? (
          <StatusBadge tone="warning">Chưa xử lý</StatusBadge>
        ) : (
          <StatusBadge tone="success">Đã xử lý</StatusBadge>
        ),
    },
    {
      title: "Xử lý Admin",
      key: "actions",
      align: "right",
      render: (_value, report) => report.status !== "PENDING" ? null : (
        <div className="flex items-center justify-end gap-2">
          {report.listingId && (
            <Button
              danger
              type="primary"
              size="small"
              onClick={() => openHideModal(report)}
            >
              Ẩn tin vi phạm
            </Button>
          )}
          <Button
            type="primary"
            size="small"
            onClick={() => void handleResolveReport(report.id, "RESOLVED")}
          >
            Đánh dấu Đã xử lý
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
        <AlertTriangle className="w-5 h-5 text-slate-400" />
        <span>Báo cáo vi phạm</span>
      </h2>
      <div className="max-w-xs">
        <Select
          aria-label="Lọc trạng thái"
          className="block w-full"
          value={reportFilter}
          onChange={setReportFilter}
          options={[
            { value: "PENDING", label: "Chưa xử lý" },
            { value: "DONE", label: "Đã xử lý" },
            { value: "ALL", label: "Tất cả" },
          ]}
        />
      </div>

      {loadingReports ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-center text-slate-500">
          <Loader2 className="w-5 h-5 text-slate-400 animate-spin" /> Đang
          tải báo cáo...
        </div>
      ) : reports.length === 0 ? (
        <div className="p-8 text-xs font-bold text-center text-slate-400">
          Không có báo cáo nào ở trạng thái này.
        </div>
      ) : (
        <Table<ReportItem>
          rowKey="id"
          size="middle"
          pagination={false}
          scroll={{ x: "max-content" }}
          columns={reportColumns}
          dataSource={reports}
        />
      )}

      <Modal
        open={Boolean(hideTarget)}
        centered
        title="Ẩn tin đăng vi phạm"
        okText="Xác nhận ẩn tin"
        cancelText="Hủy"
        confirmLoading={hidingListing}
        okButtonProps={{ danger: true }}
        cancelButtonProps={{ disabled: hidingListing }}
        onCancel={closeHideModal}
        onOk={() => void submitHideListing()}
      >
        {hideTarget && (
          <div className="space-y-3 text-sm">
            <p className="text-slate-600">
              Tin đăng{" "}
              <strong className="text-slate-900">
                {hideTarget.listingTitle || hideTarget.listingId}
              </strong>{" "}
              sẽ bị ẩn khỏi sàn và không thể nhận đơn mới. Người bán phải chỉnh
              sửa và gửi duyệt lại.
            </p>
            <div className="space-y-1.5">
              <label
                htmlFor="report-hide-reason"
                className="block font-medium text-slate-700"
              >
                Lý do ẩn tin *
              </label>
              <Input.TextArea
                id="report-hide-reason"
                autoFocus
                rows={4}
                maxLength={500}
                showCount
                value={hideReason}
                onChange={(event) => {
                  setHideReason(event.target.value);
                  setHideError("");
                }}
                placeholder="Nhập lý do vi phạm gửi tới người đăng..."
              />
              {hideError && (
                <p role="alert" className="text-xs text-status-danger-strong">
                  {hideError}
                </p>
              )}
            </div>
            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={alsoResolve}
                onChange={(event) => setAlsoResolve(event.target.checked)}
                className="h-4 w-4 rounded border-slate-300"
              />
              Đồng thời đánh dấu báo cáo này là Đã xử lý
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
