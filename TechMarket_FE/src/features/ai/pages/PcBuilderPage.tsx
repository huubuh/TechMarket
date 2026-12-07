import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Box,
  CircuitBoard,
  Cpu,
  ExternalLink,
  Fan,
  Filter,
  HardDrive,
  ImageIcon,
  Loader2,
  MemoryStick,
  Minus,
  Monitor,
  Plus,
  Printer,
  RotateCcw,
  Search,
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
import { printPcBuildQuote } from '../utils/printPcBuildQuote';
import {
  getSelectedPartQuantity,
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

/** Thứ tự kích thước chuẩn bo mạch chủ để so sánh độ vừa vặn với vỏ Case. */
const FORM_FACTOR_RANK: Record<string, number> = {
  MINIITX: 1,
  MICROATX: 2,
  MATX: 2,
  ATX: 3,
  EATX: 4,
};

/** Chuẩn hóa chuỗi thông số (bỏ dấu cách, dấu gạch, viết hoa) để so sánh chính xác như "LGA 1700" == "LGA1700". */
function normalizeSpecText(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[\s\-_]+/g, '').toUpperCase();
}

/** Đọc 1 trường thông số dạng chữ từ object specifications của sản phẩm. */
function readSpecText(specs: Record<string, unknown> | undefined, key: string): string {
  const val = specs?.[key];
  return val === null || val === undefined ? '' : String(val).trim();
}

/** Đọc 1 trường thông số dạng số (như TDP, chiều dài VGA, công suất PSU) từ object specifications. */
function readSpecNumber(specs: Record<string, unknown> | undefined, key: string): number | null {
  const val = specs?.[key];
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string') {
    const parsed = parseFloat(val.replace(/[^\d.]/g, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

/** Kiểm tra vỏ Case có chứa vừa chuẩn kích thước (Form Factor) của Mainboard hay không. */
function caseFitsMainboard(caseFormFactor: string, boardFormFactor: string): boolean {
  const caseRank = FORM_FACTOR_RANK[normalizeSpecText(caseFormFactor)];
  const boardRank = FORM_FACTOR_RANK[normalizeSpecText(boardFormFactor)];
  if (!caseRank || !boardRank) return true;
  return caseRank >= boardRank;
}

/** Lọc danh sách linh kiện trong hộp thoại chỉ giữ các món tương thích với cấu hình người dùng đã chọn. */
function filterCompatibleParts(
  slotSlug: string,
  candidates: ListingCardItem[],
  selectedParts: SelectedPcPartsMap,
): { items: ListingCardItem[]; reasons: string[] } {
  const cpu = selectedParts.cpu;
  const mainboard = selectedParts.mainboard;
  const ram = selectedParts.ram;
  const vga = selectedParts.vga;
  const pcCase = selectedParts['case-vo-may-tinh'];
  const cooler = selectedParts['tan-nhiet-cpu'];

  const reasons: string[] = [];
  let filtered = candidates;

  if (slotSlug === 'mainboard') {
    // Khớp Socket với CPU đã chọn
    const cpuSocket = readSpecText(cpu?.specifications, 'socket');
    if (cpuSocket) {
      reasons.push(`Socket ${cpuSocket}`);
      const target = normalizeSpecText(cpuSocket);
      filtered = filtered.filter((item) => {
        const s = normalizeSpecText(readSpecText(item.specifications, 'socket'));
        return !s || s === target;
      });
    }
    // Khớp chuẩn RAM (DDR4/DDR5) với RAM đã chọn
    const ramType = readSpecText(ram?.specifications, 'type');
    if (ramType) {
      reasons.push(`RAM ${ramType}`);
      const target = normalizeSpecText(ramType);
      filtered = filtered.filter((item) => {
        const s = normalizeSpecText(readSpecText(item.specifications, 'ram_type'));
        return !s || s === target;
      });
    }
    // Vừa chuẩn kích thước Form Factor với vỏ Case đã chọn
    const caseFF = readSpecText(pcCase?.specifications, 'form_factor');
    if (caseFF) {
      reasons.push(`Vừa Case ${caseFF}`);
      filtered = filtered.filter((item) => {
        const boardFF = readSpecText(item.specifications, 'form_factor');
        return !boardFF || caseFitsMainboard(caseFF, boardFF);
      });
    }
  } else if (slotSlug === 'cpu') {
    // Khớp Socket với Mainboard đã chọn
    const boardSocket = readSpecText(mainboard?.specifications, 'socket');
    if (boardSocket) {
      reasons.push(`Socket ${boardSocket}`);
      const target = normalizeSpecText(boardSocket);
      filtered = filtered.filter((item) => {
        const s = normalizeSpecText(readSpecText(item.specifications, 'socket'));
        return !s || s === target;
      });
    }
    // Khớp Socket hỗ trợ của tản nhiệt CPU đã chọn
    const coolerSockets = readSpecText(cooler?.specifications, 'socket_support');
    if (coolerSockets) {
      reasons.push(`Khớp tản nhiệt`);
      const normalizedSupport = normalizeSpecText(coolerSockets);
      filtered = filtered.filter((item) => {
        const s = normalizeSpecText(readSpecText(item.specifications, 'socket'));
        return !s || normalizedSupport.includes(s);
      });
    }
  } else if (slotSlug === 'ram') {
    // Khớp chuẩn DDR4/DDR5 với Mainboard đã chọn
    const boardRamType = readSpecText(mainboard?.specifications, 'ram_type');
    if (boardRamType) {
      reasons.push(`Chuẩn ${boardRamType}`);
      const target = normalizeSpecText(boardRamType);
      filtered = filtered.filter((item) => {
        const s = normalizeSpecText(readSpecText(item.specifications, 'type'));
        return !s || s === target;
      });
    }
  } else if (slotSlug === 'vga') {
    // Chiều dài VGA không vượt quá giới hạn vỏ Case đã chọn
    const maxGpuLen = readSpecNumber(pcCase?.specifications, 'max_gpu_length');
    if (maxGpuLen) {
      reasons.push(`Dài ≤ ${maxGpuLen}mm`);
      filtered = filtered.filter((item) => {
        const len = readSpecNumber(item.specifications, 'length_mm');
        return len === null || len <= maxGpuLen;
      });
    }
  } else if (slotSlug === 'psu') {
    // Công suất nguồn đủ gánh tổng TDP của CPU + VGA đã chọn
    const cpuTdp = readSpecNumber(cpu?.specifications, 'tdp') ?? 0;
    const vgaTdp = readSpecNumber(vga?.specifications, 'tdp') ?? 0;
    if (cpuTdp > 0 || vgaTdp > 0) {
      const minWatt = Math.ceil(((cpuTdp + vgaTdp) * 1.3 + 100) / 50) * 50;
      reasons.push(`Công suất ≥ ${minWatt}W`);
      filtered = filtered.filter((item) => {
        const watt = readSpecNumber(item.specifications, 'wattage');
        return watt === null || watt >= minWatt;
      });
    }
  } else if (slotSlug === 'case-vo-may-tinh') {
    // Chứa vừa Mainboard, VGA và chiều cao Tản nhiệt đã chọn
    const boardFF = readSpecText(mainboard?.specifications, 'form_factor');
    if (boardFF) {
      reasons.push(`Lắp vừa Main ${boardFF}`);
      filtered = filtered.filter((item) => {
        const caseFF = readSpecText(item.specifications, 'form_factor');
        return !caseFF || caseFitsMainboard(caseFF, boardFF);
      });
    }
    const gpuLen = readSpecNumber(vga?.specifications, 'length_mm');
    if (gpuLen) {
      reasons.push(`Hỗ trợ VGA ≥ ${gpuLen}mm`);
      filtered = filtered.filter((item) => {
        const maxLen = readSpecNumber(item.specifications, 'max_gpu_length');
        return maxLen === null || maxLen >= gpuLen;
      });
    }
    const coolerHeight = readSpecNumber(cooler?.specifications, 'height_mm');
    if (coolerHeight) {
      reasons.push(`Hỗ trợ tản ≥ ${coolerHeight}mm`);
      filtered = filtered.filter((item) => {
        const maxH = readSpecNumber(item.specifications, 'max_cpu_cooler_height');
        return maxH === null || maxH >= coolerHeight;
      });
    }
  } else if (slotSlug === 'tan-nhiet-cpu') {
    // Hỗ trợ Socket của CPU/Mainboard và vừa chiều cao vỏ Case
    const activeSocket =
      readSpecText(cpu?.specifications, 'socket') || readSpecText(mainboard?.specifications, 'socket');
    if (activeSocket) {
      reasons.push(`Hỗ trợ Socket ${activeSocket}`);
      const target = normalizeSpecText(activeSocket);
      filtered = filtered.filter((item) => {
        const support = normalizeSpecText(readSpecText(item.specifications, 'socket_support'));
        return !support || support.includes(target);
      });
    }
    const maxCoolerH = readSpecNumber(pcCase?.specifications, 'max_cpu_cooler_height');
    if (maxCoolerH) {
      reasons.push(`Cao ≤ ${maxCoolerH}mm`);
      filtered = filtered.filter((item) => {
        const h = readSpecNumber(item.specifications, 'height_mm');
        return h === null || h <= maxCoolerH;
      });
    }
  }

  return { items: filtered, reasons };
}

/** Trang Tự Build PC: chọn 8 khe linh kiện (tự lọc tương thích, chọn số lượng, lưu Local Storage), in PDF và thêm vào giỏ hàng. */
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
  const [onlyCompatible, setOnlyCompatible] = useState(true);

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

  // Tự động lưu cấu hình linh kiện và số lượng vào Local Storage mỗi khi thay đổi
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
    () =>
      PC_SLOTS.map((slot) => {
        const item = selectedParts[slot.slug];
        return item ? { slot, item, quantity: getSelectedPartQuantity(item) } : null;
      }).filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)),
    [selectedParts],
  );

  const totalAmount = useMemo(
    () => selectedList.reduce((sum, entry) => sum + (entry.item.price || 0) * entry.quantity, 0),
    [selectedList],
  );

  const totalUnits = useMemo(
    () => selectedList.reduce((sum, entry) => sum + entry.quantity, 0),
    [selectedList],
  );

  // Tải danh sách linh kiện đang bán thật trên sàn theo đúng tham số search, sortBy và sortDirection của Backend
  const pickerQuery = useQuery({
    queryKey: ['pc-builder', 'picker', pickingSlot?.slug ?? '', debouncedSearch, pickerSort],
    enabled: Boolean(pickingSlot),
    queryFn: async () => {
      const params = new URLSearchParams({
        categorySlug: pickingSlot!.slug,
        sortBy: 'price',
        sortDirection: pickerSort === 'price_asc' ? 'ASC' : 'DESC',
        size: '50',
        page: '0',
      });
      if (debouncedSearch) params.set('search', debouncedSearch);
      const response = await listingApi.getListings<{ content?: ListingCardItem[] }>(params);
      return response.success ? response.data?.content ?? [] : [];
    },
  });

  // Lọc tương thích theo các linh kiện đã chọn và đảm bảo sắp xếp giá chuẩn xác
  const pickerView = useMemo(() => {
    const rawItems = pickerQuery.data ?? [];
    if (!pickingSlot) return { items: [], reasons: [], hiddenCount: 0 };

    const compat = filterCompatibleParts(pickingSlot.slug, rawItems, selectedParts);
    const list = onlyCompatible ? compat.items : rawItems;
    const sorted = [...list].sort((a, b) =>
      pickerSort === 'price_asc' ? (a.price || 0) - (b.price || 0) : (b.price || 0) - (a.price || 0),
    );
    return {
      items: sorted,
      reasons: compat.reasons,
      hiddenCount: Math.max(0, rawItems.length - compat.items.length),
    };
  }, [pickerQuery.data, pickingSlot, selectedParts, onlyCompatible, pickerSort]);

  /** Mở hộp thoại chọn hoặc đổi linh kiện cho 1 khe cụ thể và bật sẵn lọc tương thích. */
  const handleOpenPicker = (slot: PartSlot) => {
    setPickingSlot(slot);
    setPickerSearch('');
    setDebouncedSearch('');
    setOnlyCompatible(true);
  };

  /** Chọn 1 linh kiện gán vào khe tương ứng với số lượng mặc định là 1 và đóng hộp thoại. */
  const handleSelectPart = (slotSlug: string, item: ListingCardItem) => {
    setSelectedParts((prev) => ({
      ...prev,
      [slotSlug]: { ...item, buildQuantity: 1 },
    }));
    setPickingSlot(null);
    setPickerSearch('');
  };

  /** Tăng hoặc giảm số lượng cho 1 linh kiện đã chọn (giới hạn từ 1 đến tồn kho hiện có). */
  const handleChangeQuantity = (slotSlug: string, delta: number) => {
    setSelectedParts((prev) => {
      const current = prev[slotSlug];
      if (!current) return prev;
      const currentQty = getSelectedPartQuantity(current);
      const maxStock = current.quantity && current.quantity > 0 ? current.quantity : 10;
      const nextQty = Math.max(1, Math.min(maxStock, currentQty + delta));
      if (nextQty === currentQty) return prev;
      return {
        ...prev,
        [slotSlug]: { ...current, buildQuantity: nextQty },
      };
    });
  };

  /** Gỡ bỏ linh kiện đang chọn khỏi khe tương ứng. */
  const handleRemovePart = (slotSlug: string) => {
    setSelectedParts((prev) => {
      const next = { ...prev };
      delete next[slotSlug];
      return next;
    });
  };

  /** Xóa toàn bộ linh kiện và ngân sách đang chọn trong state lẫn Local Storage để dựng cấu hình mới. */
  const handleReset = () => {
    setSelectedParts({});
    setBudgetText('');
    saveActiveBuildParts({});
    saveActiveBuildBudget('');
  };

  /** Thêm toàn bộ linh kiện kèm số lượng đã chọn vào giỏ hàng, thành công sẽ tự reset bộ đang dựng. */
  const handleAddAllToCart = async () => {
    if (!isAuthenticated) {
      openAuthModal();
      return;
    }
    const itemsToAdd = selectedList.map((entry) => ({
      listingId: entry.item.id,
      quantity: entry.quantity,
    }));
    if (itemsToAdd.length === 0) return;

    try {
      const res = await addItemsBatch.mutateAsync(itemsToAdd);
      const data = res.data;
      const okCount = (data?.addedCount ?? 0) + (data?.updatedCount ?? 0);
      if (okCount > 0) {
        handleReset();
        message.success(
          data?.skippedCount
            ? `Đã thêm ${okCount} hạng mục vào giỏ (bỏ qua ${data.skippedCount} món không khả dụng).`
            : `Đã thêm trọn bộ ${totalUnits} sản phẩm vào giỏ hàng!`,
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
        quantity: entry.quantity,
      })),
      totalAmount,
      budget: budgetNumber,
    });
  };

  const overBudget = budgetNumber !== null && totalAmount > budgetNumber;
  const budgetPct = budgetNumber && budgetNumber > 0 ? Math.min(100, (totalAmount / budgetNumber) * 100) : 0;

  return (
    <div className="min-h-screen bg-tm-page px-4 py-6 text-slate-900 sm:px-6 lg:py-8">
      <div className="marketplace-container space-y-6">
        {/* Header */}
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Tự Build PC thông minh</h1>
            <p className="max-w-2xl text-sm leading-6 text-slate-500">
              Chọn linh kiện đang bán thật trên sàn — hệ thống tự động lọc các linh kiện tương thích theo cấu hình bạn
              đang dựng (Socket, chuẩn RAM, công suất nguồn, kích thước vỏ máy) và lưu tạm trên trình duyệt.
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
          {/* Cột trái: 8 khe linh kiện cấu hình kèm cột số lượng */}
          <section
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white"
            aria-label="Danh sách 8 khe linh kiện PC"
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                Linh kiện cấu hình ({selectedList.length}/{PC_SLOTS.length})
              </h2>
              <span className="text-xs text-slate-500">
                {totalUnits > 0 ? `Tổng ${totalUnits} sản phẩm` : 'Dữ liệu kho hàng thật trên TechMarket'}
              </span>
            </div>

            <div className="divide-y divide-slate-100">
              {PC_SLOTS.map((slot) => {
                const Icon = slot.icon;
                const chosen = selectedParts[slot.slug];
                const qty = getSelectedPartQuantity(chosen);
                const maxStock = chosen?.quantity && chosen.quantity > 0 ? chosen.quantity : 10;
                const specLine = chosen ? getSpecSummary(chosen.categorySlug, chosen.specifications) : '';

                return (
                  <div
                    key={slot.slug}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:px-5"
                  >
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
                              <span className="font-bold text-slate-900">
                                {formatPrice(chosen.price * qty)}
                              </span>
                              {qty > 1 && (
                                <span className="text-[11px] text-slate-500">
                                  ({formatPrice(chosen.price)} × {qty})
                                </span>
                              )}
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
                          {/* Bộ chọn số lượng (- / +) giới hạn theo tồn kho */}
                          <div
                            className="inline-flex h-8 items-center rounded-lg border border-slate-200 bg-slate-50"
                            title={
                              chosen.quantity
                                ? `Tồn kho hiện có: ${chosen.quantity}`
                                : 'Điều chỉnh số lượng linh kiện'
                            }
                          >
                            <button
                              type="button"
                              disabled={qty <= 1}
                              onClick={() => handleChangeQuantity(slot.slug, -1)}
                              aria-label={`Giảm số lượng ${slot.label}`}
                              className="inline-flex h-full w-7 items-center justify-center text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Minus className="h-3 w-3" aria-hidden="true" />
                            </button>
                            <span className="min-w-[26px] text-center text-xs font-bold tabular-nums text-slate-900">
                              {qty}
                            </span>
                            <button
                              type="button"
                              disabled={qty >= maxStock}
                              onClick={() => handleChangeQuantity(slot.slug, 1)}
                              aria-label={`Tăng số lượng ${slot.label}`}
                              title={qty >= maxStock ? `Tối đa ${maxStock} sản phẩm` : 'Tăng số lượng'}
                              className="inline-flex h-full w-7 items-center justify-center text-slate-600 transition hover:bg-slate-200/70 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-35"
                            >
                              <Plus className="h-3 w-3" aria-hidden="true" />
                            </button>
                          </div>

                          <Link
                            href={`/listings/${chosen.id}`}
                            title="Mở trang sản phẩm"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-900"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleOpenPicker(slot)}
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
                          onClick={() => handleOpenPicker(slot)}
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

          {/* Cột phải: Tổng chi phí dự kiến & 2 nút hành động chính */}
          <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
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
          </aside>
        </div>
      </div>

      {/* Hộp thoại tìm kiếm, sắp xếp và chọn linh kiện tương thích cho khe đang mở */}
      {pickingSlot && (
        <Modal
          open
          centered
          width={740}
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
          <div className="space-y-3.5 pt-2">
            {/* Thanh tìm kiếm & sắp xếp giá */}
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
                  className={`rounded-lg px-3 py-1.5 transition ${
                    pickerSort === 'price_asc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Giá thấp → cao
                </button>
                <button
                  type="button"
                  onClick={() => setPickerSort('price_desc')}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    pickerSort === 'price_desc' ? 'bg-white font-semibold text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Giá cao → thấp
                </button>
              </div>
            </div>

            {/* Banner thông báo bộ lọc tương thích tự động theo cấu hình đã chọn */}
            {pickerView.reasons.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs text-emerald-900">
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <Filter className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                  {onlyCompatible ? (
                    <>
                      Đang lọc tương thích: <strong>{pickerView.reasons.join(' · ')}</strong>
                    </>
                  ) : (
                    <>Đang hiện toàn bộ danh mục (đã tắt lọc tương thích)</>
                  )}
                </span>
                <button
                  type="button"
                  onClick={() => setOnlyCompatible((prev) => !prev)}
                  className="font-semibold text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                >
                  {onlyCompatible
                    ? `Xem tất cả${pickerView.hiddenCount > 0 ? ` (+${pickerView.hiddenCount} món)` : ''}`
                    : 'Bật lại lọc tương thích'}
                </button>
              </div>
            )}

            {pickerQuery.isPending ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin" />
                Đang tải linh kiện đang bán...
              </div>
            ) : pickerView.items.length === 0 ? (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 py-10 text-center text-sm text-slate-500">
                <p>
                  {onlyCompatible && pickerView.hiddenCount > 0
                    ? `Không tìm thấy linh kiện phù hợp với tiêu chí (${pickerView.reasons.join(', ')}).`
                    : 'Chưa có sản phẩm phù hợp trong danh mục này.'}
                </p>
                {onlyCompatible && pickerView.hiddenCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setOnlyCompatible(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Hiển thị tất cả {pickerView.hiddenCount} sản phẩm khác
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                {pickerView.items.map((item) => {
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
                          {item.quantity !== undefined && (
                            <>
                              <span>•</span>
                              <span>Còn {item.quantity}</span>
                            </>
                          )}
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
