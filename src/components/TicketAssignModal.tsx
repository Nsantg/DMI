import React, { useEffect, useState } from "react";
import { ticketsApi, employeesApi, ServiceTicket, TechnicianInfo } from "@/lib/ticketsApi";
import type { TicketRow } from "@/hooks/useTickets";
import { FiSearch, FiCheck } from "react-icons/fi";

function getFullName(t: TechnicianInfo) {
  if (t.userInfo) return `${t.userInfo.name} ${t.userInfo.lastName}`.trim();
  return t.email;
}

function getInitials(name: string) {
  return name.split(" ").slice(0, 2).map((n) => n[0]?.toUpperCase() ?? "").join("");
}

interface Props {
  open: boolean;
  ticket: ServiceTicket | TicketRow | null;
  onClose: () => void;
  onSave: () => void;
}

export default function TicketAssignModal({ open, ticket, onClose, onSave }: Props) {
  const [allTechs, setAllTechs]             = useState<TechnicianInfo[]>([]);
  const [selected, setSelected]             = useState<Set<string>>(new Set());
  // IDs que YA estaban asignados al abrir el modal (obtenidos del GET fresco)
  const [originalIds, setOriginalIds]       = useState<Set<string>>(new Set());
  const [search, setSearch]                 = useState("");
  const [loading, setLoading]               = useState(false);
  const [saving, setSaving]                 = useState(false);
  const [error, setError]                   = useState("");

  useEffect(() => {
    if (!open || !ticket) return;

    setLoading(true);
    setError("");
    setSearch("");
    setSaving(false);

    // Fetch en paralelo: lista de employees + ticket fresco con assignments reales
    Promise.all([
      employeesApi.list(),
      ticketsApi.get(ticket.id),   // ← trae assignments completos, no solo technicianCount
    ])
      .then(([techs, freshTicket]) => {
        setAllTechs(techs);
        const ids = new Set(freshTicket.assignments?.map((a) => a.technicianId) ?? []);
        setOriginalIds(ids);
        setSelected(new Set(ids)); // iniciar selección con los ya asignados
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, ticket]);

  const toggle = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSave = async () => {
    if (!ticket) return;
    setSaving(true);
    setError("");

    // Calcular diff contra los IDs originales del GET fresco
    const technicianIdsToAdd    = [...selected].filter((id) => !originalIds.has(id));
    const technicianIdsToRemove = [...originalIds].filter((id) => !selected.has(id));

    try {
      await ticketsApi.assign(ticket.id, { technicianIdsToAdd, technicianIdsToRemove });
      onSave();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save");
      setSaving(false);
    }
  };

  const filtered = allTechs.filter((t) => {
    const q = search.toLowerCase();
    return getFullName(t).toLowerCase().includes(q) || t.email.toLowerCase().includes(q);
  });

  if (!open || !ticket) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div
        className="absolute inset-0"
        style={{ backgroundColor: "rgba(0,0,0,0.4)" }}
        onClick={!saving ? onClose : undefined}
      />
      <div
        className="relative z-10 w-full max-w-md rounded-2xl shadow-2xl p-6"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        <h2 className="text-xl font-bold mb-1" style={{ color: "#111111" }}>
          Manage Assignment
        </h2>
        <p className="text-sm mb-4" style={{ color: "#6b7280" }}>
          {ticket.customerName}
        </p>

        <div className="flex items-center justify-between mb-3">
          <p className="text-xs font-semibold" style={{ color: "#374151" }}>
            Select Technicians
          </p>
          <span className="text-xs" style={{ color: "#9ca3af" }}>
            {selected.size} selected
          </span>
        </div>

        <div className="relative mb-3">
          <FiSearch
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4"
            style={{ color: "#9ca3af" }}
          />
          <input
            className="w-full rounded-lg border pl-9 pr-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
            style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
            placeholder="Search technician…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div
          className="flex flex-col gap-1 mb-4 overflow-y-auto"
          style={{ maxHeight: "260px" }}
        >
          {loading ? (
            <p className="text-center py-6 text-sm" style={{ color: "#9ca3af" }}>
              Loading…
            </p>
          ) : filtered.length === 0 ? (
            <p className="text-center py-6 text-sm" style={{ color: "#9ca3af" }}>
              No employees found
            </p>
          ) : (
            filtered.map((t) => {
              const isSelected = selected.has(t.id);
              const name = getFullName(t);
              return (
                <button
                  key={t.id}
                  onClick={() => toggle(t.id)}
                  disabled={saving}
                  className="flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: isSelected ? "#eff6ff" : "transparent",
                    border: isSelected ? "1px solid #bfdbfe" : "1px solid transparent",
                  }}
                >
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0"
                    style={{ backgroundColor: "#f3f4f6", color: "#374151" }}
                  >
                    {getInitials(name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate" style={{ color: "#111111" }}>
                      {name}
                    </p>
                    <p className="text-xs truncate" style={{ color: "#9ca3af" }}>
                      {t.email}
                    </p>
                  </div>
                  <div
                    className="w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isSelected ? "#2563eb" : "transparent",
                      borderColor: isSelected ? "#2563eb" : "#d1d5db",
                    }}
                  >
                    {isSelected && (
                      <FiCheck className="w-3 h-3" style={{ color: "#ffffff" }} strokeWidth={3} />
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {error && (
          <div
            className="mb-3 text-sm rounded-lg px-3 py-2"
            style={{
              backgroundColor: "#fef2f2",
              color: "#dc2626",
              border: "1px solid #fecaca",
            }}
          >
            {error}
          </div>
        )}

        <div className="flex gap-2 pt-2" style={{ borderTop: "1px solid #f3f4f6" }}>
          <button
            onClick={onClose}
            disabled={saving}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              border: "1px solid #d1d5db",
              color: "#374151",
              backgroundColor: "#ffffff",
              opacity: saving ? 0.5 : 1,
            }}
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex-1 rounded-lg py-2 text-sm font-medium"
            style={{
              backgroundColor: "#2563eb",
              color: "#ffffff",
              opacity: saving || loading ? 0.7 : 1,
            }}
          >
            {saving ? "Saving…" : "Save Assignment"}
          </button>
        </div>
      </div>
    </div>
  );
}