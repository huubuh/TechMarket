'use client';

import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import 'leaflet-defaulticon-compatibility/dist/leaflet-defaulticon-compatibility.css';
import 'leaflet-defaulticon-compatibility';
import Link from 'next/link';

interface NearbyListing {
  id: string;
  title: string;
  price: number;
  primaryImageUrl?: string;
  city: string;
  latitude?: number;
  longitude?: number;
}

interface MapViewProps {
  center: [number, number];
  radiusKm: number;
  listings: NearbyListing[];
}

export default function MapView({ center, radiusKm, listings }: MapViewProps) {
  const formatPrice = (p: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(p);
  };

  return (
    <MapContainer center={center} zoom={13} style={{ height: '100%', width: '100%', borderRadius: '1rem' }}>
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      />

      {/* Circle radius search indicator */}
      <Circle center={center} radius={radiusKm * 1000} pathOptions={{ color: '#06b6d4', fillColor: '#06b6d4', fillOpacity: 0.15 }} />

      {/* User current location marker */}
      <Marker position={center}>
        <Popup>
          <div className="text-xs font-bold text-cyan-600">Vị trí của bạn</div>
        </Popup>
      </Marker>

      {/* Nearby hardware listing markers */}
      {listings.map((item) => {
        if (!item.latitude || !item.longitude) return null;
        return (
          <Marker key={item.id} position={[item.latitude, item.longitude]}>
            <Popup>
              <div className="w-48 space-y-2 p-1 text-slate-900">
                {/* eslint-disable-next-html-element-suppression */}
                <img
                  src={
                    item.primaryImageUrl ||
                    'https://images.unsplash.com/photo-1587202372775-e229f172b9d7?auto=format&fit=crop&w=300&q=80'
                  }
                  alt={item.title}
                  className="w-full h-24 object-cover rounded-lg"
                />
                <h4 className="text-xs font-bold line-clamp-2">{item.title}</h4>
                <div className="text-xs font-extrabold text-cyan-600">{formatPrice(item.price)}</div>
                <Link
                  href={`/listings/${item.id}`}
                  className="block text-center w-full py-1 bg-cyan-600 text-white rounded text-[10px] font-bold"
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
