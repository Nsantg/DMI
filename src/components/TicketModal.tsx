import React, { useState, useEffect } from "react";
import {
  ticketsApi,
  TicketStatus,
  ServiceReportType,
  InitiationDeviceType,
  AnnunciatingDeviceType,
  NacsSystemState,
  STATUS_LABELS,
  SERVICE_REPORT_TYPE_LABELS,
  INITIATION_DEVICE_TYPE_LABELS,
  ANNUNCIATING_DEVICE_TYPE_LABELS,
  NACS_SYSTEM_STATE_LABELS,
} from "@/lib/ticketsApi";
import type { ServiceTicket } from "@/lib/ticketsApi";
import type { TicketRow } from "@/hooks/useTickets";

interface TicketModalProps {
  open: boolean;
  onClose: () => void;
  onSave: () => void;
  initialData?: ServiceTicket | TicketRow;
}

function toDatetimeLocal(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Retorna la fecha/hora actual en formato datetime-local (hora del browser) */
function nowDatetimeLocal(): string {
  return toDatetimeLocal(new Date().toISOString());
}

const emptyForm = {
  customerName: "",
  scheduledAt: "",
  status: TicketStatus.OPEN,
  accountNumber: "",
  system: "",
  serviceReportType: "" as ServiceReportType | "",
  address: "",
  panel: "",
  model: "",
  requestedBy: "",
  phoneNumber: "",
  cellphoneNumber: "",
  panelLocation: "",
  acAdapterLocation: "",
  reasonForCall: "",
  fireAlarmInspectionEnabled: false,
  systemInTest: false,
  techniciansOnTest: "",
  visualInspectionNotes: "",
  batteryStickerDate: "",
  initiationDeviceType: "" as InitiationDeviceType | "",
  initiationDeviceCount: "",
  annunciatingDeviceType: "" as AnnunciatingDeviceType | "",
  annunciatingDeviceCount: "",
  nacsSystemState: "" as NacsSystemState | "",
  nacsComments: "",
};

export default function TicketModal({ open, onClose, onSave, initialData }: TicketModalProps) {
  const [form, setForm] = useState({ ...emptyForm, scheduledAt: nowDatetimeLocal() });
  const [showAdditional, setShowAdditional] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (initialData) {
      setForm({
        customerName:      initialData.customerName || "",
        scheduledAt:       initialData.scheduledAt ? toDatetimeLocal(initialData.scheduledAt) : nowDatetimeLocal(),
        status:            initialData.status || TicketStatus.OPEN,
        accountNumber:     initialData.accountNumber     || "",
        system:            initialData.system            || "",
        serviceReportType: (initialData.serviceReportType as ServiceReportType) || "",
        address:           initialData.address           || "",
        panel:             initialData.panel             || "",
        model:             initialData.model             || "",
        requestedBy:       initialData.requestedBy       || "",
        phoneNumber:       initialData.phoneNumber       || "",
        cellphoneNumber:   initialData.cellphoneNumber   || "",
        panelLocation:     initialData.panelLocation     || "",
        acAdapterLocation: initialData.acAdapterLocation || "",
        reasonForCall:     initialData.reasonForCall     || "",
        fireAlarmInspectionEnabled: initialData.fireAlarmInspectionEnabled ?? false,
        systemInTest: initialData.fireAlarmInspection?.systemInTest ?? false,
        techniciansOnTest: initialData.fireAlarmInspection?.techniciansOnTest?.toString() ?? "",
        visualInspectionNotes: initialData.fireAlarmInspection?.visualInspectionNotes ?? "",
        batteryStickerDate: initialData.fireAlarmInspection?.batteryStickerDate ?? "",
        initiationDeviceType: initialData.fireAlarmInspection?.initiationDeviceType ?? "",
        initiationDeviceCount: initialData.fireAlarmInspection?.initiationDeviceCount?.toString() ?? "",
        annunciatingDeviceType: initialData.fireAlarmInspection?.annunciatingDeviceType ?? "",
        annunciatingDeviceCount: initialData.fireAlarmInspection?.annunciatingDeviceCount?.toString() ?? "",
        nacsSystemState: initialData.fireAlarmInspection?.nacsSystemState ?? "",
        nacsComments: initialData.fireAlarmInspection?.nacsComments ?? "",
      });
    } else {
      setForm({ ...emptyForm, scheduledAt: nowDatetimeLocal() });
    }
    setError("");
    setShowAdditional(false);
  }, [initialData, open]);

  if (!open) return null;

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) { setError("Customer name is required."); return; }
    if (!form.scheduledAt) { setError("Scheduled date & time is required."); return; }
    setLoading(true);
    setError("");
    try {
      const hasCompleteInspection =
        !!form.techniciansOnTest &&
        Number(form.techniciansOnTest) >= 1 &&
        !!form.visualInspectionNotes.trim() &&
        !!form.batteryStickerDate &&
        !!form.initiationDeviceType &&
        form.initiationDeviceCount !== "" &&
        Number(form.initiationDeviceCount) >= 0 &&
        !!form.annunciatingDeviceType &&
        form.annunciatingDeviceCount !== "" &&
        Number(form.annunciatingDeviceCount) >= 0 &&
        !!form.nacsSystemState &&
        !!form.nacsComments.trim();

      const payload = {
        customerName:      form.customerName.trim(),
        scheduledAt:       new Date(form.scheduledAt).toISOString(),
        status:            form.status,
        accountNumber:     form.accountNumber.trim()     || undefined,
        system:            form.system.trim()            || undefined,
        serviceReportType: (form.serviceReportType as ServiceReportType) || undefined,
        address:           form.address.trim()           || undefined,
        panel:             form.panel.trim()             || undefined,
        model:             form.model.trim()             || undefined,
        requestedBy:       form.requestedBy.trim()       || undefined,
        phoneNumber:       form.phoneNumber.trim()       || undefined,
        cellphoneNumber:   form.cellphoneNumber.trim()   || undefined,
        panelLocation:     form.panelLocation.trim()     || undefined,
        acAdapterLocation: form.acAdapterLocation.trim() || undefined,
        reasonForCall:     form.reasonForCall.trim()     || undefined,
        fireAlarmInspectionEnabled: form.fireAlarmInspectionEnabled,
        fireAlarmInspection: form.fireAlarmInspectionEnabled && hasCompleteInspection
          ? {
              systemInTest: form.systemInTest,
              techniciansOnTest: Number(form.techniciansOnTest),
              visualInspectionNotes: form.visualInspectionNotes.trim(),
              batteryStickerDate: form.batteryStickerDate,
              initiationDeviceType: form.initiationDeviceType as InitiationDeviceType,
              initiationDeviceCount: Number(form.initiationDeviceCount),
              annunciatingDeviceType: form.annunciatingDeviceType as AnnunciatingDeviceType,
              annunciatingDeviceCount: Number(form.annunciatingDeviceCount),
              nacsSystemState: form.nacsSystemState as NacsSystemState,
              nacsComments: form.nacsComments.trim(),
            }
          : undefined,
      };
      if (initialData?.id) {
        await ticketsApi.update(initialData.id, payload);
      } else {
        await ticketsApi.create(payload);
      }
      onSave();
      onClose();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Error saving ticket");
    } finally {
      setLoading(false);
    }
  };

  const inputClass = "w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500";
  const inputStyle = { backgroundColor: "#ffffff", color: "#111111", borderColor: "#d1d5db" };
  const labelClass = "block text-xs font-semibold mb-1";
  const labelStyle = { color: "#374151" };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0" style={{ backgroundColor: "rgba(0,0,0,0.4)" }} onClick={onClose} />
      <div
        className="relative z-10 w-full max-w-lg rounded-2xl shadow-2xl p-8 max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: "#ffffff", colorScheme: "light" }}
      >
        <h2 className="text-xl font-bold mb-6" style={{ color: "#111111" }}>
          {initialData?.id ? "Edit Ticket" : "New Ticket"}
        </h2>

        {error && (
          <div className="mb-4 text-sm rounded-md bg-red-50 border border-red-200 px-3 py-2" style={{ color: "#dc2626" }}>
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* ── Required fields ── */}
          <div>
            <label className={labelClass} style={labelStyle}>
              Customer Name <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input
              value={form.customerName}
              onChange={set("customerName")}
              placeholder="e.g. Empresa ABC S.A.S"
              required
              className={inputClass}
              style={inputStyle}
            />
          </div>

          <div>
            <label className={labelClass} style={labelStyle}>
              Scheduled Date & Time <span style={{ color: "#dc2626" }}>*</span>
            </label>
            <input
              type="datetime-local"
              value={form.scheduledAt}
              onChange={set("scheduledAt")}
              required
              className={inputClass}
              style={inputStyle}
            />
          </div>

          <div>
            <label className={labelClass} style={labelStyle}>Status</label>
            <select value={form.status} onChange={set("status")} className={inputClass} style={inputStyle}>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm font-medium" style={{ color: "#374151" }}>
            <input
              type="checkbox"
              checked={form.fireAlarmInspectionEnabled}
              onChange={(e) =>
                setForm((f) => ({ ...f, fireAlarmInspectionEnabled: e.target.checked }))
              }
            />
            Fire Alarm Inspection
          </label>

          {form.fireAlarmInspectionEnabled && (
            <div className="rounded-lg border p-4 space-y-4" style={{ borderColor: "#e5e7eb" }}>
              <p className="text-sm font-semibold" style={{ color: "#111111" }}>
                Fire Alarm Inspection Checklist (required)
              </p>

              <label className="flex items-center gap-2 text-sm" style={{ color: "#374151" }}>
                <input
                  type="checkbox"
                  checked={form.systemInTest}
                  onChange={(e) => setForm((f) => ({ ...f, systemInTest: e.target.checked }))}
                />
                Is system in test mode?
              </label>

              <div>
                <label className={labelClass} style={labelStyle}>How many technicians are testing?</label>
                <input
                  type="number"
                  min={1}
                  value={form.techniciansOnTest}
                  onChange={set("techniciansOnTest")}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>

              <div>
                <label className={labelClass} style={labelStyle}>Visual system review notes</label>
                <textarea
                  value={form.visualInspectionNotes}
                  onChange={set("visualInspectionNotes")}
                  rows={3}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>

              <div>
                <label className={labelClass} style={labelStyle}>Battery sticker date</label>
                <input
                  type="date"
                  value={form.batteryStickerDate}
                  onChange={set("batteryStickerDate")}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={labelStyle}>Initiation device type</label>
                  <select
                    value={form.initiationDeviceType}
                    onChange={set("initiationDeviceType")}
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="">Select</option>
                    {Object.entries(INITIATION_DEVICE_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Initiation count</label>
                  <input
                    type="number"
                    min={0}
                    value={form.initiationDeviceCount}
                    onChange={set("initiationDeviceCount")}
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={labelStyle}>Annunciating device type</label>
                  <select
                    value={form.annunciatingDeviceType}
                    onChange={set("annunciatingDeviceType")}
                    className={inputClass}
                    style={inputStyle}
                  >
                    <option value="">Select</option>
                    {Object.entries(ANNUNCIATING_DEVICE_TYPE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Annunciating count</label>
                  <input
                    type="number"
                    min={0}
                    value={form.annunciatingDeviceCount}
                    onChange={set("annunciatingDeviceCount")}
                    className={inputClass}
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label className={labelClass} style={labelStyle}>Is system normal and NACS connected?</label>
                <select
                  value={form.nacsSystemState}
                  onChange={set("nacsSystemState")}
                  className={inputClass}
                  style={inputStyle}
                >
                  <option value="">Select</option>
                  {Object.entries(NACS_SYSTEM_STATE_LABELS).map(([value, label]) => (
                    <option key={value} value={value}>{label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelClass} style={labelStyle}>Comments / notes</label>
                <textarea
                  value={form.nacsComments}
                  onChange={set("nacsComments")}
                  rows={3}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          {/* ── Additional Details toggle ── */}
          <div className="border-t pt-3" style={{ borderColor: "#e5e7eb" }}>
            <button
              type="button"
              onClick={() => setShowAdditional((s) => !s)}
              className="text-sm font-semibold flex items-center gap-2"
              style={{ color: "#2563eb", background: "none", border: "none", cursor: "pointer", padding: 0 }}
            >
              Additional details (optional)
              <span style={{ fontSize: "0.75rem" }}>{showAdditional ? "Hide" : "Show"}</span>
            </button>
          </div>

          {showAdditional && (
            <div className="space-y-4">
              <div>
                <label className={labelClass} style={labelStyle}>Account Number</label>
                <input value={form.accountNumber} onChange={set("accountNumber")} className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className={labelClass} style={labelStyle}>System</label>
                <input value={form.system} onChange={set("system")} className={inputClass} style={inputStyle} />
              </div>
              <div>
                <label className={labelClass} style={labelStyle}>Service Report Type</label>
                <select value={form.serviceReportType} onChange={set("serviceReportType")} className={inputClass} style={inputStyle}>
                  <option value="">Select type</option>
                  {Object.entries(SERVICE_REPORT_TYPE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass} style={labelStyle}>Address</label>
                <input value={form.address} onChange={set("address")} className={inputClass} style={inputStyle} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={labelStyle}>Panel</label>
                  <input value={form.panel} onChange={set("panel")} className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Model</label>
                  <input value={form.model} onChange={set("model")} className={inputClass} style={inputStyle} />
                </div>
              </div>
              <div>
                <label className={labelClass} style={labelStyle}>Requested By</label>
                <input value={form.requestedBy} onChange={set("requestedBy")} className={inputClass} style={inputStyle} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={labelStyle}>Phone Number</label>
                  <input type="tel" value={form.phoneNumber} onChange={set("phoneNumber")} className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>Cellphone Number</label>
                  <input type="tel" value={form.cellphoneNumber} onChange={set("cellphoneNumber")} className={inputClass} style={inputStyle} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelClass} style={labelStyle}>Panel Location</label>
                  <input value={form.panelLocation} onChange={set("panelLocation")} className={inputClass} style={inputStyle} />
                </div>
                <div>
                  <label className={labelClass} style={labelStyle}>A/C Adapter Location</label>
                  <input value={form.acAdapterLocation} onChange={set("acAdapterLocation")} className={inputClass} style={inputStyle} />
                </div>
              </div>
              <div>
                <label className={labelClass} style={labelStyle}>Reason for Call</label>
                <textarea
                  value={form.reasonForCall}
                  onChange={set("reasonForCall")}
                  rows={3}
                  className={inputClass}
                  style={inputStyle}
                />
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg font-medium text-sm"
              style={{ border: "1px solid #d1d5db", color: "#374151", backgroundColor: "#ffffff" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 rounded-lg font-medium text-sm"
              style={{ backgroundColor: "#2563eb", color: "#ffffff", opacity: loading ? 0.7 : 1 }}
            >
              {loading
                ? (initialData?.id ? "Saving..." : "Creating...")
                : (initialData?.id ? "Save Changes" : "Create Ticket")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
