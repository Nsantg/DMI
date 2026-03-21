"use client";

import { useCallback, useEffect, useState } from "react";
import type { GetEmployeeShiftsResponseDTO } from "@/service/EmployeeShiftsService";
import ShiftDayAccordion from "./ShiftDayAccordion";

interface Props {
  employeeId: string;
}

export default function EmployeeShiftHistory({ employeeId }: Props) {
  const [data, setData] = useState<GetEmployeeShiftsResponseDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const fetchShifts = useCallback(
    async (targetPage: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/admin/employees/${employeeId}/shifts?page=${targetPage}&limit=10`,
          { credentials: "include" }
        );

        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.error?.message ?? `Error ${res.status}`);
        }

        const json: GetEmployeeShiftsResponseDTO = await res.json();
        setData(json);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unexpected error");
      } finally {
        setLoading(false);
      }
    },
    [employeeId]
  );

  useEffect(() => {
    fetchShifts(page);
  }, [fetchShifts, page]);

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div style={{ padding: "24px 0" }}>
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            style={{
              height: "56px",
              backgroundColor: "#e5e7eb",
              borderRadius: "12px",
              marginBottom: "12px",
              animation: "pulse 1.5s ease-in-out infinite",
            }}
          />
        ))}
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────────
  if (error) {
    return (
      <div
        style={{
          backgroundColor: "#fef2f2",
          border: "1px solid #fecaca",
          borderRadius: "12px",
          padding: "20px",
          textAlign: "center",
          color: "#dc2626",
        }}
      >
        <p style={{ margin: "0 0 12px", fontWeight: 600 }}>Failed to load shifts</p>
        <p style={{ margin: "0 0 16px", fontSize: "14px", color: "#6b7280" }}>{error}</p>
        <button
          onClick={() => fetchShifts(page)}
          style={{
            backgroundColor: "#dc2626",
            color: "#fff",
            border: "none",
            borderRadius: "8px",
            padding: "8px 20px",
            cursor: "pointer",
            fontWeight: 600,
          }}
        >
          Retry
        </button>
      </div>
    );
  }

  // ── Empty ────────────────────────────────────────────────────────────────────
  if (!data || data.days.length === 0) {
    return (
      <div
        style={{
          textAlign: "center",
          padding: "48px 20px",
          color: "#6b7280",
          backgroundColor: "#ffffff",
          borderRadius: "12px",
          boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
        }}
      >
        <div style={{ fontSize: "40px", marginBottom: "12px" }}>🗓</div>
        <p style={{ margin: 0, fontWeight: 500 }}>No shift records</p>
        <p style={{ margin: "4px 0 0", fontSize: "14px" }}>
          This employee has no recorded shifts.
        </p>
      </div>
    );
  }

  const { days, pagination } = data;
  const pageLabel = `Page ${pagination.page} of ${pagination.totalPages} — ${pagination.total} record${pagination.total !== 1 ? 's' : ''}`;

  // ── Content ──────────────────────────────────────────────────────────────────
  return (
    <div>
      {days.map((day, idx) => (
        <ShiftDayAccordion key={day.date} day={day} defaultOpen={idx === 0} />
      ))}

      {/* Paginación */}
      {pagination.totalPages > 1 && (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginTop: "16px",
            padding: "12px 0",
          }}
        >
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            style={{
              padding: "8px 18px",
              borderRadius: "8px",
              border: "1px solid #d1d5db",
              backgroundColor: page <= 1 ? "#f3f4f6" : "#ffffff",
              color: page <= 1 ? "#9ca3af" : "#374151",
              cursor: page <= 1 ? "default" : "pointer",
              fontWeight: 500,
            }}
          >
            ← Previous
          </button>

          <span style={{ fontSize: "14px", color: "#6b7280" }}>
            {pageLabel}
          </span>

          <button
            disabled={page >= pagination.totalPages}
            onClick={() => setPage((p) => p + 1)}
            style={{
              padding: "8px 18px",
              borderRadius: "8px",
              border: "1px solid #d1d5db",
              backgroundColor:
                page >= pagination.totalPages ? "#f3f4f6" : "#ffffff",
              color:
                page >= pagination.totalPages ? "#9ca3af" : "#374151",
              cursor:
                page >= pagination.totalPages ? "default" : "pointer",
              fontWeight: 500,
            }}
          >
            Next →
          </button>
        </div>
      )}
    </div>
  );
}