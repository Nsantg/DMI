"use client";

import React, { useEffect, useState } from "react";

interface Employee {
  id: string;
  name: string;
  email: string;
}

interface Props {
  open: boolean;
  employee: Employee | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function RestoreEmployeeModal({
  open,
  employee,
  onClose,
  onSuccess,
}: Readonly<Props>) {
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setRestoring(false);
    setError("");
  }, [open, employee]);

  if (!open || !employee) return null;

  async function handleRestore() {
    if (!employee) return;
    setRestoring(true);
    setError("");
    try {
      const res = await fetch(`/api/users/${employee.id}/restore`, {
        method: "PATCH",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Failed to restore employee");
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
      setRestoring(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={!restoring ? onClose : undefined}
      />

      {/* Panel */}
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl shadow-2xl p-6"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        {/* Ícono de restaurar */}
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: "#f0fdf4" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#16a34a"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
            />
          </svg>
        </div>

        {/* Título */}
        <h2 className="text-xl font-bold mb-2" style={{ color: "#111111" }}>
          Restore Employee
        </h2>

        {/* Mensaje */}
        <p className="text-sm mb-5" style={{ color: "#6b7280" }}>
          Are you sure you want to restore{" "}
          <span className="font-semibold" style={{ color: "#111111" }}>
            {employee.name}
          </span>
          ? They will become active again and appear in the employees list.
        </p>

        {/* Error */}
        {error && (
          <div
            className="text-sm rounded-lg px-3 py-2 mb-4"
            style={{
              backgroundColor: "#fef2f2",
              color: "#dc2626",
              border: "1px solid #fecaca",
            }}
          >
            {error}
          </div>
        )}

        {/* Acciones */}
        <div
          className="flex gap-2 pt-2"
          style={{ borderTop: "1px solid #f3f4f6" }}
        >
          <button
            type="button"
            onClick={onClose}
            disabled={restoring}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              border: "1px solid #d1d5db",
              color: "#374151",
              backgroundColor: "#ffffff",
              opacity: restoring ? 0.5 : 1,
              cursor: restoring ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRestore}
            disabled={restoring}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              backgroundColor: "#16a34a",
              color: "#ffffff",
              opacity: restoring ? 0.7 : 1,
              cursor: restoring ? "not-allowed" : "pointer",
              border: "none",
            }}
          >
            {restoring ? "Restoring…" : "Restore"}
          </button>
        </div>
      </div>
    </div>
  );
}

