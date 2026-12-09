import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import Link from '@/components/ui/Link';
import type { NearbyListing } from '@/features/listing/types';

interface MapViewProps {
  center: [number, number];
  radiusKm: number;
  listings: NearbyListing[];
}

function MapViewport({ center }: { center: [number, number] }) {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom());
  }, [center, map]);

  return null;
}

export default function MapView({ center, radiusKm, listings }: MapViewProps) {
  const [tileLayer, setTileLayer] = useState<'osm' | 'carto'>('osm');
  const formatPrice = (price: number) => `${new Intl.NumberFormat('vi-VN').format(Number(price) || 0)} ₫`;

  const tileConfig = tileLayer === 'osm'
    ? {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    : {
        url: 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png',
        attribution: '&copy; <a href="https://carto.com/attributions">CARTO</a>',
      };

  return (
    <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
      <MapViewport center={center} />
      <TileLayer
        key={tileLayer}
        url={tileConfig.url}
        attribution={tileConfig.attribution}
        eventHandlers={{
          tileerror: () => {
            if (tileLayer === 'osm') setTileLayer('carto');
          },
        }}
      />

      <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: 'var(--tm-primary-light)', fillColor: 'var(--tm-primary-light)', fillOpacity: 0.14 }} />

      <Marker position={center}>
        <Popup>
          <div className="rounded-lg bg-cyan-50 px-2 py-1 text-xs font-medium text-cyan-700">Vị trí của bạn</div>
        </Popup>
      </Marker>

      {listings.map((item) => {
        const latitude = item.latitude;
        const longitude = item.longitude;
        if (latitude === undefined || longitude === undefined || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return null;
        return (
          <Marker key={item.id} position={[latitude, longitude]}>
            <Popup>
              <div className="w-48 space-y-2 p-1 text-slate-900">
                {item.primaryImageUrl && <img src={item.primaryImageUrl} alt="" className="h-24 w-full rounded-lg object-cover" />}
                <h4 className="line-clamp-2 text-xs font-semibold">{item.title}</h4>
                <div className="tm-price text-xs font-semibold">{formatPrice(item.price)}</div>
                <Link
                  href={`/listings/${item.id}`}
                  className="block w-full rounded-lg bg-cyan-600 py-1.5 text-center text-xs font-medium text-white hover:bg-cyan-700"
                >
                  Xem chi tiết
                </Link>
              </div>
            </Popup>
          </Marker>
        );
      })}
    </MapContainer>
  );
}
