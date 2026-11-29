import type { ListingCardItem } from '@/features/listing/components/ListingCard';
import { useAuthStore } from '@/features/auth/authStore';
import type { BuildCard } from '../services/aiApi';

const ACTIVE_PARTS_PREFIX = 'techmarket:pc-builder-slots-v1';
const ACTIVE_BUDGET_PREFIX = 'techmarket:pc-builder-budget-v1';
const GUEST_SAVED_BUILDS_KEY = 'techmarket:pc-builder-saved-guest-v1';

export type PcBuilderSlotSlug =
  | 'cpu'
  | 'mainboard'
  | 'ram'
  | 'vga'
  | 'storage'
  | 'psu'
  | 'case-vo-may-tinh'
  | 'tan-nhiet-cpu';

export type SelectedPcPartsMap = Record<string, ListingCardItem>;

export interface SavedPcBuild {
  id: string;
  name: string;
  parts: SelectedPcPartsMap;
  budget: number | null;
  totalPrice?: number;
  unavailableCount?: number;
  unavailableSlots?: Record<string, string>;
  updatedAt: string;
}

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

function currentAccountKey(userId?: string | null): string {
  const resolved = userId !== undefined ? userId : useAuthStore.getState().user?.id;
  return resolved ? `user:${resolved}` : 'guest';
}

function partsStorageKey(userId?: string | null): string {
  return `${ACTIVE_PARTS_PREFIX}:${currentAccountKey(userId)}`;
}

function budgetStorageKey(userId?: string | null): string {
  return `${ACTIVE_BUDGET_PREFIX}:${currentAccountKey(userId)}`;
}

/** Ánh xạ slug danh mục của tin đăng sang đúng 1 trong 8 khe linh kiện PC Builder. */
export function resolvePcBuilderSlot(categorySlug?: string | null): PcBuilderSlotSlug | null {
  if (!categorySlug) return null;
  return SLOT_ALIASES[categorySlug.trim().toLowerCase()] ?? null;
}

export function loadActiveBuildParts(userId?: string | null): SelectedPcPartsMap {
  try {
    const raw = localStorage.getItem(partsStorageKey(userId));
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as SelectedPcPartsMap) : {};
  } catch {
    return {};
  }
}

export function saveActiveBuildParts(parts: SelectedPcPartsMap, userId?: string | null) {
  try {
    localStorage.setItem(partsStorageKey(userId), JSON.stringify(parts));
  } catch {
    // Ignore storage errors
  }
}

export function loadActiveBuildBudget(userId?: string | null): string {
  try {
    return localStorage.getItem(budgetStorageKey(userId)) ?? '';
  } catch {
    return '';
  }
}

export function saveActiveBuildBudget(budgetText: string, userId?: string | null) {
  try {
    if (budgetText) {
      localStorage.setItem(budgetStorageKey(userId), budgetText);
    } else {
      localStorage.removeItem(budgetStorageKey(userId));
    }
  } catch {
    // Ignore storage errors
  }
}

/** Đưa 1 sản phẩm đang xem vào đúng khe linh kiện của cấu hình đang dựng. */
export function addPartToActiveBuild(slotSlug: PcBuilderSlotSlug, item: ListingCardItem) {
  const current = loadActiveBuildParts();
  saveActiveBuildParts({ ...current, [slotSlug]: item });
}

/** Nạp toàn bộ linh kiện PC từ thẻ gợi ý của AI Mortal vào trang Tự Build PC. */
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
    };
  }
  const count = Object.keys(nextParts).length;
  if (count > 0) {
    saveActiveBuildParts(nextParts);
    saveActiveBuildBudget(build.budget > 0 ? String(Math.round(build.budget)) : '');
  }
  return count;
}

export function loadGuestSavedBuilds(): SavedPcBuild[] {
  try {
    const raw = localStorage.getItem(GUEST_SAVED_BUILDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is SavedPcBuild =>
        Boolean(entry && typeof entry.id === 'string' && typeof entry.name === 'string' && entry.parts),
    );
  } catch {
    return [];
  }
}

function persistGuestSavedBuilds(builds: SavedPcBuild[]) {
  try {
    localStorage.setItem(GUEST_SAVED_BUILDS_KEY, JSON.stringify(builds));
  } catch {
    // Ignore storage errors
  }
}

export function upsertGuestSavedBuild(payload: {
  id?: string | null;
  name: string;
  parts: SelectedPcPartsMap;
  budget: number | null;
}): { saved: SavedPcBuild; list: SavedPcBuild[] } {
  const current = loadGuestSavedBuilds();
  const now = new Date().toISOString();
  const trimmedName = payload.name.trim() || 'Cấu hình PC chưa đặt tên';

  if (payload.id) {
    const existingIdx = current.findIndex((b) => b.id === payload.id);
    if (existingIdx >= 0) {
      const updated: SavedPcBuild = {
        ...current[existingIdx],
        name: trimmedName,
        parts: { ...payload.parts },
        budget: payload.budget,
        updatedAt: now,
      };
      const next = [updated, ...current.filter((b) => b.id !== payload.id)];
      persistGuestSavedBuilds(next);
      return { saved: updated, list: next };
    }
  }

  const created: SavedPcBuild = {
    id: `guest-build-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName,
    parts: { ...payload.parts },
    budget: payload.budget,
    updatedAt: now,
  };
  const next = [created, ...current].slice(0, 12);
  persistGuestSavedBuilds(next);
  return { saved: created, list: next };
}

export function removeGuestSavedBuild(id: string): SavedPcBuild[] {
  const next = loadGuestSavedBuilds().filter((b) => b.id !== id);
  persistGuestSavedBuilds(next);
  return next;
}
