"use client";

import { useEffect, useRef } from "react";

interface MarkerData {
  lat: number;
  lng: number;
  label: "Start" | "End";
}

interface Props {
  open: boolean;
  onClose: () => void;
  markers: MarkerData[];
  title?: string;
}

export default function MapModal({ open, onClose, markers, title }: Props) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!open || !mapRef.current) return;

    // Destruir instancia previa si existe
    if (mapInstanceRef.current) {
      mapInstanceRef.current.remove();
      mapInstanceRef.current = null;
    }

    // Leaflet solo corre en browser
    import("leaflet").then((L) => {
      // Fix para el icono por defecto en Next.js
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
        iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
        shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
      });

      const validMarkers = markers.filter((m) => m.lat !== 0 || m.lng !== 0);
      if (validMarkers.length === 0) return;

      const center: [number, number] = [validMarkers[0].lat, validMarkers[0].lng];

      const map = L.map(mapRef.current!).setView(center, 15);
      mapInstanceRef.current = map;

      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap contributors",
      }).addTo(map);

      // Iconos personalizados
      const startIcon = L.divIcon({
        className: "",
        html: `<div style="
          width:28px;height:28px;border-radius:50%;
          background:#16a34a;border:3px solid #fff;
          box-shadow:0 2px 6px rgba(0,0,0,0.4);
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-size:12px;font-weight:bold;
        ">S</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const endIcon = L.divIcon({
        className: "",
        html: `<div style="
          width:28px;height:28px;border-radius:50%;
          background:#dc2626;border:3px solid #fff;
          box-shadow:0 2px 6px rgba(0,0,0,0.4);
          display:flex;align-items:center;justify-content:center;
          color:#fff;font-size:12px;font-weight:bold;
        ">E</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });

      const bounds: [number, number][] = [];

      validMarkers.forEach((m) => {
        const icon = m.label === "Start" ? startIcon : endIcon;
        L.marker([m.lat, m.lng], { icon })
          .addTo(map)
          .bindPopup(
            `<strong>${m.label}</strong><br/>${m.lat.toFixed(6)}, ${m.lng.toFixed(6)}`
          );
        bounds.push([m.lat, m.lng]);
      });

      // Línea entre start y end
      if (bounds.length === 2) {
        L.polyline(bounds, { color: "#6b7280", dashArray: "6 4", weight: 2 }).addTo(map);
        map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40] });
      }
    });

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [open, markers]);

  if (!open) return null;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {/* Backdrop */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundColor: "rgba(0,0,0,0.5)",
        }}
        onClick={onClose}
      />

      {/* Modal */}
      <div
        style={{
          position: "relative",
          zIndex: 10,
          backgroundColor: "#fff",
          borderRadius: "16px",
          overflow: "hidden",
          width: "min(600px, 95vw)",
          boxShadow: "0 20px 60px rgba(0,0,0,0.3)",
        }}
      >
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "14px 18px",
            borderBottom: "1px solid #e5e7eb",
          }}
        >
          <span style={{ fontWeight: 600, fontSize: "15px", color: "#111" }}>
            {title ?? "Shift location"}
          </span>
          <button
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "20px",
              color: "#6b7280",
              lineHeight: 1,
            }}
            aria-label="Close map"
          >
            ×
          </button>
        </div>

        {/* Legend */}
        <div
          style={{
            display: "flex",
            gap: "16px",
            padding: "8px 18px",
            backgroundColor: "#f9fafb",
            borderBottom: "1px solid #e5e7eb",
            fontSize: "12px",
            color: "#374151",
          }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                backgroundColor: "#16a34a",
                display: "inline-block",
              }}
            />
            Start
          </span>
          <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span
              style={{
                width: "14px",
                height: "14px",
                borderRadius: "50%",
                backgroundColor: "#dc2626",
                display: "inline-block",
              }}
            />
            End
          </span>
        </div>

        {/* Mapa */}
        <div ref={mapRef} style={{ height: "380px", width: "100%" }} />
      </div>
    </div>
  );
}
