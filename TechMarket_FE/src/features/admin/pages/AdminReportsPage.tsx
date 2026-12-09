import { AlertTriangle, Loader2 } from "lucide-react";
import {
  Button,
  Table,
  type TableColumnsType,
} from "@/components/ui/antd";
import type { ReportItem } from "../types";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

export default function AdminReportsPage() {
  const {
    reports,
    loadingReports,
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
        <span className="rounded border border-status-danger-border bg-status-danger-soft px-2 py-0.5 text-xs font-semibold text-status-danger-strong">
          {reason}
        </span>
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
          <span className="font-semibold text-status-warning">
            Chưa xử lý ⏳
          </span>
        ) : (
          <span className="font-semibold text-status-success">Đã xử lý ✅</span>
        ),
    },
    {
      title: "Xử lý Admin",
      key: "actions",
      align: "right",
      render: (_value, report) => (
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
        <AlertTriangle className="w-5 h-5 text-status-danger" />
        <span>Báo cáo vi phạm</span>
      </h2>

      {loadingReports ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-center text-slate-500">
          <Loader2 className="w-5 h-5 text-status-danger animate-spin" /> Đang
          tải danh sách tố cáo...
        </div>
      ) : reports.length === 0 ? (
        <div className="p-8 text-xs font-bold text-center text-slate-400">
          Hiện chưa có báo cáo vi phạm nào từ người dùng.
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
