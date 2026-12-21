import React, { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const DEFAULT_CENTER = [30.04442, 31.235712]; // Cairo

export default function InteractiveMap({
  stations = [],
  bikes = [],
  height = 380,
  onSelectStation,
  focusCoords = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: focusCoords || DEFAULT_CENTER,
      zoom: 12,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    layerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = [];

    stations.forEach((st) => {
      if (st.latitude == null || st.longitude == null) return;
      const lat = Number(st.latitude);
      const lng = Number(st.longitude);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      bounds.push([lat, lng]);
      const isAvail = st.station_status === 'active' && st.available_bikes > 0;
      const color = st.station_status !== 'active' ? '#64748b' : isAvail ? '#0d9488' : '#d97706';

      const icon = L.divIcon({
        className: 'custom-station-pin',
        html: `<div style="
          width:36px;height:36px;border-radius:50%;
          background:${color};color:#fff;font-weight:800;font-size:13px;
          display:flex;align-items:center;justify-content:center;
          border:3px solid #fff;box-shadow:0 4px 12px rgba(15,23,42,0.28);
        ">${st.available_bikes ?? 0}</div>`,
        iconSize: [36, 36],
        iconAnchor: [18, 18],
      });

      const marker = L.marker([lat, lng], { icon }).addTo(layer);
      const popupHtml = `
        <div style="min-width:190px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:14px;margin-bottom:4px;">${st.station_name}</div>
          <div style="font-size:12px;color:#64748b;margin-bottom:6px;">${st.location_description || ''}</div>
          <div style="font-size:12px;font-weight:600;color:${color};margin-bottom:6px;">
            ${st.available_bikes} / ${st.capacity} bikes available (${st.station_status})
          </div>
          ${onSelectStation ? `<button data-station-id="${st.station_id}" style="
            background:#0d9488;color:#fff;border:none;border-radius:6px;
            padding:5px 10px;font-size:12px;font-weight:600;cursor:pointer;width:100%;
          ">Filter Bikes Here</button>` : ''}
        </div>
      `;
      marker.bindPopup(popupHtml);

      if (onSelectStation) {
        marker.on('popupopen', () => {
          const btn = document.querySelector(`button[data-station-id="${st.station_id}"]`);
          if (btn) {
            btn.onclick = () => onSelectStation(String(st.station_id));
          }
        });
      }
    });

    bikes.forEach((b) => {
      let lat = b.lat != null ? Number(b.lat) : null;
      let lng = b.lng != null ? Number(b.lng) : null;

      // Fallback to docked station coords with slight offset if bike has no direct GPS fix yet
      if ((lat == null || lng == null) && b.current_station_id) {
        const st = stations.find((s) => String(s.station_id) === String(b.current_station_id));
        if (st && st.latitude != null && st.longitude != null) {
          lat = Number(st.latitude) + ((b.bike_id % 5) - 2) * 0.00025;
          lng = Number(st.longitude) + ((b.bike_id % 3) - 1) * 0.00025;
        }
      }

      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
      bounds.push([lat, lng]);

      const badgeColor =
        b.bike_status === 'available' ? '#16a34a' : b.bike_status === 'rented' ? '#d97706' : '#dc2626';

      const icon = L.divIcon({
        className: 'custom-bike-pin',
        html: `<div style="
          padding:3px 7px;border-radius:999px;
          background:#0f172a;color:#fff;font-weight:700;font-size:11px;
          border:2px solid ${badgeColor};box-shadow:0 3px 10px rgba(15,23,42,0.25);
          white-space:nowrap;
        ">🚲 #${b.bike_id}</div>`,
        iconSize: [52, 24],
        iconAnchor: [26, 12],
      });

      const marker = L.marker([lat, lng], { icon }).addTo(layer);
      marker.bindPopup(`
        <div style="min-width:170px;font-family:Inter,sans-serif;">
          <div style="font-weight:700;font-size:13px;">${b.model_name || `Bike #${b.bike_id}`}</div>
          <div style="font-size:11px;color:#64748b;margin:2px 0 6px;">${b.qr_code} • ${b.hourly_rate} EGP/hr</div>
          <div style="font-size:11px;font-weight:700;color:${badgeColor};margin-bottom:6px;text-transform:capitalize;">
            ${b.bike_status}
          </div>
          <a href="/bikes/${b.bike_id}" style="
            display:inline-block;background:#0d9488;color:#fff;text-decoration:none;
            padding:5px 10px;border-radius:6px;font-size:12px;font-weight:600;
          ">View & Book</a>
        </div>
      `);
    });

    if (focusCoords && Number.isFinite(focusCoords[0]) && Number.isFinite(focusCoords[1])) {
      map.setView(focusCoords, 15);
    } else if (bounds.length > 0) {
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 15 });
    }
  }, [stations, bikes, onSelectStation, focusCoords]);

  return (
    <div
      ref={containerRef}
      style={{
        width: '100%',
        height,
        borderRadius: 'var(--radius)',
        overflow: 'hidden',
        border: '1px solid var(--border)',
        zIndex: 1,
      }}
    />
  );
}
