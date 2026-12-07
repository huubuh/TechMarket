import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  CircuitBoard,
  Cpu,
  ExternalLink,
  Fan,
  HardDrive,
  HelpCircle,
  ImageIcon,
  Loader2,
  MemoryStick,
  Monitor,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Trash2,
  Zap,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import { Input, Modal, message } from '@/components/ui/antd';
import { useAuthStore } from '@/features/auth/authStore';
import { useAuthModalStore } from '@/features/auth/authModalStore';
import { useCartMutations } from '@/features/cart/hooks/useCart';
import { listingApi } from '@/features/listing/services/listingApi';
import type { ListingCardItem } from '@/features/listing/components/ListingCard';
import { getSpecSummary } from '@/features/listing/utils/listingSearchUtils';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import { formatPrice } from '@/lib/format';
import { pcBuilderApi, type PcBuilderCheckItem } from '../services/pcBuilderApi';
import { printPcBuildQuote } from '../utils/printPcBuildQuote';
import {
  loadActiveBuildBudget,
  loadActiveBuildParts,
  saveActiveBuildBudget,
  saveActiveBuildParts,
  type SelectedPcPartsMap,
} from '../utils/pcBuilderStorage';

interface PartSlot {
  slug: string;
  label: string;
  hint: string;
  icon: typeof Cpu;
}

const PC_SLOTS: PartSlot[] = [
  { slug: 'cpu', label: 'CPU (Bộ vi xử lý)', hint: 'Chọn bộ vi xử lý Intel hoặc AMD', icon: Cpu },
  { slug: 'mainboard', label: 'Mainboard (Bo mạch chủ)', hint: 'Khớp Socket với CPU và chuẩn RAM', icon: CircuitBoard },
  { slug: 'ram', label: 'RAM (Bộ nhớ trong)', hint: 'Khớp DDR4/DDR5 với Mainboard', icon: MemoryStick },
  { slug: 'vga', label: 'VGA (Card đồ họa)', hint: 'Tùy chọn nếu CPU đã có iGPU', icon: Monitor },
  { slug: 'storage', label: 'Ổ cứng (SSD / HDD)', hint: 'Lưu trữ hệ điều hành và dữ liệu', icon: HardDrive },
  { slug: 'psu', label: 'Nguồn máy tính (PSU)', hint: 'Đủ công suất tải CPU + VGA', icon: Zap },
  { slug: 'case-vo-may-tinh', label: 'Vỏ máy tính (Case)', hint: 'Vừa Form Factor Mainboard, chiều dài VGA & tản nhiệt', icon: Box },
  { slug: 'tan-nhiet-cpu', label: 'Tản nhiệt CPU', hint: 'Hỗ trợ Socket CPU và vừa chiều cao Case', icon: Fan },
];

const QUICK_BUDGETS = [
  { label: '12 triệu', value: 12_000_000 },
  { label: '18 triệu', value: 18_000_000 },
  { label: '25 triệu', value: 25_000_000 },
  { label: '35 triệu', value: 35_000_000 },
];

/** Trang Tự Build PC: chọn 8 khe linh kiện (lưu Local Storage), kiểm tra 10 luật tương thích, in PDF và thêm vào giỏ hàng. */
export default function PcBuilderPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const openAuthModal = useAuthModalStore((state) => state.openAuthModal);
  const { addItemsBatch } = useCartMutations();

  const [selectedParts, setSelectedParts] = useState<SelectedPcPartsMap>(() => loadActiveBuildParts());
  const [budgetText, setBudgetText] = useState<string>(() => loadActiveBuildBudget());
  const [pickingSlot, setPickingSlot] = useState<PartSlot | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pickerSort, setPickerSort] = useState<'price_asc' | 'price_desc'>('price_asc');

  // Nạp lại cấu hình từ Local Storage khi được chuyển sang từ thẻ gợi ý của AI Mortal
  useEffect(() => {
    if (searchParams.get('from') !== 'ai') return;
    setSelectedParts(loadActiveBuildParts());
    setBudgetText(loadActiveBuildBudget());
    message.success('Đã nạp cấu hình từ trợ lý AI Mortal — bạn có thể tùy chỉnh từng linh kiện ngay!');
    const next = new URLSearchParams(searchParams);
    next.delete('from');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  // Tự động lưu cấu hình linh kiện đang chọn vào Local Storage mỗi khi thay đổi
  useEffect(() => {
    saveActiveBuildParts(selectedParts);
  }, [selectedParts]);

  // Tự động lưu ngân sách mục tiêu vào Local Storage mỗi khi thay đổi
  useEffect(() => {
    saveActiveBuildBudget(budgetText);
  }, [budgetText]);

  // Trì hoãn từ khóa tìm kiếm 250ms trong modal chọn linh kiện để tránh gọi API liên tục
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(pickerSearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [pickerSearch]);

  const budgetNumber = useMemo(() => {
    const digits = budgetText.replace(/[^\d]/g, '');
    if (!digits) return null;
    const parsed = Number(digits);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  }, [budgetText]);

  const selectedList = useMemo(
    () => PC_SLOTS.map((slot) => ({ slot, item: selectedParts[slot.slug] })).filter((entry) => Boolean(entry.item)),
    [selectedParts],
  );
  const selectedIds = useMemo(() => selectedList.map((entry) => entry.item.id), [selectedList]);
  const clientTotal = useMemo(
    () => selectedList.reduce((sum, entry) => sum + (entry.item.price || 0), 0),
    [selectedList],
  );

  // Gọi API Backend kiểm tra 10 quy tắc tương thích phần cứng theo thời gian thực
  const checkQuery = useQuery({
    queryKey: ['pc-builder', 'check', selectedIds.join(','), budgetNumber ?? 0],
    enabled: selectedIds.length > 0,
    queryFn: async () => {
      const response = await pcBuilderApi.checkBuild(selectedIds, budgetNumber);
      return response.success ? response.data ?? null : null;
    },
  });

  // Tải danh sách linh kiện đang bán thật trên sàn cho khe linh kiện đang mở
  const pickerQuery = useQuery({
    queryKey: ['pc-builder', 'picker', pickingSlot?.slug ?? '', debouncedSearch, pickerSort],
    enabled: Boolean(pickingSlot),
    queryFn: async () => {
      const params = new URLSearchParams({
        categorySlug: pickingSlot!.slug,
        sort: pickerSort,
        size: '20',
        page: '0',
      });
      if (debouncedSearch) params.set('keyword', debouncedSearch);
      const response = await listingApi.getListings<{ content?: ListingCardItem[] }>(params);
      return response.success ? response.data?.content ?? [] : [];
    },
  });

  /** Chọn 1 linh kiện gán vào khe tương ứng và đóng hộp thoại chọn linh kiện. */
  const handleSelectPart = (slotSlug: string, item: ListingCardItem) => {
    setSelectedParts((prev) => ({ ...prev, [slotSlug]: item }));
    setPickingSlot(null);
    setPickerSearch('');
  };

  /** Gỡ bỏ linh kiện đang chọn khỏi khe tương ứng. */
  const handleRemovePart = (slotSlug: string) => {
    setSelectedParts((prev) => {
      const next = { ...prev };
      delete next[slotSlug];
      return next;
    });
  };

  /** Xóa toàn bộ linh kiện và ngân sách đang chọn để dựng lại cấu hình mới. */
  const handleReset = () => {
    setSelectedParts({});
    setBudgetText('');
  };

  /** Thêm toàn bộ linh kiện đã chọn vào giỏ hàng của tài khoản (yêu cầu đăng nhập). */
  const handleAddAllToCart = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    const itemsToAdd = selectedList.map((entry) => ({ listingId: entry.item.id, quantity: 1 }));
    if (itemsToAdd.length === 0) return;

    try {
      const res = await addItemsBatch.mutateAsync(itemsToAdd);
      const data = res.data;
      const okCount = (data?.addedCount ?? 0) + (data?.updatedCount ?? 0);
      if (okCount > 0) {
        message.success(
          data?.skippedCount
            ? `Đã thêm ${okCount} linh kiện vào giỏ (bỏ qua ${data.skippedCount} món không khả dụng).`
            : `Đã thêm trọn bộ ${okCount} linh kiện vào giỏ hàng!`,
        );
        navigate('/cart');
      } else {
        message.warning(data?.skippedReasons?.[0] || 'Không thể thêm linh kiện vào giỏ.');
      }
    } catch (err) {
      message.error(err instanceof Error ? err.message : 'Không thể thêm cấu hình vào giỏ.');
    }
  };

  /** Xuất và mở giao diện in báo giá PDF cho cấu hình PC hiện tại. */
  const handlePrintQuote = () => {
    if (selectedList.length === 0) return;
    printPcBuildQuote({
      rows: selectedList.map((entry) => ({
        slotLabel: entry.slot.label,
        item: entry.item,
      })),
      totalAmount: checkQuery.data?.total ?? clientTotal,
      budget: budgetNumber,
      report: checkQuery.data ?? null,
    });
  };

  const report = checkQuery.data;
  const totalAmount = report?.total ?? clientTotal;
  const overBudget = budgetNumber !== null && totalAmount > budgetNumber;
  const budgetPct = budgetNumber && budgetNumber > 0 ? Math.min(100, (totalAmount / budgetNumber) * 100) : 0;
  const failCount = report?.checks.filter((c) => c.status === 'FAIL').length ?? 0;
  const warnCount = report?.checks.filter((c) => c.status === 'WARN').length ?? 0;

  return (
    <div className="min-h-screen bg-tm-page px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      <div className="marketplace-container space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tự Build PC &amp; Kiểm tra tương thích</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Chọn linh kiện đang bán thật trên sàn — hệ thống tự động lưu tạm trên trình duyệt và đối chiếu 10 quy tắc
              tương thích phần cứng (Socket, chuẩn RAM, iGPU, công suất nguồn PSU, kích thước Case/VGA/Tản nhiệt) theo
              thời gian thực.
            </p>
          </div>
          {selectedList.length > 0 && (
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Tạo bộ mới
              </button>
            </div>
          )}
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Cột trái: 8 khe linh kiện cấu hình */}
          <section
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            aria-label="Danh sách 8 khe linh kiện PC"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Linh kiện cấu hình ({selectedList.length}/{PC_SLOTS.length})
              </h2>
              <span className="text-xs text-slate-500">Dữ liệu kho hàng thật trên TechMarket</span>
            </div>

            <div className="divide-y divide-slate-100">
              {PC_SLOTS.map((slot) => {
                const Icon = slot.icon;
                const chosen = selectedParts[slot.slug];
                const specLine = chosen ? getSpecSummary(chosen.categorySlug, chosen.specifications) : '';

                return (
                  <div
                    key={slot.slug}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${chosen ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                      >
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </div>

                      {chosen ? (
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                            {chosen.primaryImageUrl ? (
                              <img src={chosen.primaryImageUrl} alt={chosen.title} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-slate-300">
                                <ImageIcon className="h-5 w-5" />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                              {slot.label}
                            </p>
                            <Link
                              href={`/listings/${chosen.id}`}
                              className="line-clamp-1 text-sm font-semibold text-slate-900 hover:underline"
                            >
                              {chosen.title}
                            </Link>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                              <span className="font-bold text-slate-900">{formatPrice(chosen.price)}</span>
                              {specLine && (
                                <>
                                  <span aria-hidden="true">•</span>
                                  <span className="truncate">{specLine}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-0 flex-1 py-0.5">
                          <p className="text-sm font-semibold text-slate-800">{slot.label}</p>
                          <p className="text-xs text-slate-500">{slot.hint}</p>
                        </div>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center justify-end gap-1.5">
                      {chosen ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setPickingSlot(slot)}
                            className="h-8 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            Đổi
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemovePart(slot.slug)}
                            aria-label={`Gỡ ${slot.label}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setPickingSlot(slot)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Chọn linh kiện
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cột phải: Tổng chi phí dự kiến, 2 nút hành động & Kiểm tra tương thích (10 luật) */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {/* Tổng chi phí dự kiến & Ngân sách */}
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Tổng chi phí dự kiến</p>
                <p className={`mt-1 text-2xl font-bold tabular-nums ${overBudget ? 'text-rose-600' : 'text-slate-900'}`}>
                  {formatPrice(totalAmount)}
                </p>
                {budgetNumber && (
                  <div className="mt-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{overBudget ? 'Vượt ngân sách' : 'Trong ngân sách'}</span>
                      <span className="font-medium">{formatPrice(budgetNumber)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full transition-all ${overBudget ? 'bg-rose-600' : 'bg-slate-900'}`}
                        style={{ width: `${budgetPct}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <label htmlFor="pc-builder-budget" className="text-xs font-semibold text-slate-700">
                  Ngân sách mục tiêu (VNĐ — không bắt buộc)
                </label>
                <Input
                  id="pc-builder-budget"
                  placeholder="VD: 20000000"
                  value={budgetText}
                  onChange={(event) => setBudgetText(event.target.value.replace(/[^\d]/g, ''))}
                />
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_BUDGETS.map((preset) => (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => setBudgetText(String(preset.value))}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${budgetNumber === preset.value
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* 2 nút hành động chính: Thêm cả bộ vào giỏ hàng + In / Xuất PDF báo giá PC */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={selectedList.length === 0 || addItemsBatch.isPending}
                  onClick={() => void handleAddAllToCart()}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
                >
                  {addItemsBatch.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <ShoppingCart className="h-4 w-4" aria-hidden="true" />
                  )}
                  Thêm cả bộ vào giỏ hàng
                </button>
                <button
                  type="button"
                  disabled={selectedList.length === 0}
                  onClick={handlePrintQuote}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  In / Xuất PDF báo giá PC
                </button>
              </div>
            </div>

            {/* Kiểm tra tương thích (10 luật) */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">Kiểm tra tương thích (10 luật)</h2>
                {checkQuery.isFetching && <Loader2 className="h-4 w-4 animate-spin text-slate-500" />}
              </div>

              {selectedList.length === 0 ? (
                <p className="mt-3 text-xs leading-5 text-slate-500">
                  Hãy chọn ít nhất 2 linh kiện (ví dụ CPU và Mainboard) để hệ thống kiểm tra tự động độ tương thích.
                </p>
              ) : report ? (
                <div className="mt-3 space-y-3">
                  <div
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${report.compatible ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-800'
                      }`}
                  >
                    {report.compatible ? (
                      <>
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Tương thích tốt{warnCount > 0 ? ` (${warnCount} lưu ý)` : ''}</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Phát hiện {failCount} xung đột phần cứng cần xử lý</span>
                      </>
                    )}
                  </div>

                  {report.checks.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      Chọn thêm Mainboard, RAM, Nguồn hoặc Case để chạy đầy đủ các quy tắc kiểm tra.
                    </p>
                  ) : (
                    <ul className="space-y-2">
                      {report.checks.map((check, idx) => (
                        <CheckRow key={`${check.rule}-${idx}`} check={check} />
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>
          </aside>
        </div>
      </div>

      {/* Hộp thoại tìm và chọn linh kiện đang bán cho khe đang mở */}
      {pickingSlot && (
        <Modal
          open
          centered
          width={720}
          onCancel={() => {
            setPickingSlot(null);
            setPickerSearch('');
          }}
          title={
            <div>
              <h2 className="text-base font-bold text-slate-900">Chọn {pickingSlot.label}</h2>
              <p className="text-xs font-normal text-slate-500">{pickingSlot.hint}</p>
            </div>
          }
          footer={null}
          styles={{ body: { maxHeight: '72vh', overflowY: 'auto' } }}
        >
          <div className="space-y-4 pt-2">
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  autoFocus
                  value={pickerSearch}
                  onChange={(event) => setPickerSearch(event.target.value)}
                  placeholder={`Tìm theo tên ${pickingSlot.label.split(' ')[0]}...`}
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-slate-900"
                />
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setPickerSort('price_asc')}
                  className={`rounded-lg px-3 py-1.5 ${pickerSort === 'price_asc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                >
                  Giá thấp → cao
                </button>
                <button
                  type="button"
                  onClick={() => setPickerSort('price_desc')}
                  className={`rounded-lg px-3 py-1.5 ${pickerSort === 'price_desc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500'
                    }`}
                >
                  Giá cao → thấp
                </button>
              </div>
            </div>

            {pickerQuery.isPending ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Đang tải linh kiện đang bán...
              </div>
            ) : (pickerQuery.data?.length ?? 0) === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-slate-50 py-10 text-center text-sm text-slate-500">
                Chưa có sản phẩm phù hợp trong danh mục này.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {pickerQuery.data!.map((item) => {
                  const isCurrent = selectedParts[pickingSlot.slug]?.id === item.id;
                  const specs = getSpecSummary(item.categorySlug, item.specifications);
                  const cond = conditionLabel(item.itemCondition);
                  return (
                    <li key={item.id} className="flex items-center gap-3.5 p-3 hover:bg-slate-50">
                      <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white">
                        {item.primaryImageUrl ? (
                          <img src={item.primaryImageUrl} alt={item.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-slate-300">
                            <ImageIcon className="h-5 w-5" />
                          </div>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-semibold text-slate-900">{item.title}</p>
                        {specs && <p className="mt-0.5 truncate text-xs text-slate-500">{specs}</p>}
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-bold text-slate-900">{formatPrice(item.price)}</span>
                          {cond && (
                            <>
                              <span>•</span>
                              <span>{cond}</span>
                            </>
                          )}
                          {item.city && (
                            <>
                              <span>•</span>
                              <span>{item.city}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleSelectPart(pickingSlot.slug, item)}
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${isCurrent
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                      >
                        {isCurrent ? 'Đang chọn' : 'Chọn'}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

/** Hiển thị 1 dòng kết quả kiểm tra quy tắc tương thích phần cứng (PASS / FAIL / WARN / UNKNOWN). */
function CheckRow({ check }: { check: PcBuilderCheckItem }) {
  const icon =
    check.status === 'PASS' ? (
      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
    ) : check.status === 'FAIL' ? (
      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
    ) : check.status === 'WARN' ? (
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
    ) : (
      <HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
    );

  return (
    <li className="flex items-start gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs leading-5">
      {icon}
      <div className="min-w-0 flex-1">
        <span className="mr-1.5 font-mono text-[11px] font-bold text-slate-500">{check.rule}</span>
        <span className={check.status === 'FAIL' ? 'font-medium text-rose-800' : 'text-slate-700'}>
          {check.message}
        </span>
      </div>
    </li>
  );
}
