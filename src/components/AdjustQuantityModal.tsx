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

export default function AdjustQuantityModal({
  open,
  part,
  onClose,
  onSuccess,
}: Props) {
  const [delta,   setDelta]   = useState("");
  const [reason,  setReason]  = useState("");
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");

  useEffect(() => {
    if (!open) return;
    setDelta("");
    setReason("");
    setError("");
    setSaving(false);
  }, [open, part]);

  if (!open || !part) return null;

  const deltaNum     = Number.parseInt(delta, 10);
  const validDelta   = delta.trim() !== "" && !Number.isNaN(deltaNum);
  const preview      = validDelta ? part.quantity + deltaNum : null;
  const wouldBeNeg   = preview !== null && preview < 0;
  const canConfirm   = validDelta && !wouldBeNeg && !saving;

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!canConfirm) return;
    const currentPart = part;
    if (!currentPart) return;

    setSaving(true);
    setError("");
    try {
      await inventoryApi.adjustQuantity(
        currentPart.id,
        deltaNum,
        reason.trim() || undefined,
      );
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
      setSaving(false);
    }
  }

  const inputStyle: React.CSSProperties = {
    width: "100%",
    borderRadius: "8px",
    border: "1px solid #d1d5db",
    backgroundColor: "#ffffff",
    color: "#111111",
    padding: "8px 12px",
    fontSize: "14px",
    outline: "none",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      {/* Overlay */}
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={!saving ? onClose : undefined}
      />

      {/* Panel */}
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl shadow-2xl p-6"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        {/* Título */}
        <h2 className="text-xl font-bold mb-1" style={{ color: "#111111" }}>
          Adjust Quantity
        </h2>

        {/* Info de la parte */}
        <div
          className="rounded-xl px-4 py-3 mb-5"
          style={{ backgroundColor: "#f9fafb", border: "1px solid #f3f4f6" }}
        >
          <p
            className="text-xs font-semibold uppercase tracking-wide mb-0.5"
            style={{ color: "#9ca3af" }}
          >
            Part
          </p>
          <p className="text-sm font-bold" style={{ color: "#111111" }}>
            {part.partNumber}
          </p>
          <p
            className="text-xs mt-0.5 line-clamp-1"
            style={{ color: "#6b7280" }}
          >
            {part.description}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-xs" style={{ color: "#6b7280" }}>
              Current quantity:
            </span>
            <span className="text-sm font-bold" style={{ color: "#111111" }}>
              {part.quantity}
            </span>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="flex flex-col gap-4">
          {/* Delta */}
          <div>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 500,
                color: "#374151",
                marginBottom: "4px",
              }}
            >
              Delta{" "}
              <span style={{ color: "#dc2626" }}>*</span>
              <span style={{ color: "#9ca3af", fontWeight: 400, marginLeft: "4px" }}>
                (+ to add, − to remove)
              </span>
            </label>
            <input
              type="number"
              step={1}
              style={{
                ...inputStyle,
                borderColor: wouldBeNeg ? "#f87171" : "#d1d5db",
              }}
              value={delta}
              onChange={(e) => setDelta(e.target.value)}
              placeholder="e.g. 5 or -2"
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus
              disabled={saving}
            />
            {/* Preview en tiempo real */}
            {validDelta && (
              <p
                className="text-xs mt-1.5 font-medium"
                style={{ color: wouldBeNeg ? "#dc2626" : "#6b7280" }}
              >
                New quantity:{" "}
                <span style={{ color: wouldBeNeg ? "#dc2626" : "#111111" }}>
                  {preview}
                </span>
                {wouldBeNeg && " — cannot be negative"}
              </p>
            )}
          </div>

          {/* Reason */}
          <div>
            <label
              style={{
                display: "block",
                fontSize: "13px",
                fontWeight: 500,
                color: "#374151",
                marginBottom: "4px",
              }}
            >
              Reason{" "}
              <span style={{ color: "#9ca3af", fontWeight: 400 }}>(optional)</span>
            </label>
            <input
              style={inputStyle}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. used in job #142"
              disabled={saving}
            />
          </div>

          {/* Error */}
          {error && (
            <div
              className="text-sm rounded-lg px-3 py-2"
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
              disabled={saving}
              className="flex-1 rounded-lg py-2 text-sm font-medium"
              style={{
                border: "1px solid #d1d5db",
                color: "#374151",
                backgroundColor: "#ffffff",
                opacity: saving ? 0.5 : 1,
                cursor: saving ? "not-allowed" : "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!canConfirm}
              className="flex-1 rounded-lg py-2 text-sm font-medium"
              style={{
                backgroundColor: "#2563eb",
                color: "#ffffff",
                opacity: canConfirm ? 1 : 0.45,
                cursor: canConfirm ? "pointer" : "not-allowed",
                border: "none",
              }}
            >
              {saving ? "Saving…" : "Confirm"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
