import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Compass, Loader2, MapPin, Navigation, SearchX, Store, X } from 'lucide-react';
import dynamic from '@/components/ui/Dynamic';
import { useAuthStore } from '@/features/auth/authStore';
import { useUserAddresses } from '@/features/address/hooks/useUserAddresses';
import ListingCard from '@/features/listing/components/ListingCard';
import { listingApi } from '@/features/listing/services/listingApi';
import { listingQueryKeys } from '@/features/listing/queryKeys';

const MapView = dynamic(() => import('@/features/listing/components/MapView'), {
  loading: () => (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-cyan-600" /> Đang tải bản đồ...
    </div>
  ),
});

const HCM_CENTER: [number, number] = [10.7769, 106.7009];
const GPS = 'gps';
const MAX_RADIUS_KM = 50;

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
        setNotice('Không xác định được vị trí của địa chỉ này. Hãy chọn địa chỉ khác.');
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
      setNotice('Không lấy được vị trí hiện tại nên đang dùng địa chỉ mặc định của bạn.');
    } else {
      setCenter(HCM_CENTER);
      setNotice('Không lấy được vị trí hiện tại nên đang hiển thị quanh trung tâm TP.HCM.');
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

  const shops = useMemo(() => shopsQuery.data ?? [], [shopsQuery.data]);
  const selectedShop = shops.find((shop) => shop.id === selectedShopId) ?? null;
  // Cửa hàng đã sắp gần nhất trước nên trải phẳng vẫn giữ thứ tự khoảng cách.
  const items = useMemo(
    () => shops
      .filter((shop) => !selectedShop || shop.id === selectedShop.id)
      .flatMap((shop) => shop.listings.map((listing) => ({ listing, shop }))),
    [shops, selectedShop],
  );
  const listingCount = shops.reduce((total, shop) => total + shop.listings.length, 0);
  const error = shopsQuery.isError ? 'Không thể tải cửa hàng quanh đây.' : null;
  const widerRadius = Math.min(radiusKm * 2, MAX_RADIUS_KM);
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
              <p className="mt-1 text-sm text-slate-500">
                {shopsQuery.isPending ? 'Đang tìm...' : `${listingCount} tin từ ${shops.length} cửa hàng trong ${radiusKm} km`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void locate(GPS)}
              aria-label="Vị trí của tôi"
              title="Vị trí của tôi"
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg bg-cyan-600 text-white hover:bg-cyan-700"
            >
              <Navigation className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            {isAuthenticated && addresses.length > 0 && (
              <div>
                <label htmlFor="location-source" className="flex items-center gap-2 text-sm font-medium text-slate-700">
                  <MapPin className="h-4 w-4 text-cyan-600" /> Tìm quanh
                </label>
                <select
                  id="location-source"
                  value={source}
                  onChange={(event) => void locate(event.target.value)}
                  className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800"
                >
                  <option value={GPS}>Vị trí hiện tại</option>
                  {addresses.map((address) => (
                    <option key={address.id} value={address.id}>
                      {[address.addressDetail, address.ward, address.city].filter(Boolean).join(', ')}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className={isAuthenticated && addresses.length > 0 ? '' : 'sm:col-span-2'}>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="radius" className="flex items-center gap-2 font-medium text-slate-700">
                  <Compass className="h-4 w-4 text-cyan-600" /> Bán kính
                </label>
                <span className="font-semibold text-cyan-700">{radiusKm} km</span>
              </div>
              <input id="radius" type="range" min="1" max={MAX_RADIUS_KM} value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value))} className="mt-3 w-full cursor-pointer accent-cyan-600" />
            </div>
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
              <button type="button" onClick={() => setSelectedShopId(null)} className="inline-flex shrink-0 items-center gap-1 font-semibold hover:underline">
                <X className="h-4 w-4" /> Xem tất cả
              </button>
            </div>
          )}

          {shopsQuery.isPending ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {Array.from({ length: 4 }, (_, index) => <ListingCardSkeleton key={index} />)}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <SearchX className="h-10 w-10 text-slate-300" />
              <p className="text-sm font-medium text-slate-700">Chưa có cửa hàng nào trong {radiusKm} km</p>
              {radiusKm < MAX_RADIUS_KM ? (
                <button type="button" onClick={() => setRadiusKm(widerRadius)} className="rounded-lg bg-cyan-600 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-700">
                  Mở rộng lên {widerRadius} km
                </button>
              ) : (
                <p className="text-xs leading-5 text-slate-500">Thử chọn một vị trí khác để tìm cửa hàng.</p>
              )}
            </div>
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
            selectedShopId={selectedShopId}
            onSelectShop={setSelectedShopId}
            onCloseShop={closeShop}
          />
        </div>
      </div>
    </div>
  );
}
