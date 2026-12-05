'use client';

import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { GateConfig, GateState } from '@/types/gate';

interface TrafficMapInnerProps {
  gate: GateConfig;
  gateState: GateState;
  isDark: boolean;
}

const HSRA_COORDS: [number, number] = [12.7184, 77.8229];

export default function TrafficMapInner({
  gate,
  gateState,
  isDark,
}: TrafficMapInnerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Clean up prior instance on theme/gate change
    if (mapRef.current) {
      mapRef.current.remove();
      mapRef.current = null;
    }

    const map = L.map(containerRef.current, {
      center: [gate.lat, gate.lng],
      zoom: 15,
      zoomControl: true,
      scrollWheelZoom: false,
    });
    mapRef.current = map;

    const baseTileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    L.tileLayer(baseTileUrl, {
      attribution: '&copy; OpenStreetMap &copy; CARTO',
      maxZoom: 19,
    }).addTo(map);

    // Overlay TomTom live traffic flow tiles if public key is configured
    const tomtomKey = process.env.NEXT_PUBLIC_TOMTOM_API_KEY;
    if (tomtomKey) {
      L.tileLayer(
        `https://api.tomtom.com/traffic/map/4/tile/flow/relative0/{z}/{x}/{y}.png?key=${encodeURIComponent(
          tomtomKey
        )}`,
        {
          attribution: '&copy; TomTom Traffic',
          maxZoom: 19,
          opacity: 0.82,
        }
      ).addTo(map);
    }

    const markerColor =
      gateState === 'CLOSED'
        ? '#e11d48'
        : gateState === 'CLOSING_SOON'
          ? '#d97706'
          : '#059669';

    // LC 104 Railway Gate marker
    const gateIcon = L.divIcon({
      className: 'lc-gate-marker',
      html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${markerColor};border:3px solid #ffffff;box-shadow:0 4px 12px rgba(0,0,0,0.35);color:#fff;font-weight:800;font-size:11px;">LC</div>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15],
    });

    L.marker([gate.lat, gate.lng], { icon: gateIcon })
      .addTo(map)
      .bindPopup(
        `<strong>${gate.code} · ${gate.nameEn}</strong><br/><span style="font-size:11px;">${gate.landmarkEn}</span>`
      );

    // Hosur Railway Station (HSRA) reference marker
    const stationIcon = L.divIcon({
      className: 'hsra-marker',
      html: `<div style="display:flex;align-items:center;justify-content:center;padding:2px 6px;border-radius:6px;background:#1e293b;border:2px solid #38bdf8;color:#f8fafc;font-weight:700;font-size:10px;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,0.3);">HSRA</div>`,
      iconSize: [44, 22],
      iconAnchor: [22, 11],
    });

    L.marker(HSRA_COORDS, { icon: stationIcon })
      .addTo(map)
      .bindPopup('<strong>Hosur Railway Station (HSRA)</strong>');

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, [gate, gateState, isDark]);

  return (
    <div
      ref={containerRef}
      className="h-60 w-full rounded-xl border border-slate-200 dark:border-slate-800 sm:h-64"
    />
  );
}
