import { useEffect, useState, type ReactNode } from 'react';
import L from 'leaflet';
import 'leaflet.markercluster';
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet';
import { createElementObject, createLayerComponent, extendContext, type LayerProps } from '@react-leaflet/core';
import 'leaflet/dist/leaflet.css';
import 'leaflet.markercluster/dist/MarkerCluster.css';
import ShopMapPanel from '@/features/listing/components/ShopMapPanel';
import type { NearbyShop } from '@/features/listing/types';

interface MapViewProps {
  center: [number, number];
  radiusKm: number;
  shops: NearbyShop[];
  hoveredShopId: string | null;
  selectedShopId: string | null;
  onSelectShop: (shopId: string) => void;
  onCloseShop: (shopId: string) => void;
}

type PinState = 'normal' | 'hovered' | 'selected';

const PIN_BORDER: Record<PinState, string> = {
  normal: 'border-cyan-600',
  hovered: 'border-emerald-500 ring-4 ring-emerald-500/30',
  selected: 'border-emerald-500 ring-4 ring-emerald-500/30',
};

const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function clusterIcon(cluster: L.MarkerCluster) {
  return L.divIcon({
    className: '',
    html: `<div class="flex h-11 w-11 items-center justify-center rounded-full bg-cyan-600/25"><div class="flex h-8 w-8 items-center justify-center rounded-full bg-cyan-600 text-sm font-bold text-white shadow-md">${cluster.getChildCount()}</div></div>`,
    iconSize: [44, 44],
    iconAnchor: [22, 22],
  });
}

// Gom các ghim gần nhau thành cụm, phóng to thì tách ra.
const ShopClusterGroup = createLayerComponent<L.MarkerClusterGroup, LayerProps & { children?: ReactNode }>(
  (_props, context) => {
    const cluster = L.markerClusterGroup({ showCoverageOnHover: false, iconCreateFunction: clusterIcon });
    return createElementObject(cluster, extendContext(context, { layerContainer: cluster }));
  },
);

function shopIcon(shop: NearbyShop, state: PinState) {
  const size = state === 'normal' ? 40 : 52;
  const face = shop.avatarUrl
    ? `<img src="${escapeHtml(shop.avatarUrl)}" alt="" class="h-full w-full object-cover" />`
    : `<span class="text-sm font-bold text-cyan-700">${escapeHtml(shop.shopName.charAt(0).toUpperCase())}</span>`;
  return L.divIcon({
    className: '',
    html: `<div class="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full border-[3px] ${PIN_BORDER[state]} bg-white shadow-lg transition-all">${face}</div>`,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
  });
}

const userIcon = L.divIcon({
  className: '',
  html: '<span class="relative flex h-5 w-5"><span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-500 opacity-60"></span><span class="relative inline-flex h-5 w-5 rounded-full border-[3px] border-white bg-blue-600 shadow"></span></span>',
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// Căn khung để thấy trọn vòng bán kính.
function FitRadius({ center, radiusKm }: { center: [number, number]; radiusKm: number }) {
  const map = useMap();

  useEffect(() => {
    map.fitBounds(L.latLng(center).toBounds(radiusKm * 2000), { padding: [16, 16] });
  }, [center, radiusKm, map]);

  return null;
}

// Bỏ chọn cửa hàng từ danh sách thì đóng luôn popup trên bản đồ.
function ClosePopupWhenCleared({ selectedShopId }: { selectedShopId: string | null }) {
  const map = useMap();

  useEffect(() => {
    if (!selectedShopId) map.closePopup();
  }, [selectedShopId, map]);

  return null;
}

export default function MapView({ center, radiusKm, shops, hoveredShopId, selectedShopId, onSelectShop, onCloseShop }: MapViewProps) {
  const [tileLayer, setTileLayer] = useState<'osm' | 'osm-fr'>('osm');

  // Một số mạng chặn máy chủ OSM chính nên dự phòng bằng máy chủ OSM Pháp.
  const tileConfig = tileLayer === 'osm'
    ? {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }
    : {
        url: 'https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a href="https://www.openstreetmap.fr">OSM France</a>',
      };

  return (
    <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%' }}>
      <FitRadius center={center} radiusKm={radiusKm} />
      <ClosePopupWhenCleared selectedShopId={selectedShopId} />
      <TileLayer
        key={tileLayer}
        url={tileConfig.url}
        attribution={tileConfig.attribution}
        eventHandlers={{
          tileerror: () => {
            if (tileLayer === 'osm') setTileLayer('osm-fr');
          },
        }}
      />

      <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: '#0891b2', weight: 1.5, fillColor: '#0891b2', fillOpacity: 0.06 }} />

      <Marker position={center} icon={userIcon} zIndexOffset={-100} />

      <ShopClusterGroup>
        {shops.map((shop) => {
          const state: PinState = shop.id === selectedShopId ? 'selected' : shop.id === hoveredShopId ? 'hovered' : 'normal';
          return (
            <Marker
              key={shop.id}
              position={[shop.latitude, shop.longitude]}
              icon={shopIcon(shop, state)}
              zIndexOffset={state === 'normal' ? 0 : 1000}
              eventHandlers={{
                click: () => onSelectShop(shop.id),
                popupclose: () => onCloseShop(shop.id),
              }}
            >
              <Popup offset={[0, -22]} minWidth={288} maxWidth={288}>
                <ShopMapPanel shop={shop} />
              </Popup>
            </Marker>
          );
        })}
      </ShopClusterGroup>
    </MapContainer>
  );
}
