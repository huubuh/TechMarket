import type { ListingCardItem } from '@/features/listing/components/ListingCard';
import type { BuildCard } from '../services/aiApi';

const ACTIVE_PARTS_STORAGE_KEY = 'techmarket:pc-builder-slots-v1';
const ACTIVE_BUDGET_STORAGE_KEY = 'techmarket:pc-builder-budget-v1';

export type PcBuilderSlotSlug =
  | 'cpu'
  | 'mainboard'
  | 'ram'
  | 'vga'
  | 'storage'
  | 'psu'
  | 'case-vo-may-tinh'
  | 'tan-nhiet-cpu';

export interface SelectedPcPart extends ListingCardItem {
  /** Số lượng người dùng chọn cho linh kiện này trong bộ PC (mặc định 1). */
  buildQuantity?: number;
}

export type SelectedPcPartsMap = Record<string, SelectedPcPart>;

export const PC_PART_SLOT_LABELS: Record<PcBuilderSlotSlug, string> = {
  cpu: 'CPU',
  mainboard: 'Mainboard',
  ram: 'RAM',
  vga: 'VGA',
  storage: 'Ổ cứng',
  psu: 'Nguồn PSU',
  'case-vo-may-tinh': 'Vỏ Case',
  'tan-nhiet-cpu': 'Tản nhiệt CPU',
};

const SLOT_ALIASES: Record<string, PcBuilderSlotSlug> = {
  cpu: 'cpu',
  mainboard: 'mainboard',
  ram: 'ram',
  vga: 'vga',
  storage: 'storage',
  ssd: 'storage',
  hdd: 'storage',
  'o-cung': 'storage',
  psu: 'psu',
  'case-vo-may-tinh': 'case-vo-may-tinh',
  'tan-nhiet-cpu': 'tan-nhiet-cpu',
};

/** Ánh xạ slug danh mục của tin đăng sang đúng 1 trong 8 khe linh kiện PC Builder. */
export function resolvePcBuilderSlot(categorySlug?: string | null): PcBuilderSlotSlug | null {
  if (!categorySlug) return null;
  return SLOT_ALIASES[categorySlug.trim().toLowerCase()] ?? null;
}

/** Lấy số lượng hợp lệ của 1 linh kiện đã chọn (luôn >= 1). */
export function getSelectedPartQuantity(part?: SelectedPcPart | null): number {
  const qty = part?.buildQuantity;
  return typeof qty === 'number' && Number.isFinite(qty) && qty >= 1 ? Math.floor(qty) : 1;
}

/** Đọc danh sách linh kiện đang chọn từ Local Storage của trình duyệt. */
export function loadActiveBuildParts(): SelectedPcPartsMap {
  try {
    const raw = localStorage.getItem(ACTIVE_PARTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SelectedPcPartsMap) : {};
  } catch {
    return {};
  }
}

/** Lưu danh sách linh kiện đang chọn vào Local Storage của trình duyệt. */
export function saveActiveBuildParts(parts: SelectedPcPartsMap) {
  try {
    localStorage.setItem(ACTIVE_PARTS_STORAGE_KEY, JSON.stringify(parts));
  } catch {
    // Bỏ qua lỗi khi trình duyệt chặn hoặc đầy Local Storage
  }
}

/** Đọc mức ngân sách mục tiêu đã nhập từ Local Storage. */
export function loadActiveBuildBudget(): string {
  try {
    return localStorage.getItem(ACTIVE_BUDGET_STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

/** Lưu hoặc xóa mức ngân sách mục tiêu trong Local Storage. */
export function saveActiveBuildBudget(budgetText: string) {
  try {
    if (budgetText) {
      localStorage.setItem(ACTIVE_BUDGET_STORAGE_KEY, budgetText);
    } else {
      localStorage.removeItem(ACTIVE_BUDGET_STORAGE_KEY);
    }
  } catch {
    // Bỏ qua lỗi khi trình duyệt chặn hoặc đầy Local Storage
  }
}

/** Thêm 1 sản phẩm đang xem vào đúng khe linh kiện tương ứng trong Local Storage. */
export function addPartToActiveBuild(slotSlug: PcBuilderSlotSlug, item: ListingCardItem) {
  const current = loadActiveBuildParts();
  saveActiveBuildParts({ ...current, [slotSlug]: { ...item, buildQuantity: 1 } });
}

/** Nạp toàn bộ linh kiện PC từ thẻ gợi ý của AI Mortal vào Local Storage của trang Tự Build PC. */
export function importBuildFromAiCard(build: BuildCard): number {
  const nextParts: SelectedPcPartsMap = {};
  for (const entry of build.items) {
    const slot = resolvePcBuilderSlot(entry.category);
    if (!slot || !entry.listing?.id) continue;
    nextParts[slot] = {
      id: entry.listing.id,
      title: entry.listing.title,
      price: entry.listing.price,
      primaryImageUrl: entry.listing.primaryImageUrl ?? undefined,
      categoryName: entry.categoryLabel,
      categorySlug: slot,
      itemCondition: entry.listing.itemCondition,
      city: entry.listing.city ?? undefined,
      sellerName: entry.listing.sellerName,
      listingScope: entry.listing.listingScope,
      buildQuantity: 1,
    };
  }
  const count = Object.keys(nextParts).length;
  if (count > 0) {
    saveActiveBuildParts(nextParts);
    saveActiveBuildBudget(build.budget > 0 ? String(Math.round(build.budget)) : '');
  }
  return count;
}
