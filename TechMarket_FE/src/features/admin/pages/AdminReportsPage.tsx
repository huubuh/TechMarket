import { AlertTriangle, Loader2 } from "lucide-react";
import {
  Button,
  Select,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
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
    handleDeleteReportedListing,
  } = useAdminWorkspace();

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
            <div className="font-semibold line-clamp-1 text-cyan-700">
              {report.listingTitle}
            </div>
          )}
          {report.sellerFullName && (
            <div className="text-slate-500">
              Seller: {report.sellerFullName}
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
              onClick={() => handleDeleteReportedListing(report.listingId!)}
            >
              Ẩn tin vi phạm
            </Button>
          )}
          <Button
            type="primary"
            size="small"
            onClick={() => handleResolveReport(report.id, "RESOLVED")}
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
    </div>
  );
}
