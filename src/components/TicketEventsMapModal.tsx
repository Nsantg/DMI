"use client";

import { useEffect, useRef } from "react";
import { TicketEventType } from "@/lib/ticketsApi";

interface TicketEventMarker {
  eventType: TicketEventType;
  eventAt: string;
  lat: number;
  lng: number;
}

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  markers: TicketEventMarker[];
}

const EVENT_META: Record<
  TicketEventType,
  { label: string; short: string; color: string }
> = {
  LEFT_TO_JOB: { label: "Left to job", short: "L", color: "#2563eb" },
  ARRIVED_AT_SITE: { label: "Arrived at site", short: "A", color: "#f59e0b" },
  JOB_STARTED: { label: "Job started", short: "S", color: "#16a34a" },
  JOB_COMPLETED: { label: "Job completed", short: "C", color: "#7c3aed" },
};

export default function TicketEventsMapModal({ open, onClose, title, markers }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const validMarkers = markers.filter((m) => Number.isFinite(m.lat) && Number.isFinite(m.lng));

  useEffect(() => {
    if (!open || !mapRef.current) return;
    let resizeTimeout: ReturnType<typeof setTimeout> | null = null;

    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    import("leaflet").then((L) => {
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      if (validMarkers.length === 0) return;

      const map = L.map(mapRef.current!).setView([validMarkers[0].lat, validMarkers[0].lng], 14);
      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      const bounds: [number, number][] = [];
      validMarkers.forEach((marker) => {
        const meta = EVENT_META[marker.eventType];
        const icon = L.divIcon({
          className: "",
          html: `<div style="
            width:28px;height:28px;border-radius:50%;
            background:${meta.color};border:3px solid #fff;
            box-shadow:0 2px 6px rgba(0,0,0,0.4);
            display:flex;align-items:center;justify-content:center;
            color:#fff;font-size:12px;font-weight:bold;
          ">${meta.short}</div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        });

        L.marker([marker.lat, marker.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<strong>${meta.label}</strong><br/>${new Date(marker.eventAt).toLocaleString()}<br/>${marker.lat.toFixed(
              6
            )}, ${marker.lng.toFixed(6)}`
          );
        bounds.push([marker.lat, marker.lng]);
      });

      if (bounds.length > 1) {
        L.polyline(bounds, { color: "#6b7280", dashArray: "6 4", weight: 2 }).addTo(map);
        map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40] });
      }

      // Leaflet inside modals can render with partial tiles until layout settles.
      resizeTimeout = setTimeout(() => {
        map.invalidateSize(true);
      }, 120);
    });

    return () => {
      if (resizeTimeout) clearTimeout(resizeTimeout);
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [open, validMarkers]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50" onClick={onClose} />
      <div className="relative z-10 bg-white rounded-2xl overflow-hidden w-[min(760px,95vw)] shadow-2xl">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
          <span className="font-semibold text-sm text-gray-900">{title}</span>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 text-lg leading-none"
            aria-label="Close map"
          >
            ×
          </button>
        </div>

        <div className="flex flex-wrap gap-3 px-4 py-2 bg-gray-50 border-b border-gray-200 text-xs text-gray-700">
          {Object.values(EVENT_META).map((meta) => (
            <span key={meta.label} className="inline-flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-3 rounded-full"
                style={{ backgroundColor: meta.color }}
              />
              {meta.label}
            </span>
          ))}
        </div>

        {validMarkers.length === 0 ? (
          <div className="h-[220px] w-full grid place-items-center text-sm text-gray-500 px-6 text-center">
            No GPS points available yet for this technician on this ticket.
          </div>
        ) : (
          <div ref={mapRef} className="h-[420px] w-full" />
        )}
      </div>
    </div>
  );
}
