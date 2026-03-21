"use client";

import { useState } from "react";
import type { ShiftDTO } from "@/service/EmployeeShiftsService";
import MapModal from "./MapModal";

function formatDuration(seconds: number | null): string {
  if (seconds === null) return "—";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  return [h, m, s].map((v) => String(v).padStart(2, "0")).join(":");
}

function formatTime(iso: string | null): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

interface Props {
  shift: ShiftDTO;
}

export default function ShiftCard({ shift }: Props) {
  const [mapOpen, setMapOpen] = useState(false);

  const markers: { lat: number; lng: number; label: "Start" | "End" }[] = [];
  if (shift.startLocation) {
    markers.push({ lat: shift.startLocation.lat, lng: shift.startLocation.lng, label: "Start" });
  }
  if (shift.endLocation) {
    markers.push({ lat: shift.endLocation.lat, lng: shift.endLocation.lng, label: "End" });
  }

  const hasMap = markers.length > 0;

  return (
    <>
      <div
        style={{
          backgroundColor: "#f9fafb",
          border: "1px solid #e5e7eb",
          borderRadius: "10px",
          padding: "14px 16px",
          marginBottom: "10px",
        }}
      >
        {/* Badge — mismo fondo para ambos, solo cambia el color del punto y texto */}
        <span
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "6px",
            fontSize: "12px",
            fontWeight: 600,
            color: shift.inProgress ? "#92400e" : "#166534",
            backgroundColor: shift.inProgress ? "#fef08a" : "#dcfce7",
            borderRadius: "20px",
            padding: "2px 10px",
            marginBottom: "10px",
          }}
        >
          <span
            style={{
              width: "8px",
              height: "8px",
              borderRadius: "50%",
              backgroundColor: shift.inProgress ? "#f59e0b" : "#16a34a",
              display: "inline-block",
            }}
          />
          {shift.inProgress ? "In progress" : "Completed"}
        </span>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px" }}>
          {/* Start */}
          <div>
            <p style={{ margin: 0, fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>START</p>
            <p style={{ margin: "4px 0 0", fontSize: "16px", fontWeight: 700, color: "#111" }}>
              {formatTime(shift.startedAt)}
            </p>
            <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6b7280" }}>
              📍 {shift.startLocation.lat.toFixed(5)}, {shift.startLocation.lng.toFixed(5)}
            </p>
            {shift.startLocation.accuracyM !== null && (
              <p style={{ margin: 0, fontSize: "11px", color: "#9ca3af" }}>±{shift.startLocation.accuracyM}m</p>
            )}
          </div>

          {/* End */}
          <div>
            <p style={{ margin: 0, fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>END</p>
            {shift.endedAt ? (
              <>
                <p style={{ margin: "4px 0 0", fontSize: "16px", fontWeight: 700, color: "#111" }}>
                  {formatTime(shift.endedAt)}
                </p>
                {shift.endLocation && (
                  <p style={{ margin: "2px 0 0", fontSize: "12px", color: "#6b7280" }}>
                    📍 {shift.endLocation.lat.toFixed(5)}, {shift.endLocation.lng.toFixed(5)}
                  </p>
                )}
                {shift.endLocation?.accuracyM !== null && shift.endLocation && (
                  <p style={{ margin: 0, fontSize: "11px", color: "#9ca3af" }}>±{shift.endLocation.accuracyM}m</p>
                )}
              </>
            ) : (
              <p style={{ margin: "4px 0 0", fontSize: "14px", color: "#9ca3af" }}>Ongoing...</p>
            )}
          </div>

          {/* Duration */}
          <div>
            <p style={{ margin: 0, fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>DURATION</p>
            <p style={{ margin: "4px 0 0", fontSize: "18px", fontWeight: 700, color: "#111", fontVariantNumeric: "tabular-nums" }}>
              {formatDuration(shift.durationSeconds)}
            </p>
          </div>
        </div>

        {hasMap && (
          <div style={{ marginTop: "12px" }}>
            <button
              onClick={() => setMapOpen(true)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "13px",
                fontWeight: 500,
                color: "#2563eb",
                backgroundColor: "#eff6ff",
                border: "1px solid #bfdbfe",
                borderRadius: "8px",
                padding: "6px 14px",
                cursor: "pointer",
              }}
            >
              🗺️ View on map
            </button>
          </div>
        )}
      </div>

      <MapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        markers={markers}
        title={`Shift — ${formatTime(shift.startedAt)}`}
      />
    </>
  );
}