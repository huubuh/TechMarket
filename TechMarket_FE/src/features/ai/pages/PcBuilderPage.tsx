import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import Link from '@/components/ui/Link';
import { Input, Modal } from '@/components/ui/antd';
import { listingApi } from '@/features/listing/services/listingApi';
import type { ListingCardItem } from '@/features/listing/components/ListingCard';
import { getSpecSummary } from '@/features/listing/utils/listingSearchUtils';
import { conditionLabel } from '@/features/listing/config/listingFormConfig';
import { formatPrice } from '@/lib/format';
import { pcBuilderApi, type PcBuilderCheckItem } from '../services/pcBuilderApi';
import { printPcBuildQuote } from '../utils/printPcBuildQuote';

const STORAGE_KEY = 'techmarket:pc-builder-slots-v1';
const COMMUNITY_DRAFT_KEY = 'techmarket:community-ai-draft';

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

type SelectedPartsMap = Record<string, ListingCardItem>;

function loadSavedParts(): SelectedPartsMap {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SelectedPartsMap) : {};
  } catch {
    return {};
  }
}

export default function PcBuilderPage() {
  const navigate = useNavigate();
  const [selectedParts, setSelectedParts] = useState<SelectedPartsMap>(() => loadSavedParts());
  const [budgetText, setBudgetText] = useState<string>('');
  const [pickingSlot, setPickingSlot] = useState<PartSlot | null>(null);
  const [pickerSearch, setPickerSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [pickerSort, setPickerSort] = useState<'price_asc' | 'price_desc'>('price_asc');

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedParts));
    } catch {
      // Ignore storage errors
    }
  }, [selectedParts]);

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

  // Gọi bộ kiểm tra 10 quy tắc tương thích thực tế ở Backend
  const checkQuery = useQuery({
    queryKey: ['pc-builder', 'check', selectedIds.join(','), budgetNumber ?? 0],
    enabled: selectedIds.length > 0,
    queryFn: async () => {
      const response = await pcBuilderApi.checkBuild(selectedIds, budgetNumber);
      return response.success ? response.data ?? null : null;
    },
  });

  // Tìm linh kiện thật trên sàn cho khe đang mở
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

  const handleSelectPart = (slotSlug: string, item: ListingCardItem) => {
    setSelectedParts((prev) => ({ ...prev, [slotSlug]: item }));
    setPickingSlot(null);
    setPickerSearch('');
  };

  const handleRemovePart = (slotSlug: string) => {
    setSelectedParts((prev) => {
      const next = { ...prev };
      delete next[slotSlug];
      return next;
    });
  };

  const handleReset = () => {
    setSelectedParts({});
    setBudgetText('');
  };

  const handleAskAiComplete = () => {
    const pickedText = selectedList
      .map((entry) => `${entry.slot.label.split(' ')[0]}: ${entry.item.title} (${formatPrice(entry.item.price)})`)
      .join(', ');
    const missingSlots = PC_SLOTS.filter((slot) => !selectedParts[slot.slug]).map((s) => s.label.split(' ')[0]);
    const budgetPart = budgetNumber ? ` với tổng ngân sách ${formatPrice(budgetNumber)}` : '';
    const prompt =
      selectedList.length === 0
        ? `Tư vấn giúp mình build 1 dàn PC tối ưu${budgetPart}`
        : missingSlots.length > 0
          ? `Mình đã chọn ${pickedText}. Hãy tư vấn giúp mình chọn nốt ${missingSlots.join(', ')} tương thích tốt nhất${budgetPart}.`
          : `Mình tự chọn cấu hình gồm ${pickedText} (tổng ${formatPrice(clientTotal)}). Cấu hình này có hợp lý và tối ưu chưa?`;

    window.dispatchEvent(new CustomEvent('techmarket:open-ai-assistant', { detail: { prompt } }));
  };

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

  const handleShareToCommunity = () => {
    if (selectedList.length === 0) return;
    const total = checkQuery.data?.total ?? clientTotal;
    const title = `Nhờ góp ý cấu hình tự build ${selectedList.length} món tầm ${formatPrice(total)}`;
    const lines: string[] = [
      `Mình vừa tự lên cấu hình trên trang Build PC TechMarket${budgetNumber ? ` (ngân sách ${formatPrice(budgetNumber)})` : ''}:`,
      '',
      ...selectedList.map(
        (entry, idx) =>
          `${idx + 1}. [${entry.slot.label.split(' ')[0]}] ${entry.item.title} — ${formatPrice(entry.item.price)}`,
      ),
      '',
      `Tổng chi phí: ${formatPrice(total)}.`,
    ];

    const checks = checkQuery.data?.checks ?? [];
    const issueChecks = checks.filter((c) => c.status === 'FAIL' || c.status === 'WARN');
    if (issueChecks.length > 0) {
      lines.push('', 'Lưu ý kiểm tra tương thích:', ...issueChecks.map((c) => `- [${c.rule}] ${c.message}`));
    }
    lines.push('', 'Mọi người xem giúp mình cấu hình này đã ổn chưa nhé!');

    const first = selectedList[0]?.item;
    try {
      sessionStorage.setItem(
        COMMUNITY_DRAFT_KEY,
        JSON.stringify({
          channelCategory: 'BUILD_PC',
          title,
          content: lines.join('\n'),
          linkedListing: first
            ? {
                id: first.id,
                title: first.title,
                price: first.price,
                imageUrl: first.primaryImageUrl ?? null,
                condition: first.itemCondition ?? null,
                status: 'ACTIVE',
                city: first.city ?? null,
                categoryName: first.categoryName ?? null,
              }
            : null,
        }),
      );
    } catch {
      // Ignore storage error
    }
    navigate('/community?compose=ai-build');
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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tự Build PC & Kiểm tra tương thích</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Chọn linh kiện đang bán thật trên sàn — hệ thống tự động đối chiếu 10 quy tắc tương thích phần cứng
              (Socket, chuẩn RAM, iGPU, công suất nguồn PSU, kích thước Case/VGA/Tản nhiệt) theo thời gian thực.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleAskAiComplete}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-ai-border bg-ai-button px-4 text-sm font-semibold text-ai-accent transition hover:bg-ai-button-hover"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Nhờ AI Mortal tư vấn
            </button>
            {selectedList.length > 0 && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                Làm mới
              </button>
            )}
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          {/* Left: 8 Component Slots */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white" aria-label="Danh sách 8 khe linh kiện PC">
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
                  <div key={slot.slug} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          chosen ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600'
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
                          <Link
                            href={`/listings/${chosen.id}`}
                            title="Mở trang sản phẩm"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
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

          {/* Right: Budget & Live Compatibility Report */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {/* Summary & Budget Card */}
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
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        budgetNumber === preset.value
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>

              {report?.recommendedPsuWattage && (
                <div className="flex items-center justify-between rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                    <Zap className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    Nguồn khuyến nghị tối thiểu
                  </span>
                  <span className="font-bold text-slate-900">{report.recommendedPsuWattage}W</span>
                </div>
              )}

              <div className="space-y-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  disabled={selectedList.length === 0}
                  onClick={handlePrintQuote}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 disabled:opacity-40"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  In / Xuất PDF báo giá PC
                </button>
                <button
                  type="button"
                  disabled={selectedList.length === 0}
                  onClick={handleShareToCommunity}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-40"
                >
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                  Chia sẻ cấu hình lên Cộng đồng
                </button>
                <button
                  type="button"
                  onClick={handleAskAiComplete}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-ai-border bg-ai-button px-4 py-2.5 text-sm font-semibold text-ai-accent transition hover:bg-ai-button-hover"
                >
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  {selectedList.length === 0 ? 'Nhờ AI gợi ý từ đầu' : 'Nhờ AI điền nốt / tối ưu'}
                </button>
              </div>
            </div>

            {/* Live Compatibility Checker Card */}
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
                    className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                      report.compatible
                        ? 'bg-emerald-50 text-emerald-800'
                        : 'bg-rose-50 text-rose-800'
                    }`}
                  >
                    {report.compatible ? (
                      <>
                        <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          Tương thích tốt{warnCount > 0 ? ` (${warnCount} lưu ý)` : ''}
                        </span>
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

      {/* Part Picker Modal */}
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
                  className={`rounded-lg px-3 py-1.5 ${
                    pickerSort === 'price_asc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Giá thấp → cao
                </button>
                <button
                  type="button"
                  onClick={() => setPickerSort('price_desc')}
                  className={`rounded-lg px-3 py-1.5 ${
                    pickerSort === 'price_desc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500'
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
                        className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                          isCurrent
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
