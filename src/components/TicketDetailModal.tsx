import React, { useEffect, useState } from "react";
import { ticketsApi, ServiceTicket, TicketStatus, STATUS_LABELS, STATUS_COLORS } from "@/lib/ticketsApi";
import { FiMail, FiPhone } from "react-icons/fi";

function StatusBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[status]}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    weekday: "short", month: "short", day: "2-digit",
    year: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

function getInitials(name: string) {
  return name.split(" ").slice(0, 2).map((n) => n[0]?.toUpperCase() ?? "").join("");
}

interface Props {
  open: boolean;
  ticketId: string | null;
  onClose: () => void;
  onEdit: (ticket: ServiceTicket) => void;
  onAssign: (ticket: ServiceTicket) => void;
}

export default function TicketDetailModal({ open, ticketId, onClose, onEdit, onAssign }: Props) {
  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [loading, setLoading] = useState(false);
  const [newStatus, setNewStatus] = useState<TicketStatus>(TicketStatus.OPEN);
  const [savingStatus, setSavingStatus] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !ticketId) return;
    setLoading(true);
    setError("");
    ticketsApi.get(ticketId)
      .then((data) => { setTicket(data); setNewStatus(data.status); })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [open, ticketId]);

  const handleStatusSave = async () => {
    if (!ticket || newStatus === ticket.status) return;
    setSavingStatus(true);
    try {
      const updated = await ticketsApi.update(ticket.id, { status: newStatus });
      setTicket(updated);
      setNewStatus(updated.status);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl shadow-2xl p-6 max-h-[90vh] overflow-y-auto" style={{ backgroundColor: "#ffffff", colorScheme: "light" }}>
        {loading ? (
          <p className="text-center text-gray-500 py-8">Loading…</p>
        ) : error || !ticket ? (
          <p className="text-center py-8" style={{ color: "#dc2626" }}>{error || "Ticket not found"}</p>
        ) : (
          <>
            {/* Header */}
            <div className="flex items-start justify-between gap-2 mb-5">
              <div>
                <h2 className="text-xl font-bold" style={{ color: "#111111" }}>{ticket.customerName}</h2>
                <p className="text-xs font-mono mt-0.5" style={{ color: "#9ca3af" }}>#{ticket.id.slice(0, 8).toUpperCase()}</p>
              </div>
              <StatusBadge status={ticket.status} />
            </div>

            {/* Info */}
            <div className="rounded-xl border p-4 mb-3 space-y-3" style={{ borderColor: "#e5e7eb" }}>
              <p className="text-xs font-semibold" style={{ color: "#374151" }}>Ticket Info</p>
              <div>
                <p className="text-xs" style={{ color: "#9ca3af" }}>Customer</p>
                <p className="text-sm font-medium" style={{ color: "#111111" }}>{ticket.customerName}</p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "#9ca3af" }}>Scheduled</p>
                <p className="text-sm font-medium" style={{ color: "#111111" }}>{formatDate(ticket.scheduledAt)}</p>
              </div>
              <div>
                <p className="text-xs" style={{ color: "#9ca3af" }}>Created</p>
                <p className="text-sm" style={{ color: "#6b7280" }}>{formatDate(ticket.createdAt)}</p>
              </div>
            </div>

            {/* Status */}
            <div className="rounded-xl border p-4 mb-3" style={{ borderColor: "#e5e7eb" }}>
              <p className="text-xs font-semibold mb-2" style={{ color: "#374151" }}>Change Status</p>
              <div className="flex gap-2">
                <select
                  className="flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  style={{ backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" }}
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as TicketStatus)}
                  disabled={savingStatus}
                >
                  {Object.entries(STATUS_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
                <button
                  onClick={handleStatusSave}
                  disabled={savingStatus || newStatus === ticket.status}
                  className="px-4 py-2 rounded-lg text-sm font-medium"
                  style={{ backgroundColor: "#2563eb", color: "#ffffff", opacity: (savingStatus || newStatus === ticket.status) ? 0.5 : 1 }}
                >
                  {savingStatus ? "Saving…" : "Save"}
                </button>
              </div>
            </div>

            {/* Technicians */}
            <div className="rounded-xl border p-4 mb-5" style={{ borderColor: "#e5e7eb" }}>
              <p className="text-xs font-semibold mb-3" style={{ color: "#374151" }}>
                Assigned Technicians ({ticket.assignments?.length ?? 0})
              </p>
              {!ticket.assignments?.length ? (
                <p className="text-sm text-center py-3" style={{ color: "#9ca3af" }}>No technicians assigned yet</p>
              ) : ticket.assignments.map((a) => {
                const name = a.technician?.userInfo
                  ? `${a.technician.userInfo.name} ${a.technician.userInfo.lastName}`.trim()
                  : a.technician?.email ?? "Unknown";
                return (
                  <div key={a.id} className="flex items-center gap-3 mb-2">
                    <div className="w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold shrink-0" style={{ backgroundColor: "#f3f4f6", color: "#374151" }}>
                      {getInitials(name)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate" style={{ color: "#111111" }}>{name}</p>
                      {a.technician?.email && (
                        <p className="text-xs flex items-center gap-1 truncate" style={{ color: "#9ca3af" }}>
                          <FiMail className="w-3 h-3" />{a.technician.email}
                        </p>
                      )}
                      {a.technician?.userInfo?.cellphone && (
                        <p className="text-xs flex items-center gap-1" style={{ color: "#9ca3af" }}>
                          <FiPhone className="w-3 h-3" />{a.technician.userInfo.cellphone}
                        </p>
                      )}
                    </div>
                    {a.isPrimary && (
                      <span className="ml-auto text-xs px-2 py-0.5 rounded-full font-medium shrink-0" style={{ backgroundColor: "#eff6ff", color: "#2563eb" }}>Primary</span>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Actions */}
            <div className="flex gap-2">
              <button
                onClick={() => onEdit(ticket)}
                className="flex-1 rounded-lg py-2 text-sm font-medium"
                style={{ border: "1px solid #d1d5db", color: "#374151", backgroundColor: "#ffffff" }}
              >
                ✏️ Edit Ticket
              </button>
              <button
                onClick={() => onAssign(ticket)}
                className="flex-1 rounded-lg py-2 text-sm font-medium"
                style={{ backgroundColor: "#2563eb", color: "#ffffff" }}
              >
                👤 Manage Assignment
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}