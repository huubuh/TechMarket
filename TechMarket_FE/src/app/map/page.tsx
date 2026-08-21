'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { MapPin, Navigation, Compass, Sliders, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { fetchApi } from '@/lib/api';

// Dynamic import with ssr: false to prevent Leaflet window reference errors during Next.js SSR
const MapView = dynamic(() => import('@/components/map/MapView'), {
  ssr: false,
  loading: () => (
    <div className="flex flex-col items-center justify-center h-full bg-slate-900 rounded-2xl border border-slate-800 text-slate-400 gap-2">
      <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
      <p className="text-xs">Đang tải bản đồ OpenStreetMap...</p>
    </div>
  ),
});

interface NearbyListing {
  id: string;
  title: string;
  price: number;
  primaryImageUrl?: string;
  city: string;
  latitude?: number;
  longitude?: number;
}

export default function MapPage() {
  const [center, setCenter] = useState<[number, number]>([21.0285, 105.8542]); // Default Hanoi coordinates
  const [radiusKm, setRadiusKm] = useState(10);
  const [listings, setListings] = useState<NearbyListing[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    // Attempt browser geolocation API
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setCenter([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          // Fallback Hanoi
        }
      );
    }
  }, []);

  useEffect(() => {
    fetchNearby();
  }, [center, radiusKm]);

  const fetchNearby = async () => {
    setLoading(true);
    try {
      const res = await fetchApi<NearbyListing[]>(
        `/geolocation/nearby?lat=${center[0]}&lng=${center[1]}&radiusKm=${radiusKm}`
      );
      if (res.success && res.data) {
        setListings(res.data);
      }
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  };

  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setCenter([pos.coords.latitude, pos.coords.longitude]);
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <MapPin className="w-6 h-6 text-cyan-400" />
            <span>Bản đồ Tìm kiếm Linh kiện Quanh đây</span>
          </h1>
          <p className="text-xs text-slate-400">Tìm kiếm các đối tác mua bán, trao đổi linh kiện máy tính trong bán kính gần bạn</p>
        </div>

        <button
          onClick={handleLocateMe}
          className="px-4 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-xl text-xs font-semibold text-cyan-400 flex items-center gap-2 shadow-lg transition"
        >
          <Navigation className="w-4 h-4" />
          <span>Lấy vị trí hiện tại của tôi</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-14rem)]">
        {/* Controls & List */}
        <div className="lg:col-span-4 space-y-4 flex flex-col h-full">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <Compass className="w-4 h-4 text-cyan-400" />
                Bán kính tìm kiếm:
              </span>
              <span className="font-bold text-cyan-400 text-sm">{radiusKm} km</span>
            </div>
            <input
              type="range"
              min="1"
              max="50"
              value={radiusKm}
              onChange={(e) => setRadiusKm(Number(e.target.value))}
              className="w-full accent-cyan-500 cursor-pointer"
            />
          </div>

          <div className="flex-1 rounded-2xl bg-slate-900 border border-slate-800 p-4 overflow-y-auto space-y-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Bài đăng trong bán kính ({listings.length})
            </h3>

            {loading ? (
              <div className="p-8 text-center text-xs text-slate-400 flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-cyan-400" /> Đang tìm linh kiện xung quanh...
              </div>
            ) : listings.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Không tìm thấy bài đăng nào trong bán kính {radiusKm} km. Thử tăng bán kính tìm kiếm.
              </div>
            ) : (
              listings.map((item) => (
                <Link
                  key={item.id}
                  href={`/listings/${item.id}`}
                  className="p-3 rounded-xl bg-slate-800/80 hover:bg-slate-800 border border-slate-700/60 flex gap-3 transition group block"
                >
                  {/* eslint-disable-next-html-element-suppression */}
                  <img
                    src={
                      item.primaryImageUrl ||
                      'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=300&q=80'
                    }
                    alt={item.title}
                    className="w-16 h-16 object-cover rounded-lg shrink-0"
                  />
                  <div className="flex-1 min-w-0 space-y-1">
                    <h4 className="text-xs font-bold text-white truncate group-hover:text-cyan-300 transition">
                      {item.title}
                    </h4>
                    <div className="text-xs font-extrabold text-cyan-400">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(item.price)}
                    </div>
                    <div className="text-[10px] text-slate-400">{item.city}</div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Leaflet Map Canvas */}
        <div className="lg:col-span-8 h-full rounded-2xl overflow-hidden border border-slate-800 shadow-2xl relative">
          <MapView center={center} radiusKm={radiusKm} listings={listings} />
        </div>
      </div>
    </div>
  );
}
