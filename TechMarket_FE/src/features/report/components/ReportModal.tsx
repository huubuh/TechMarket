import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Package,
  ShieldAlert,
  Store,
} from 'lucide-react';
import { Button, Input, Modal } from '@/components/ui/antd';
import Link from '@/components/ui/Link';
import { apiRequest } from '@/services/axiosClient';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore } from '@/features/auth/authModalStore';
import { REPORT_REASON_OPTIONS } from '@/features/listing/config/reportReasonConfig';

export interface ReportModalTarget {
  type: 'listing' | 'shop';
  listingId?: string;
  sellerId?: string;
  title: string;
  subtitle?: string;
  imageUrl?: string | null;
}

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  target: ReportModalTarget;
}

export default function ReportModal({ open, onClose, target }: ReportModalProps) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const queryClient = useQueryClient();

  const [reason, setReason] = useState(REPORT_REASON_OPTIONS[0].value);
  const [description, setDescription] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!open) return;
    setReason(REPORT_REASON_OPTIONS[0].value);
    setDescription('');
    setErrorMsg(null);
    setSubmitted(false);
  }, [open, target.listingId, target.sellerId]);

  const selectedReason =
    REPORT_REASON_OPTIONS.find((opt) => opt.value === reason) ??
    REPORT_REASON_OPTIONS[0];

  const reportMutation = useMutation({
    mutationFn: (payload: {
      listingId?: string;
      sellerId?: string;
      reason: string;
      description: string;
    }) =>
      apiRequest({
        url: '/reports',
        method: 'POST',
        data: payload,
      }),
    onSuccess: async () => {
      setSubmitted(true);
      setErrorMsg(null);
      await queryClient.invalidateQueries({ queryKey: ['my-reports'] });
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Không thể gửi báo cáo lúc này. Vui lòng thử lại.',
      );
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = description.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Vui lòng mô tả chi tiết tối thiểu 10 ký tự để Ban Quản Trị dễ xác minh.');
      return;
    }
    setErrorMsg(null);
    reportMutation.mutate({
      ...(target.listingId ? { listingId: target.listingId } : {}),
      ...(target.sellerId ? { sellerId: target.sellerId } : {}),
      reason,
      description: trimmed,
    });
  };

  const handleClose = () => {
    if (reportMutation.isPending) return;
    onClose();
  };

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      footer={null}
      width={560}
      centered
      title={
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <Flag className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {target.type === 'shop' ? 'Báo cáo cửa hàng vi phạm' : 'Báo cáo tin đăng vi phạm'}
            </h2>
            <p className="text-xs font-normal text-slate-500">
              Báo cáo của bạn được bảo mật và xử lý trực tiếp bởi Ban Quản Trị.
            </p>
          </div>
        </div>
      }
    >
      {submitted ? (
        <div className="space-y-4 py-4 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-slate-900">
              Đã tiếp nhận báo cáo của bạn
            </h3>
            <p className="mx-auto max-w-sm text-xs leading-5 text-slate-600">
              Cảm ơn bạn đã chung tay giữ môi trường mua bán an toàn. Ban Quản Trị sẽ xem xét và gửi thông báo ngay khi có kết quả xử lý.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            <Button onClick={handleClose}>Đóng</Button>
            <Link
              href="/my/reports"
              onClick={handleClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Theo dõi báo cáo của tôi
            </Link>
          </div>
        </div>
      ) : !isAuthenticated ? (
        <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
          Vui lòng{' '}
          <button
            type="button"
            onClick={() => {
              onClose();
              openAuthModal();
            }}
            className="font-semibold text-slate-900 underline underline-offset-2"
          >
            đăng nhập
          </button>{' '}
          để gửi báo cáo và theo dõi kết quả xử lý.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {/* Đối tượng đang báo cáo */}
          <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3">
            {target.imageUrl ? (
              <img
                src={target.imageUrl}
                alt={target.title}
                className={`h-11 w-11 shrink-0 border border-slate-200 object-cover ${
                  target.type === 'shop' ? 'rounded-full' : 'rounded-lg'
                }`}
              />
            ) : (
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-slate-200/70 text-slate-500">
                {target.type === 'shop' ? (
                  <Store className="h-5 w-5" />
                ) : (
                  <Package className="h-5 w-5" />
                )}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                {target.type === 'shop' ? 'Cửa hàng bị báo cáo' : 'Tin đăng bị báo cáo'}
              </div>
              <div className="truncate text-sm font-semibold text-slate-900">
                {target.title}
              </div>
              {target.subtitle && (
                <div className="truncate text-xs text-slate-500">{target.subtitle}</div>
              )}
            </div>
          </div>

          {/* Chọn lý do dạng thẻ trực quan */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
              1. Chọn lý do báo cáo *
            </label>
            <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {REPORT_REASON_OPTIONS.map((option) => {
                const selected = option.value === reason;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => {
                      setReason(option.value);
                      setErrorMsg(null);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white shadow-sm'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{option.label}</div>
                    <p
                      className={`mt-1 line-clamp-2 text-[11px] leading-4 ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {option.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gợi ý mô tả nhanh + ô nhập chi tiết */}
          <div className="space-y-2">
            <label
              htmlFor="user-report-description"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              2. Mô tả chi tiết vấn đề *
            </label>

            <div className="flex flex-wrap gap-1.5">
              {selectedReason.quickTemplates.map((tpl) => (
                <button
                  key={tpl}
                  type="button"
                  onClick={() => {
                    setDescription(tpl);
                    setErrorMsg(null);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-left text-[11px] text-slate-700 transition hover:border-slate-400 hover:bg-slate-100"
                >
                  + {tpl}
                </button>
              ))}
            </div>

            <Input.TextArea
              id="user-report-description"
              rows={4}
              maxLength={1000}
              showCount
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                setErrorMsg(null);
              }}
              placeholder="Mô tả cụ thể dấu hiệu vi phạm (tối thiểu 10 ký tự) để Ban Quản Trị xử lý nhanh hơn..."
            />
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
            <Button
              htmlType="button"
              disabled={reportMutation.isPending}
              onClick={handleClose}
            >
              Hủy
            </Button>
            <Button
              danger
              type="primary"
              htmlType="submit"
              loading={reportMutation.isPending}
            >
              {reportMutation.isPending ? 'Đang gửi...' : 'Gửi báo cáo vi phạm'}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
