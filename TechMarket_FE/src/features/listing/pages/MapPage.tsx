import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, MapPin, Navigation, SearchX, Store, X } from 'lucide-react';
import dynamic from '@/components/ui/Dynamic';
import { Button } from '@/components/ui/button';
import { LoadingState } from '@/components/ui/loading-state';
import { EmptyState } from '@/components/ui/empty-state';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthStore } from '@/features/auth/authStore';
import { useUserAddresses } from '@/features/address/hooks/useUserAddresses';
import ListingCard from '@/features/listing/components/ListingCard';
import { listingApi } from '@/features/listing/services/listingApi';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import type { NearbyShop } from '@/features/listing/types';
import NearbyListingFilters from '@/features/listing/components/filters/NearbyListingFilters';
import { EMPTY_NEARBY_FILTERS, useNearbyListingFilters, type NearbyFilters } from '@/features/listing/hooks/useNearbyListingFilters';

const MapView = dynamic(() => import('@/features/listing/components/MapView'), {
  loading: () => <LoadingState label="Đang tải bản đồ..." className="h-full" />,
});

const HCM_CENTER: [number, number] = [10.7769, 106.7009];
const GPS = 'gps';
const MAX_RADIUS_KM = 50;

const NO_SHOPS: NearbyShop[] = [];

function currentPosition() {
  return new Promise<[number, number]>((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('unsupported'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => resolve([position.coords.latitude, position.coords.longitude]),
      reject,
    );
  });
}

async function addressPosition(addressId: string) {
  const response = await listingApi.locateAddress(addressId);
  const found = response.data;
  return found ? [found.latitude, found.longitude] as [number, number] : null;
}

function ListingCardSkeleton() {
  return (
    <div className="h-[330px] animate-pulse overflow-hidden rounded-[12px] border border-slate-200 bg-white">
      <div className="h-[158px] bg-slate-100" />
      <div className="space-y-3 p-4">
        <div className="h-3 w-5/6 rounded bg-slate-200" />
        <div className="h-3 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-1/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}

export default function MapPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const { addresses, defaultAddress, isLoading: addressesLoading } = useUserAddresses();
  const [center, setCenter] = useState<[number, number]>(HCM_CENTER);
  const [source, setSource] = useState(GPS);
  const [radiusKm, setRadiusKm] = useState(10);
  const [notice, setNotice] = useState<string | null>(null);
  const [hoveredShopId, setHoveredShopId] = useState<string | null>(null);
  const [selectedShopId, setSelectedShopId] = useState<string | null>(null);
  const started = useRef(false);

  // Thứ tự lấy vị trí: định vị, địa chỉ mặc định, trung tâm TP.HCM.
  const locate = useCallback(async (choice: string) => {
    setSource(choice);
    if (choice !== GPS) {
      const found = await addressPosition(choice).catch(() => null);
      if (found) {
        setCenter(found);
        setNotice(null);
      } else {
        setNotice('Chưa xác định được địa chỉ. Hãy chọn vị trí khác.');
      }
      return;
    }
    try {
      setCenter(await currentPosition());
      setNotice(null);
      return;
    } catch {
      // Người dùng chặn định vị thì dùng địa chỉ đã lưu.
    }
    const fallback = defaultAddress ? await addressPosition(defaultAddress.id).catch(() => null) : null;
    if (fallback && defaultAddress) {
      setSource(defaultAddress.id);
      setCenter(fallback);
      setNotice('Đang dùng địa chỉ mặc định thay cho GPS.');
    } else {
      setCenter(HCM_CENTER);
      setNotice('GPS chưa khả dụng. Đang tìm quanh trung tâm TP.HCM.');
    }
  }, [defaultAddress]);

  useEffect(() => {
    if (started.current || (isAuthenticated && addressesLoading)) return;
    started.current = true;
    void locate(GPS);
  }, [isAuthenticated, addressesLoading, locate]);

  const shopsQuery = useQuery({
    queryKey: listingQueryKeys.nearby(center[0], center[1], radiusKm),
    queryFn: async () => (await listingApi.getNearbyShops({
      latitude: center[0],
      longitude: center[1],
      radiusKm,
    })).data ?? [],
  });

  const filterModel = useNearbyListingFilters(shopsQuery.data ?? NO_SHOPS);
  const { shops, hasFilters } = filterModel;
  const changeFilters = (patch: Partial<NearbyFilters>) => {
    filterModel.updateFilters(patch);
    setSelectedShopId(null);
    setHoveredShopId(null);
  };
  const selectedShop = shops.find((shop) => shop.id === selectedShopId) ?? null;
  // Cửa hàng đã sắp gần nhất trước nên trải phẳng vẫn giữ thứ tự khoảng cách.
  const items = useMemo(
    () => shops
      .filter((shop) => !selectedShop || shop.id === selectedShop.id)
      .flatMap((shop) => shop.listings.map((listing) => ({ listing, shop }))),
    [shops, selectedShop],
  );
  const error = shopsQuery.isError ? 'Không thể tải cửa hàng quanh đây.' : null;
  const widerRadius = Math.min(radiusKm * 2, MAX_RADIUS_KM);
  const selectedAddress = addresses.find((address) => address.id === source);
  const locationLabel = selectedAddress
    ? [selectedAddress.addressDetail, selectedAddress.ward, selectedAddress.city].filter(Boolean).join(', ')
    : notice ? 'Trung tâm TP.HCM' : 'Vị trí hiện tại';
  // Bấm sang ghim khác thì popup cũ đóng sau, không được bỏ chọn ghim mới.
  const closeShop = useCallback((shopId: string) => {
    setSelectedShopId((current) => (current === shopId ? null : current));
  }, []);

  return (
    <div className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section className="min-w-0 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Cửa hàng gần bạn</h1>
            </div>
            <Button
              type="button"
              onClick={() => void locate(GPS)}
              aria-label="Vị trí của tôi"
              title="Vị trí của tôi"
              variant="outline"
              size="icon"
              className="rounded-full"
            >
              <Navigation className="h-4 w-4" />
            </Button>
          </div>

          <div className="overflow-hidden rounded-[12px] border border-slate-200 bg-white">
            <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-4 sm:px-5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-50 text-cyan-600"><MapPin className="h-5 w-5" /></span>
              <div className="min-w-0 flex-1">
                {isAuthenticated && addresses.length > 0 ? (
                  <Select value={source} onValueChange={(value) => void locate(value)}>
                    <SelectTrigger aria-label="Tìm quanh" title={locationLabel} className="mt-0 h-auto min-h-7 border-0 bg-transparent px-0 py-0 font-semibold shadow-none [&>span]:truncate [&>span]:text-left">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={GPS}>{source === GPS && notice ? 'Trung tâm TP.HCM' : 'Vị trí hiện tại'}</SelectItem>
                      {addresses.map((address) => (
                        <SelectItem key={address.id} value={address.id}>
                          {[address.addressDetail, address.ward, address.city].filter(Boolean).join(', ')}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : <p className="truncate text-sm font-semibold text-slate-800" title={locationLabel}>{locationLabel}</p>}
              </div>
            </div>
            <NearbyListingFilters model={filterModel} onChange={changeFilters} radiusKm={radiusKm}
              renderRadius={(id) => (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <label htmlFor={id} className="text-sm font-medium text-slate-700">Bán kính</label>
                    <output htmlFor={id} className="inline-flex min-w-16 items-baseline justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold tabular-nums text-slate-900">
                      <span>{radiusKm}</span><span className="text-xs font-normal text-slate-500">km</span>
                    </output>
                  </div>
                  <input id={id} type="range" min="1" max={MAX_RADIUS_KM} value={radiusKm} aria-valuetext={`${radiusKm} ki lô mét`}
                    onChange={(event) => setRadiusKm(Number(event.target.value))}
                    className="block h-2 w-full cursor-pointer accent-cyan-600 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cyan-600" />
                </div>
              )}
            />
          </div>

          {(notice || error) && (
            <p role="alert" className="rounded-xl border border-status-warning-border bg-status-warning-soft p-3 text-sm text-status-warning-strong">{error ?? notice}</p>
          )}

          {selectedShop && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-cyan-200 bg-cyan-50 px-4 py-2.5 text-sm text-cyan-900">
              <span className="flex min-w-0 items-center gap-2">
                <Store className="h-4 w-4 shrink-0" />
                <span className="truncate">Đang xem tin của <b>{selectedShop.shopName}</b></span>
              </span>
              <Button type="button" variant="ghost" size="sm" onClick={() => setSelectedShopId(null)} className="shrink-0">
                <X className="h-4 w-4" /> Xem tất cả
              </Button>
            </div>
          )}

          {shopsQuery.isPending ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => <ListingCardSkeleton key={index} />)}
            </div>
          ) : items.length === 0 ? (
            <EmptyState className="rounded-[12px] border border-dashed border-slate-300 bg-white py-14"
              icon={<SearchX className="h-10 w-10" />}
              action={hasFilters ? (
                <Button type="button" variant="outline" onClick={() => changeFilters(EMPTY_NEARBY_FILTERS)}>Xóa lọc</Button>
              ) : radiusKm < MAX_RADIUS_KM ? (
                <Button type="button" onClick={() => setRadiusKm(widerRadius)}>Mở rộng lên {widerRadius} km <ArrowUpRight /></Button>
              ) : null}>
              <p className="font-medium text-slate-700">{hasFilters ? 'Chưa có tin phù hợp với bộ lọc' : `Chưa có cửa hàng nào trong ${radiusKm} km`}</p>
            </EmptyState>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {items.map(({ listing, shop }) => (
                <div
                  key={listing.id}
                  onMouseEnter={() => setHoveredShopId(shop.id)}
                  onMouseLeave={() => setHoveredShopId(null)}
                  className="min-w-0"
                >
                  <ListingCard item={listing} />
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Keep Leaflet's internal z-indexes inside the map stacking context so
            the sticky header and its account menu always stay on top. */}
        <div className="relative isolate z-0 order-first h-[420px] overflow-hidden lg:order-none rounded-2xl border border-slate-200 bg-white lg:sticky lg:top-24 lg:h-[calc(100vh-7.5rem)]">
          <MapView
            center={center}
            radiusKm={radiusKm}
            shops={shops}
            hoveredShopId={hoveredShopId}
            selectedShopId={selectedShop?.id ?? null}
            onSelectShop={setSelectedShopId}
            onCloseShop={closeShop}
          />
        </div>
      </div>
    </div>
  );
}
