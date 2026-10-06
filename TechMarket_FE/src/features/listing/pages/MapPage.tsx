import { useCallback, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Compass, ImageIcon, Loader2, Navigation } from 'lucide-react';
import dynamic from '@/components/ui/Dynamic';
import Link from '@/components/ui/Link';
import PageHeader from '@/components/ui/PageHeader';
import { listingApi } from '@/features/listing/services/listingApi';
import { listingQueryKeys } from '@/features/listing/queryKeys';
import type { NearbyListing } from '@/features/listing/types';

const MapView = dynamic(() => import('@/features/listing/components/MapView'), {
  loading: () => (
    <div className="flex h-full items-center justify-center gap-2 text-sm text-slate-500">
      <Loader2 className="h-5 w-5 animate-spin text-cyan-600" /> Đang tải bản đồ...
    </div>
  ),
});

function formatPrice(price: number) {
  return new Intl.NumberFormat('vi-VN').format(Number(price) || 0) + ' ₫';
}

export default function MapPage() {
  const [center, setCenter] = useState<[number, number]>([21.0285, 105.8542]);
  const [radiusKm, setRadiusKm] = useState(10);
  const [locationError, setLocationError] = useState<string | null>(null);

  const locateUser = useCallback(() => {
    if (!navigator.geolocation) {
      setLocationError('Trình duyệt không hỗ trợ định vị. Bản đồ đang hiển thị tại Hà Nội.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCenter([position.coords.latitude, position.coords.longitude]);
        setLocationError(null);
      },
      () => setLocationError('Không thể lấy vị trí hiện tại. Bạn có thể cấp quyền vị trí rồi thử lại.'),
    );
  }, []);

  const listingsQuery = useQuery({
    queryKey: listingQueryKeys.nearby(center[0], center[1], radiusKm),
    queryFn: async () => {
      const response = await listingApi.getNearbyListings<NearbyListing[]>({
        latitude: center[0],
        longitude: center[1],
        radiusKm,
      });
      const nearbyListings = response.data ?? [];
      return Promise.all(
        nearbyListings.map(async (item) => {
          if (typeof item.latitude === 'number' && typeof item.longitude === 'number') return item;

          try {
            const detail = await listingApi.getListing<{ latitude?: number; longitude?: number }>(item.id);
            return {
              ...item,
              latitude: detail.data?.latitude,
              longitude: detail.data?.longitude,
            };
          } catch {
            return item;
          }
        }),
      );
    },
  });

  useEffect(() => {
    locateUser();
  }, [locateUser]);

  const listings = listingsQuery.data ?? [];
  const loading = listingsQuery.isPending;
  const error = locationError ?? (
    listingsQuery.error instanceof Error
      ? listingsQuery.error.message
      : listingsQuery.isError
        ? 'Không thể tải tin đăng quanh đây.'
        : null
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <PageHeader
        title="Tin đăng quanh bạn"
        description="Dùng vị trí hiện tại và điều chỉnh bán kính để tìm người mua, người bán gần nhất."
        actions={(
          <button type="button" onClick={locateUser} className="inline-flex items-center gap-2 rounded-lg bg-cyan-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-700">
            <Navigation className="h-4 w-4" /> Vị trí của tôi
          </button>
        )}
      />

      {error && <p role="alert" className="mt-4 rounded-xl border border-status-warning-border bg-status-warning-soft p-3 text-sm text-status-warning-strong">{error}</p>}

      <div className="mt-6 grid min-h-[620px] gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="flex min-h-0 flex-col gap-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-sm">
              <label htmlFor="radius" className="flex items-center gap-2 font-medium text-slate-700">
                <Compass className="h-4 w-4 text-cyan-600" /> Bán kính
              </label>
              <span className="font-semibold text-cyan-700">{radiusKm} km</span>
            </div>
            <input id="radius" type="range" min="1" max="50" value={radiusKm} onChange={(event) => setRadiusKm(Number(event.target.value))} className="mt-3 w-full cursor-pointer accent-cyan-600" />
          </div>

          <div className="min-h-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-900">Kết quả ({listings.length})</h2>
            </div>
            <div className="max-h-[510px] divide-y divide-slate-100 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center gap-2 p-8 text-sm text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Đang tìm...</div>
              ) : listings.length === 0 ? (
                <p className="p-8 text-center text-sm leading-6 text-slate-500">Chưa có tin đăng trong bán kính này. Hãy thử tăng phạm vi tìm kiếm.</p>
              ) : listings.map((item) => (
                <Link key={item.id} href={`/listings/${item.id}`} className="flex gap-3 p-3 transition hover:bg-slate-50">
                  <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                    {item.primaryImageUrl ? <img src={item.primaryImageUrl} alt="" className="h-full w-full object-cover" /> : <ImageIcon className="h-5 w-5" />}
                  </div>
                  <div className="min-w-0">
                    <h3 className="line-clamp-2 text-sm font-medium text-slate-900">{item.title}</h3>
                    <p className="tm-price mt-1 text-sm font-semibold">{formatPrice(item.price)}</p>
                    <p className="mt-1 truncate text-xs text-slate-500">{item.city || 'Chưa cập nhật khu vực'}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </aside>

        {/* Keep Leaflet's internal z-indexes inside the map stacking context so
            the sticky header and its account menu always stay on top. */}
        <div className="relative isolate z-0 min-h-[480px] overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <MapView center={center} radiusKm={radiusKm} listings={listings} />
        </div>
      </div>
    </div>
  );
}
