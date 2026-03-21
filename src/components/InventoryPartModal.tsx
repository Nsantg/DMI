"use client";

import React, { useEffect, useState } from "react";
import { inventoryApi } from "@/lib/inventoryApi";
import {
  PartState,
  PartType,
  PART_STATE_LABELS,
  PART_TYPE_LABELS,
  type InventoryPart,
  type CreatePartDto,
  type UpdatePartDto,
} from "@/lib/inventoryTypes";

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface Props {
  open: boolean;
  /** Si viene con id → modo editar; si no → modo crear */
  initialData?: Partial<InventoryPart>;
  onClose: () => void;
  /** Se llama tras guardar exitosamente para refrescar la tabla */
  onSuccess: () => void;
}

// ─── Formulario vacío ─────────────────────────────────────────────────────────

const EMPTY = {
  partName:    "",
  sku:         "",
  partNumber:  "",
  description: "",
  quantity:    "0",
  price:       "",
  brand:       "",
  state:       "" as "" | PartState,
  type:        "" as "" | PartType,
};

// ─── Estilos reutilizables (patrón TicketAssignModal) ─────────────────────────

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

const selectStyle: React.CSSProperties = {
  ...inputStyle,
  cursor: "pointer",
};

const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "13px",
  fontWeight: 500,
  color: "#374151",
  marginBottom: "4px",
};

// ─── Componente ───────────────────────────────────────────────────────────────

export default function InventoryPartModal({
  open,
  initialData,
  onClose,
  onSuccess,
}: Props) {
  const isEditing = Boolean(initialData?.id);

  const [form,    setForm]    = useState(EMPTY);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState("");

  // Sincronizar con initialData cada vez que se abre el modal
  useEffect(() => {
    if (!open) return;
    setError("");
    setSaving(false);
    setForm({
      partName:    initialData?.partName    ?? "",
      sku:         initialData?.sku         ?? "",
      partNumber:  initialData?.partNumber  ?? "",
      description: initialData?.description ?? "",
      quantity:    String(initialData?.quantity ?? 0),
      price:       initialData?.price != null ? String(initialData.price) : "",
      brand:       initialData?.brand        ?? "",
      state:       initialData?.state        ?? "",
      type:        initialData?.type         ?? "",
    });
  }, [open, initialData]);

  if (!open) return null;

  function set<K extends keyof typeof EMPTY>(field: K, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    // Validaciones cliente
    if (!form.partName.trim()) { setError("Part name is required."); return; }
    if (!form.sku.trim()) { setError("SKU is required."); return; }
    if (!form.partNumber.trim()) { setError("Part number is required."); return; }
    if (!form.description.trim()) { setError("Description is required."); return; }
    if (!form.type)  { setError("Type is required.");  return; }
    if (!form.state) { setError("State is required."); return; }

    const qtyNum = Number.parseInt(form.quantity, 10);
    if (Number.isNaN(qtyNum) || qtyNum < 0) {
      setError("Quantity must be a whole number ≥ 0.");
      return;
    }

    const priceNum =
      form.price.trim() === ""
        ? null
        : Number.parseFloat(form.price);
    if (priceNum !== null && (Number.isNaN(priceNum) || priceNum < 0)) {
      setError("Price must be a number ≥ 0.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      if (isEditing && initialData?.id) {
        const payload: UpdatePartDto = {
          partName:    form.partName.trim(),
          sku:         form.sku.trim(),
          partNumber:  form.partNumber.trim(),
          description: form.description.trim(),
          quantity:    qtyNum,
          price:       priceNum,
          brand:       form.brand.trim() || null,
          state:       form.state as PartState,
          type:        form.type  as PartType,
        };
        await inventoryApi.update(initialData.id, payload);
      } else {
        const payload: CreatePartDto = {
          partName:    form.partName.trim(),
          sku:         form.sku.trim(),
          partNumber:  form.partNumber.trim(),
          description: form.description.trim(),
          quantity:    qtyNum,
          price:       priceNum,
          brand:       form.brand.trim() || null,
          state:       form.state as PartState,
          type:        form.type  as PartType,
        };
        await inventoryApi.create(payload);
      }
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
      setSaving(false);
    }
  }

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
        className="relative z-10 w-full max-w-lg rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        {/* Título */}
        <h2 className="text-xl font-bold mb-1" style={{ color: "#111111" }}>
          {isEditing ? "Edit Part" : "Add Part"}
        </h2>
        <p className="text-sm mb-5" style={{ color: "#6b7280" }}>
          {isEditing
            ? `Editing ${initialData?.partNumber ?? ""}`
            : "Fill in the fields below to add a new inventory part."}
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>
                Part Name <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                style={inputStyle}
                value={form.partName}
                onChange={(e) => set("partName", e.target.value)}
                placeholder="e.g. Smoke Detector"
                autoComplete="off"
                disabled={saving}
              />
            </div>
            <div>
              <label style={labelStyle}>
                SKU <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <input
                style={inputStyle}
                value={form.sku}
                onChange={(e) => set("sku", e.target.value.toUpperCase())}
                placeholder="e.g. SD-001"
                autoComplete="off"
                disabled={saving}
              />
            </div>
          </div>

          {/* Part Number */}
          <div>
            <label style={labelStyle}>
              Part Number <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input
              style={inputStyle}
              value={form.partNumber}
              onChange={(e) => set("partNumber", e.target.value.toUpperCase())}
              placeholder="e.g. DS-2CD2143G2-I"
              autoComplete="off"
              disabled={saving}
            />
          </div>

          {/* Description */}
          <div>
            <label style={labelStyle}>
              Description <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <textarea
              style={{
                ...inputStyle,
                resize: "vertical",
                minHeight: "68px",
                fontFamily: "inherit",
              }}
              value={form.description}
              onChange={(e) => set("description", e.target.value)}
              placeholder="Brief description of the part"
              rows={2}
              disabled={saving}
            />
          </div>

          {/* Type + State — grid 2 columnas */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>
                Type <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <select
                style={selectStyle}
                value={form.type}
                onChange={(e) => set("type", e.target.value)}
                disabled={saving}
              >
                <option value="">Select type…</option>
                {Object.entries(PART_TYPE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
            <div>
              <label style={labelStyle}>
                State <span style={{ color: "#dc2626" }}>*</span>
              </label>
              <select
                style={selectStyle}
                value={form.state}
                onChange={(e) => set("state", e.target.value)}
                disabled={saving}
              >
                <option value="">Select state…</option>
                {Object.entries(PART_STATE_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Brand */}
          <div>
            <label style={labelStyle}>Brand</label>
            <input
              style={inputStyle}
              value={form.brand}
              onChange={(e) => set("brand", e.target.value)}
              placeholder="e.g. Hikvision"
              disabled={saving}
            />
          </div>

          {/* Quantity + Price — grid 2 columnas */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div>
              <label style={labelStyle}>Quantity</label>
              <input
                type="number"
                min={0}
                step={1}
                style={inputStyle}
                value={form.quantity}
                onChange={(e) => set("quantity", e.target.value)}
                disabled={saving}
              />
            </div>
            <div>
              <label style={labelStyle}>Price (USD)</label>
              <input
                type="number"
                min={0}
                step={0.01}
                style={inputStyle}
                value={form.price}
                onChange={(e) => set("price", e.target.value)}
                placeholder="Optional"
                disabled={saving}
              />
            </div>
          </div>

          {/* Error — incluye 409 */}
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
            className="flex gap-2 pt-3"
            style={{ borderTop: "1px solid #f3f4f6" }}
          >
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="flex-1 rounded-lg py-2 text-sm font-medium transition-colors"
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
              disabled={saving}
              className="flex-1 rounded-lg py-2 text-sm font-medium transition-colors"
              style={{
                backgroundColor: "#2563eb",
                color: "#ffffff",
                opacity: saving ? 0.7 : 1,
                cursor: saving ? "not-allowed" : "pointer",
                border: "none",
              }}
            >
              {saving ? "Saving…" : (isEditing ? "Save Changes" : "Add Part")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
