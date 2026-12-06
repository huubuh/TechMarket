import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  ExternalLink,
  EyeOff,
  Loader2,
  Lock,
  Package,
  Search,
  ShieldAlert,
  Store,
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
import Link from "@/components/ui/Link";
import StatusBadge, { type StatusTone } from "@/components/ui/StatusBadge";
import type { AdminReportSummary, ReportItem } from "../types";
import {
  REPORT_REASON_OPTIONS,
  reportActionLabel,
  reportReasonLabel,
} from "@/features/listing/config/reportReasonConfig";
import { adminApi } from "../services/adminApi";
import { adminQueryKeys } from "../queryKeys";
import { getErrorMessage } from "../utils/adminError";
import { useAdminWorkspace } from "../hooks/useAdminWorkspace";

type ResolutionMode =
  | "HIDE_LISTING"
  | "WARN_SELLER"
  | "SUSPEND_SHOP"
  | "RESOLVED_OTHER"
  | "DISMISSED";

const STATUS_BADGES: Record<
  ReportItem["status"],
  { label: string; tone: StatusTone }
> = {
  PENDING: { label: "Chờ xử lý", tone: "warning" },
  RESOLVED: { label: "Đã xử lý", tone: "success" },
  DISMISSED: { label: "Từ chối", tone: "neutral" },
};

const DEFAULT_NOTE_BY_MODE: Record<ResolutionMode, (report: ReportItem) => string> = {
  HIDE_LISTING: (report) =>
    `Đã xác minh vi phạm (${reportReasonLabel(report.reason)}) và tạm ẩn tin đăng để yêu cầu người bán chỉnh sửa.`,
  WARN_SELLER: (report) =>
    `Đã xác minh phản ánh (${reportReasonLabel(report.reason)}) và gửi cảnh cáo chính thức tới cửa hàng / người bán.`,
  SUSPEND_SHOP: (report) =>
    `Đã xác minh vi phạm nghiêm trọng (${reportReasonLabel(report.reason)}) và tạm khóa cửa hàng vi phạm.`,
  RESOLVED_OTHER: (report) =>
    `Ban Quản Trị đã tiếp nhận, xác minh và xử lý phản ánh về ${reportReasonLabel(report.reason).toLowerCase()}.`,
  DISMISSED: () =>
    "Ban Quản Trị đã kiểm tra nội dung và nhận thấy chưa đủ căn cứ vi phạm quy định sàn.",
};

export default function AdminReportsPage() {
  const queryClient = useQueryClient();
  const { hideReportedListing, hidingListing } = useAdminWorkspace();

  const [statusFilter, setStatusFilter] = useState<
    "PENDING" | "RESOLVED" | "DISMISSED" | "ALL"
  >("PENDING");
  const [reasonFilter, setReasonFilter] = useState<string>("ALL");
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");

  const [selectedReport, setSelectedReport] = useState<ReportItem | null>(null);
  const [resolutionMode, setResolutionMode] =
    useState<ResolutionMode>("HIDE_LISTING");
  const [adminNote, setAdminNote] = useState("");
  const [noteError, setNoteError] = useState("");

  const summaryQuery = useQuery({
    queryKey: adminQueryKeys.reportSummary(),
    queryFn: async () => {
      const res = await adminApi.getReportSummary<AdminReportSummary>();
      return res.success && res.data
        ? res.data
        : { pending: 0, resolved: 0, dismissed: 0, total: 0 };
    },
  });

  const reportsQuery = useQuery({
    queryKey: adminQueryKeys.reports({
      status: statusFilter,
      reason: reasonFilter,
      keyword,
    }),
    queryFn: async () => {
      const res = await adminApi.getReports<{ content: ReportItem[] }>({
        status: statusFilter,
        reason: reasonFilter,
        keyword,
        size: 50,
      });
      return res.success ? (res.data?.content ?? []) : [];
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({
      reportId,
      status,
      note,
      actionTaken,
    }: {
      reportId: string;
      status: "RESOLVED" | "DISMISSED";
      note: string;
      actionTaken: ResolutionMode;
    }) =>
      adminApi.resolveReport<ReportItem>(reportId, {
        status,
        adminNote: note,
        actionTaken,
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin", "reports"] }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.shopsRoot }),
        queryClient.invalidateQueries({ queryKey: adminQueryKeys.stats() }),
      ]);
    },
  });

  const summary = summaryQuery.data ?? {
    pending: 0,
    resolved: 0,
    dismissed: 0,
    total: 0,
  };
  const reports = reportsQuery.data ?? [];
  const submitting = resolveMutation.isPending || hidingListing;

  const openReviewModal = (report: ReportItem) => {
    setSelectedReport(report);
    const defaultMode: ResolutionMode =
      report.listingId && report.listingStatus === "ACTIVE"
        ? "HIDE_LISTING"
        : report.sellerId
          ? "WARN_SELLER"
          : "RESOLVED_OTHER";
    setResolutionMode(defaultMode);
    setAdminNote(DEFAULT_NOTE_BY_MODE[defaultMode](report));
    setNoteError("");
  };

  const closeReviewModal = () => {
    if (submitting) return;
    setSelectedReport(null);
    setAdminNote("");
    setNoteError("");
  };

  const selectMode = (mode: ResolutionMode) => {
    if (!selectedReport) return;
    setResolutionMode(mode);
    setAdminNote(DEFAULT_NOTE_BY_MODE[mode](selectedReport));
    setNoteError("");
  };

  const handleSubmitResolution = async () => {
    if (!selectedReport) return;
    const trimmed = adminNote.trim();
    if (trimmed.length < 5 || trimmed.length > 1000) {
      setNoteError("Vui lòng nhập ghi chú xử lý từ 5 đến 1000 ký tự.");
      return;
    }

    try {
      if (resolutionMode === "HIDE_LISTING" && selectedReport.listingId) {
        const hiddenOk = await hideReportedListing(
          selectedReport.listingId,
          trimmed,
        );
        if (!hiddenOk) return;
      }

      const nextStatus: "RESOLVED" | "DISMISSED" =
        resolutionMode === "DISMISSED" ? "DISMISSED" : "RESOLVED";

      const res = await resolveMutation.mutateAsync({
        reportId: selectedReport.id,
        status: nextStatus,
        note: trimmed,
        actionTaken: resolutionMode,
      });

      if (res.success) {
        message.success("Đã xử lý báo cáo và gửi thông báo phản hồi.");
        setSelectedReport(null);
        setAdminNote("");
        setNoteError("");
      }
    } catch (error) {
      message.error(getErrorMessage(error, "Xử lý báo cáo thất bại."));
    }
  };

  const reportColumns: TableColumnsType<ReportItem> = [
    {
      title: "Đối tượng bị báo cáo",
      key: "target",
      render: (_value, report) => {
        const isListing = Boolean(report.listingId || report.listingTitle);
        return (
          <div className="flex max-w-sm items-start gap-3">
            {report.listingImageUrl ? (
              <img
                src={report.listingImageUrl}
                alt={report.listingTitle || ""}
                className="h-11 w-11 shrink-0 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                {isListing ? (
                  <Package className="h-4 w-4" />
                ) : (
                  <Store className="h-4 w-4" />
                )}
              </div>
            )}
            <div className="min-w-0 space-y-0.5">
              <div className="flex items-center gap-1.5">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                  {isListing ? "Tin đăng" : "Cửa hàng"}
                </span>
                {report.shopStatus === "SUSPENDED" && (
                  <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">
                    Shop bị khóa
                  </span>
                )}
              </div>
              {isListing ? (
                report.listingId ? (
                  <Link
                    href={`/listings/${report.listingId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 font-semibold text-slate-900 hover:text-cyan-700 hover:underline"
                  >
                    <span className="line-clamp-1">
                      {report.listingTitle || report.listingId}
                    </span>
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                ) : (
                  <div className="line-clamp-1 font-semibold text-slate-900">
                    {report.listingTitle}
                  </div>
                )
              ) : (
                <div className="line-clamp-1 font-semibold text-slate-900">
                  {report.shopName || report.sellerFullName || "Người bán"}
                </div>
              )}
              <div className="text-xs text-slate-500">
                {report.shopName
                  ? `Shop: ${report.shopName}`
                  : report.sellerFullName
                    ? `Người bán: ${report.sellerFullName}`
                    : ""}
              </div>
            </div>
          </div>
        );
      },
    },
    {
      title: "Người báo cáo",
      key: "reporter",
      render: (_value, report) => (
        <div>
          <div className="font-medium text-slate-900">
            {report.reporterFullName}
          </div>
          <div className="text-xs text-slate-500">{report.reporterEmail}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">
            {new Date(report.createdAt).toLocaleString("vi-VN")}
          </div>
        </div>
      ),
    },
    {
      title: "Lý do & Mô tả",
      key: "reason",
      render: (_value, report) => (
        <div className="max-w-xs space-y-1">
          <StatusBadge tone="danger">
            {reportReasonLabel(report.reason)}
          </StatusBadge>
          <p className="line-clamp-2 text-xs text-slate-600">
            {report.description || "Không có mô tả chi tiết"}
          </p>
        </div>
      ),
    },
    {
      title: "Trạng thái",
      key: "status",
      render: (_value, report) => {
        const meta = STATUS_BADGES[report.status] ?? STATUS_BADGES.PENDING;
        const actionLabel = reportActionLabel(report.actionTaken);
        return (
          <div className="space-y-1">
            <StatusBadge tone={meta.tone}>{meta.label}</StatusBadge>
            {actionLabel && report.status !== "PENDING" && (
              <div className="text-[11px] text-slate-500">{actionLabel}</div>
            )}
          </div>
        );
      },
    },
    {
      title: "Thao tác",
      key: "actions",
      align: "right",
      render: (_value, report) => (
        <Button
          type={report.status === "PENDING" ? "primary" : "default"}
          size="small"
          onClick={() => openReviewModal(report)}
        >
          {report.status === "PENDING" ? "Xem & Xử lý" : "Xem chi tiết"}
        </Button>
      ),
    },
  ];

  const canHideListing = Boolean(
    selectedReport?.listingId && selectedReport.listingStatus === "ACTIVE",
  );
  const canWarnSeller = Boolean(selectedReport?.sellerId);
  const canSuspendShop = Boolean(
    selectedReport?.sellerId && selectedReport.shopStatus === "ACTIVE",
  );

  return (
    <div className="admin-panel min-w-0 space-y-6 rounded-[12px] border border-slate-200 bg-white p-5 sm:p-6">
      <div>
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <ShieldAlert className="h-5 w-5 text-red-500" />
          <span>Trung tâm xử lý báo cáo vi phạm</span>
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Xem chi tiết báo cáo từ người dùng, áp dụng biện pháp xử lý (ẩn tin, cảnh cáo hoặc khóa cửa hàng) và gửi phản hồi tự động.
        </p>
      </div>

      {/* Thống kê nhanh */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          {
            key: "PENDING" as const,
            label: "Chờ xử lý",
            value: summary.pending,
            icon: Clock,
            accent: "text-amber-600 bg-amber-50",
          },
          {
            key: "RESOLVED" as const,
            label: "Đã xử lý",
            value: summary.resolved,
            icon: CheckCircle2,
            accent: "text-emerald-600 bg-emerald-50",
          },
          {
            key: "DISMISSED" as const,
            label: "Từ chối",
            value: summary.dismissed,
            icon: XCircle,
            accent: "text-slate-600 bg-slate-100",
          },
          {
            key: "ALL" as const,
            label: "Tổng báo cáo",
            value: summary.total,
            icon: AlertTriangle,
            accent: "text-cyan-700 bg-cyan-50",
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setStatusFilter(card.key)}
              className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                active
                  ? "border-slate-900 bg-slate-900 text-white shadow-xs"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              }`}
            >
              <div>
                <div
                  className={`text-xs font-medium ${
                    active ? "text-slate-300" : "text-slate-500"
                  }`}
                >
                  {card.label}
                </div>
                <div className="mt-1 text-xl font-bold">{card.value}</div>
              </div>
              <div
                className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                  active ? "bg-white/15 text-white" : card.accent
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Bộ lọc tìm kiếm & lý do */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setKeyword(keywordInput.trim());
          }}
          className="flex flex-1 gap-2"
        >
          <Input
            allowClear
            prefix={<Search className="h-4 w-4 text-slate-400" />}
            placeholder="Tìm theo tên sản phẩm, người báo cáo, người bán hoặc nội dung..."
            value={keywordInput}
            onChange={(e) => {
              const val = e.target.value;
              setKeywordInput(val);
              if (!val.trim()) setKeyword("");
            }}
          />
          <Button htmlType="submit">Tìm</Button>
        </form>
        <div className="w-full sm:w-64">
          <Select
            aria-label="Lọc theo lý do báo cáo"
            className="w-full"
            value={reasonFilter}
            onChange={setReasonFilter}
            options={[
              { value: "ALL", label: "Tất cả lý do vi phạm" },
              ...REPORT_REASON_OPTIONS.map((opt) => ({
                value: opt.value,
                label: opt.label,
              })),
            ]}
          />
        </div>
      </div>

      {reportsQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 p-12 text-xs font-semibold text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
          Đang tải danh sách báo cáo...
        </div>
      ) : reports.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 p-10 text-center text-xs font-medium text-slate-400">
          Không có báo cáo nào phù hợp với bộ lọc hiện tại.
        </div>
      ) : (
        <Table<ReportItem>
          rowKey="id"
          size="middle"
          pagination={{ pageSize: 15 }}
          scroll={{ x: "max-content" }}
          columns={reportColumns}
          dataSource={reports}
        />
      )}

      {/* Modal Xem chi tiết & Xử lý trọn gói */}
      {selectedReport && (
        <Modal
          open
          centered
          width={680}
          onCancel={closeReviewModal}
          footer={null}
          title={
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  Chi tiết & Xử lý báo cáo vi phạm
                </h3>
                <p className="text-xs font-normal text-slate-500">
                  Gửi lúc {new Date(selectedReport.createdAt).toLocaleString("vi-VN")} ·{" "}
                  {STATUS_BADGES[selectedReport.status].label}
                </p>
              </div>
            </div>
          }
        >
          <div className="max-h-[75vh] space-y-4 overflow-y-auto pt-2 pr-1 text-sm">
            {/* Tóm tắt đối tượng bị báo cáo */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3">
                  {selectedReport.listingImageUrl ? (
                    <img
                      src={selectedReport.listingImageUrl}
                      alt={selectedReport.listingTitle || ""}
                      className="h-14 w-14 shrink-0 rounded-xl border border-slate-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-slate-200/70 text-slate-500">
                      {selectedReport.listingId ? (
                        <Package className="h-6 w-6" />
                      ) : (
                        <Store className="h-6 w-6" />
                      )}
                    </div>
                  )}
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <StatusBadge tone="danger">
                        {reportReasonLabel(selectedReport.reason)}
                      </StatusBadge>
                      {selectedReport.listingStatus && (
                        <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                          Tin: {selectedReport.listingStatus}
                        </span>
                      )}
                      {selectedReport.shopStatus && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                            selectedReport.shopStatus === "SUSPENDED"
                              ? "bg-red-100 text-red-700"
                              : "bg-emerald-100 text-emerald-700"
                          }`}
                        >
                          Shop:{" "}
                          {selectedReport.shopStatus === "SUSPENDED"
                            ? "Đang bị khóa"
                            : "Đang hoạt động"}
                        </span>
                      )}
                    </div>
                    <div className="font-bold text-slate-900">
                      {selectedReport.listingTitle ||
                        selectedReport.shopName ||
                        selectedReport.sellerFullName ||
                        "Nội dung bị báo cáo"}
                    </div>
                    <div className="text-xs text-slate-600">
                      {selectedReport.shopName && (
                        <span>
                          Cửa hàng: <strong>{selectedReport.shopName}</strong>
                          {(selectedReport.shopWarningCount ?? 0) > 0
                            ? ` (${selectedReport.shopWarningCount} lần cảnh cáo)`
                            : ""}
                          {" · "}
                        </span>
                      )}
                      {selectedReport.sellerFullName && (
                        <span>
                          Người bán: {selectedReport.sellerFullName}
                          {selectedReport.sellerEmail
                            ? ` (${selectedReport.sellerEmail})`
                            : ""}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 gap-2">
                  {selectedReport.listingId && (
                    <Link
                      href={`/listings/${selectedReport.listingId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Xem tin
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                  {selectedReport.sellerId && selectedReport.shopName && (
                    <Link
                      href={`/shops/${selectedReport.sellerId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      Xem shop
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            </div>

            {/* Thông tin người báo cáo & Nội dung tố cáo */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  Người báo cáo:{" "}
                  <strong className="text-slate-800">
                    {selectedReport.reporterFullName}
                  </strong>{" "}
                  ({selectedReport.reporterEmail})
                </span>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 text-xs leading-5 text-slate-800 whitespace-pre-line">
                {selectedReport.description || "Không có mô tả chi tiết."}
              </div>
            </div>

            {/* Nếu báo cáo đang PENDING -> Khối chọn hướng xử lý */}
            {selectedReport.status === "PENDING" ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
                <div className="text-xs font-bold uppercase tracking-wide text-slate-600">
                  Chọn biện pháp xử lý
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {canHideListing && (
                    <button
                      type="button"
                      onClick={() => selectMode("HIDE_LISTING")}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                        resolutionMode === "HIDE_LISTING"
                          ? "border-red-600 bg-red-50 text-red-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <EyeOff className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div>
                        <div className="text-xs font-bold">
                          Ẩn tin đăng vi phạm
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Ẩn tin khỏi sàn & yêu cầu người bán sửa, gửi thông báo cho 2 bên.
                        </p>
                      </div>
                    </button>
                  )}

                  {canWarnSeller && (
                    <button
                      type="button"
                      onClick={() => selectMode("WARN_SELLER")}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                        resolutionMode === "WARN_SELLER"
                          ? "border-amber-600 bg-amber-50 text-amber-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <div>
                        <div className="text-xs font-bold">
                          Gửi cảnh cáo người bán / shop
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Tăng số lần cảnh cáo của cửa hàng & gửi thông báo nhắc nhở vi phạm.
                        </p>
                      </div>
                    </button>
                  )}

                  {canSuspendShop && (
                    <button
                      type="button"
                      onClick={() => selectMode("SUSPEND_SHOP")}
                      className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                        resolutionMode === "SUSPEND_SHOP"
                          ? "border-red-700 bg-red-50 text-red-950"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                      }`}
                    >
                      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                      <div>
                        <div className="text-xs font-bold">
                          Tạm khóa cửa hàng vi phạm
                        </div>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Khóa gian hàng và ẩn toàn bộ sản phẩm của cửa hàng ngay lập tức.
                        </p>
                      </div>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => selectMode("RESOLVED_OTHER")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      resolutionMode === "RESOLVED_OTHER"
                        ? "border-emerald-600 bg-emerald-50 text-emerald-950"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <div>
                      <div className="text-xs font-bold">
                        Đánh dấu đã xử lý
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        Đóng báo cáo và gửi ghi chú phản hồi cho người báo cáo.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => selectMode("DISMISSED")}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                      resolutionMode === "DISMISSED"
                        ? "border-slate-900 bg-slate-100 text-slate-900"
                        : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                    }`}
                  >
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                    <div>
                      <div className="text-xs font-bold">
                        Từ chối báo cáo (Không vi phạm)
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-80">
                        Không đủ căn cứ xử phạt và phản hồi kết quả tới người báo cáo.
                      </p>
                    </div>
                  </button>
                </div>

                <div className="space-y-1.5 pt-1">
                  <label
                    htmlFor="admin-report-note"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Ghi chú xử lý / Lý do gửi tới các bên liên quan *
                  </label>
                  <Input.TextArea
                    id="admin-report-note"
                    rows={3}
                    maxLength={1000}
                    showCount
                    value={adminNote}
                    onChange={(e) => {
                      setAdminNote(e.target.value);
                      setNoteError("");
                    }}
                    placeholder="Nhập rõ kết quả xác minh hoặc lý do xử lý..."
                  />
                  {noteError && (
                    <p role="alert" className="text-xs text-status-danger-strong">
                      {noteError}
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
                  <Button disabled={submitting} onClick={closeReviewModal}>
                    Đóng
                  </Button>
                  <Button
                    type="primary"
                    danger={
                      resolutionMode === "HIDE_LISTING" ||
                      resolutionMode === "SUSPEND_SHOP"
                    }
                    loading={submitting}
                    onClick={() => void handleSubmitResolution()}
                  >
                    {resolutionMode === "HIDE_LISTING"
                      ? "Ẩn tin & Hoàn tất"
                      : resolutionMode === "WARN_SELLER"
                        ? "Gửi cảnh cáo & Hoàn tất"
                        : resolutionMode === "SUSPEND_SHOP"
                          ? "Khóa cửa hàng & Hoàn tất"
                          : resolutionMode === "DISMISSED"
                            ? "Từ chối báo cáo"
                            : "Xác nhận đã xử lý"}
                  </Button>
                </div>
              </div>
            ) : (
              /* Báo cáo đã được xử lý trước đó */
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    Kết quả xử lý:{" "}
                    {reportActionLabel(selectedReport.actionTaken) ||
                      STATUS_BADGES[selectedReport.status].label}
                  </span>
                  {selectedReport.resolvedAt && (
                    <span className="text-slate-500">
                      {new Date(selectedReport.resolvedAt).toLocaleString("vi-VN")}
                    </span>
                  )}
                </div>
                {selectedReport.resolvedByName && (
                  <p className="text-slate-600">
                    Người xử lý: <strong>{selectedReport.resolvedByName}</strong>
                  </p>
                )}
                <p className="rounded-lg bg-white p-3 text-slate-700">
                  {selectedReport.adminNote || "Không có ghi chú bổ sung."}
                </p>
                <div className="flex justify-end pt-2">
                  <Button onClick={closeReviewModal}>Đóng</Button>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
