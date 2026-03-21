"use client";

import { useState } from "react";
import type { ShiftDayDTO } from "@/service/EmployeeShiftsService";
import ShiftCard from "./ShiftCard";

interface Props {
  day: ShiftDayDTO;
  defaultOpen?: boolean;
}

function formatDateLabel(dateStr: string): string {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(d);
}

export default function ShiftDayAccordion({ day, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const hasActive = day.shifts.some((s) => s.inProgress);

  return (
    <div
      style={{
        backgroundColor: "#ffffff",
        borderRadius: "12px",
        boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        marginBottom: "12px",
        overflow: "hidden",
      }}
    >
      {/* Header */}
      <button
        onClick={() => setOpen((p) => !p)}
        aria-expanded={open}
        style={{
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "14px 18px",
          background: "none",
          border: "none",
          cursor: "pointer",
          textAlign: "left",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <span style={{ fontSize: "14px", color: "#6b7280" }}>{open ? "▾" : "▸"}</span>
          <span style={{ fontWeight: 600, fontSize: "15px", color: "#111", textTransform: "capitalize" }}>
            {formatDateLabel(day.date)}
          </span>
          {hasActive && (
            <span
              style={{
                width: "8px",
                height: "8px",
                borderRadius: "50%",
                backgroundColor: "#f59e0b",
                display: "inline-block",
              }}
              title="Active shift"
            />
          )}
        </div>
        <span
          style={{
            fontSize: "12px",
            color: "#6b7280",
            backgroundColor: "#f3f4f6",
            borderRadius: "20px",
            padding: "2px 10px",
          }}
        >
          {day.shifts.length} shift{day.shifts.length !== 1 ? "s" : ""}
        </span>
      </button>

      {/* Body */}
      {open && (
        <div style={{ padding: "0 16px 14px" }}>
          {day.shifts.map((shift) => (
            <ShiftCard key={shift.id} shift={shift} />
          ))}
        </div>
      )}
    </div>
  );
}