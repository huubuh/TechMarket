import type { ListingCardItem } from '../components/ListingCard';

const STORAGE_KEY = 'techmarket:recently-viewed-v1';
const MAX_ITEMS = 8;
const CHANGE_EVENT = 'techmarket:recently-viewed-updated';

export function getRecentlyViewedListings(): ListingCardItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is ListingCardItem => Boolean(item && typeof item.id === 'string'));
  } catch {
    return [];
  }
}

export function recordRecentlyViewedListing(item: ListingCardItem) {
  if (!item?.id) return;
  try {
    const current = getRecentlyViewedListings().filter((entry) => entry.id !== item.id);
    const next = [item, ...current].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

export function clearRecentlyViewedListings() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event(CHANGE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

export function subscribeRecentlyViewed(listener: () => void): () => void {
  window.addEventListener(CHANGE_EVENT, listener);
  window.addEventListener('storage', listener);
  return () => {
    window.removeEventListener(CHANGE_EVENT, listener);
    window.removeEventListener('storage', listener);
  };
}
