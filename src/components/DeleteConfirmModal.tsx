"use client";

import React, { useEffect, useState } from "react";
import { inventoryApi } from "@/lib/inventoryApi";
import { type InventoryPart } from "@/lib/inventoryTypes";

interface Props {
  open: boolean;
  part: InventoryPart | null;
  onClose: () => void;
  onSuccess: () => void;
}

export default function DeleteConfirmModal({
  open,
  part,
  onClose,
  onSuccess,
}: Readonly<Props>) {
  const [deleting, setDeleting] = useState(false);
  const [error,    setError]    = useState("");

  useEffect(() => {
    if (!open) return;
    setDeleting(false);
    setError("");
  }, [open, part]);

  if (!open || !part) return null;

  async function handleDeactivate() {
    if (!part) return;
    setDeleting(true);
    setError("");
    try {
      await inventoryApi.delete(part.id);
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={!deleting ? onClose : undefined}
      />

      {/* Panel */}
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl shadow-2xl p-6"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        {/* Ícono de advertencia */}
        <div
          className="w-12 h-12 rounded-full flex items-center justify-center mb-4"
          style={{ backgroundColor: "#fef2f2" }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="#dc2626"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
            />
          </svg>
        </div>

        {/* Título */}
        <h2 className="text-xl font-bold mb-2" style={{ color: "#111111" }}>
          Deactivate Part
        </h2>

        {/* Mensaje */}
        <p className="text-sm mb-5" style={{ color: "#6b7280" }}>
          Are you sure you want to deactivate{" "}
          <span className="font-semibold" style={{ color: "#111111" }}>
            {part.partNumber}
          </span>
          ? It will be hidden from the active inventory but its history will be
          preserved.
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
            disabled={deleting}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              border: "1px solid #d1d5db",
              color: "#374151",
              backgroundColor: "#ffffff",
              opacity: deleting ? 0.5 : 1,
              cursor: deleting ? "not-allowed" : "pointer",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDeactivate}
            disabled={deleting}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              backgroundColor: "#dc2626",
              color: "#ffffff",
              opacity: deleting ? 0.7 : 1,
              cursor: deleting ? "not-allowed" : "pointer",
              border: "none",
            }}
          >
            {deleting ? "Deactivating…" : "Deactivate"}
          </button>
        </div>
      </div>
    </div>
  );
}

