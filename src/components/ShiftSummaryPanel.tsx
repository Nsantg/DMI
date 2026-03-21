"use client";

import { useState } from "react";
import toast from "react-hot-toast";

interface ShiftRow {
    shiftId: string;
    startedAt: string;
    endedAt: string;
    originalDurationSeconds: number;
    adjustedDurationSeconds: number;
}

interface SavedReport {
    id: string;
    fromDate: string;
    toDate: string;
    totalAdjustedSeconds: number;
    hourlyRate: number;
    totalPayment: number;
    entriesCount: number;
    createdAt: string;
    createdBy: string;
}

function formatDuration(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function formatMoney(value: number): string {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value);
}

function formatDateLocal(iso: string): string {
    return new Date(iso).toLocaleString("en-US", { dateStyle: "short", timeStyle: "short" });
}

function parseDuration(str: string): number | null {
    const parts = str.split(":").map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
}

interface Props {
    employeeId: string;
}

export default function ShiftSummaryPanel({ employeeId }: Props) {
    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState<"new" | "history">("new");

    const [fromDate, setFromDate] = useState("");
    const [toDate, setToDate] = useState("");
    const [rows, setRows] = useState<ShiftRow[]>([]);
    const [loadingShifts, setLoadingShifts] = useState(false);
    const [hourlyRate, setHourlyRate] = useState("");
    const [calculated, setCalculated] = useState(false);
    const [savingReport, setSavingReport] = useState(false);

    const [reports, setReports] = useState<SavedReport[]>([]);
    const [loadingReports, setLoadingReports] = useState(false);

    async function fetchShifts() {
        if (!fromDate || !toDate) {
            toast.error("Select both dates");
            return;
        }
        setLoadingShifts(true);
        setRows([]);
        setCalculated(false);
        try {
            const res = await fetch(
                `/api/admin/employees/${employeeId}/shifts/all?from=${fromDate}&to=${toDate}`
            );
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err?.error?.message ?? `Error ${res.status}`);
            }
            const json = await res.json();
            setRows(
                json.shifts.map((s: Omit<ShiftRow, "adjustedDurationSeconds">) => ({
                    ...s,
                    adjustedDurationSeconds: s.originalDurationSeconds,
                }))
            );
            if (json.shifts.length === 0) toast("No closed shifts found in that range.");
        } catch (e: unknown) {
            toast.error(e instanceof Error ? e.message : "Unexpected error");
        } finally {
            setLoadingShifts(false);
        }
    }

    function handleDurationChange(index: number, value: string) {
        const secs = parseDuration(value);
        if (secs === null) return;
        setRows((prev) =>
            prev.map((r, i) => (i === index ? { ...r, adjustedDurationSeconds: secs } : r))
        );
        setCalculated(false);
    }

    const totalAdjustedSeconds = rows.reduce((acc, r) => acc + r.adjustedDurationSeconds, 0);
    const totalHours = totalAdjustedSeconds / 3600;
    const rate = parseFloat(hourlyRate) || 0;
    const totalPayment = totalHours * rate;

    async function handleSave() {
        if (!calculated) { toast.error("Calculate first"); return; }
        if (rate <= 0) { toast.error("Enter a valid hourly rate"); return; }
        setSavingReport(true);
        try {
            const res = await fetch(`/api/admin/employees/${employeeId}/reports`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    fromDate,
                    toDate,
                    hourlyRate: rate,
                    entries: rows.map((r) => ({
                        shiftId: r.shiftId,
                        adjustedDurationSeconds: r.adjustedDurationSeconds,
                    })),
                }),
            });
            if (!res.ok) {
                const err = await res.json();
                throw new Error(err?.error?.message ?? `Error ${res.status}`);
            }
            toast.success("Report saved!");
            setRows([]);
            setFromDate("");
            setToDate("");
            setHourlyRate("");
            setCalculated(false);
        } catch (e: unknown) {
            toast.error(e instanceof Error ? e.message : "Unexpected error");
        } finally {
            setSavingReport(false);
        }
    }

    async function fetchReports() {
        setLoadingReports(true);
        try {
            const res = await fetch(`/api/admin/employees/${employeeId}/reports`);
            const json = await res.json();
            setReports(json.reports ?? []);
        } catch {
            toast.error("Could not load reports");
        } finally {
            setLoadingReports(false);
        }
    }

    function handleTabChange(t: "new" | "history") {
        setTab(t);
        if (t === "history") fetchReports();
    }

    if (!open) {
        return (
            <button
                onClick={() => setOpen(true)}
                style={{
                    marginTop: "24px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    backgroundColor: "#2563eb",
                    color: "#fff",
                    border: "none",
                    borderRadius: "10px",
                    padding: "10px 20px",
                    fontWeight: 600,
                    fontSize: "14px",
                    cursor: "pointer",
                }}
            >
                Shift Summary
            </button>
        );
    }

    return (
        <div
            style={{
                marginTop: "24px",
                border: "1px solid #e5e7eb",
                borderRadius: "16px",
                backgroundColor: "#fff",
                boxShadow: "0 2px 12px rgba(0,0,0,0.08)",
                overflow: "hidden",
            }}
        >
            <div
                style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "16px 20px",
                    borderBottom: "1px solid #f3f4f6",
                    backgroundColor: "#fef2f2",
                }}
            >
        <span style={{ fontWeight: 700, fontSize: "15px", color: "#dc2626" }}>
          Shift Summary
        </span>
                <button
                    onClick={() => setOpen(false)}
                    style={{ background: "none", border: "none", cursor: "pointer", fontSize: "18px", color: "#9ca3af" }}
                >
                    ✕
                </button>
            </div>

            <div style={{ display: "flex", borderBottom: "1px solid #f3f4f6" }}>
                {(["new", "history"] as const).map((t) => (
                    <button
                        key={t}
                        onClick={() => handleTabChange(t)}
                        style={{
                            flex: 1,
                            padding: "10px",
                            fontWeight: tab === t ? 700 : 400,
                            color: tab === t ? "#dc2626" : "#6b7280",
                            backgroundColor: tab === t ? "#fff7f7" : "transparent",
                            border: "none",
                            borderBottom: tab === t ? "2px solid #dc2626" : "2px solid transparent",
                            cursor: "pointer",
                            fontSize: "14px",
                            transition: "all 0.15s",
                        }}
                    >
                        {t === "new" ? "New Report" : "Report History"}
                    </button>
                ))}
            </div>

            <div style={{ padding: "20px" }}>
                {tab === "new" && (
                    <>
                        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", marginBottom: "16px" }}>
                            <label style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1, minWidth: "140px" }}>
                                <span style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280" }}>From</span>
                                <input
                                    type="date"
                                    value={fromDate}
                                    onChange={(e) => setFromDate(e.target.value)}
                                    style={inputStyle}
                                />
                            </label>
                            <label style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1, minWidth: "140px" }}>
                                <span style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280" }}>To</span>
                                <input
                                    type="date"
                                    value={toDate}
                                    onChange={(e) => setToDate(e.target.value)}
                                    style={inputStyle}
                                />
                            </label>
                            <div style={{ display: "flex", alignItems: "flex-end" }}>
                                <button
                                    onClick={fetchShifts}
                                    disabled={loadingShifts}
                                    style={{ ...btnPrimary, opacity: loadingShifts ? 0.6 : 1 }}
                                >
                                    {loadingShifts ? "Loading…" : "Fetch Shifts"}
                                </button>
                            </div>
                        </div>

                        {rows.length > 0 && (
                            <>
                                <div style={{ overflowX: "auto", marginBottom: "16px" }}>
                                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                        <thead>
                                        <tr style={{ backgroundColor: "#f9fafb" }}>
                                            {["Start", "End", "Original Duration", "Adjusted Duration (HH:MM:SS)"].map((h) => (
                                                <th key={h} style={{ textAlign: "left", padding: "8px 10px", color: "#6b7280", fontWeight: 600, borderBottom: "1px solid #e5e7eb" }}>
                                                    {h}
                                                </th>
                                            ))}
                                        </tr>
                                        </thead>
                                        <tbody>
                                        {rows.map((row, idx) => (
                                            <tr key={row.shiftId} style={{ borderBottom: "1px solid #f3f4f6" }}>
                                                <td style={tdStyle}>{formatDateLocal(row.startedAt)}</td>
                                                <td style={tdStyle}>{formatDateLocal(row.endedAt)}</td>
                                                <td style={tdStyle}>{formatDuration(row.originalDurationSeconds)}</td>
                                                <td style={tdStyle}>
                                                    <input
                                                        type="text"
                                                        defaultValue={formatDuration(row.adjustedDurationSeconds)}
                                                        onBlur={(e) => handleDurationChange(idx, e.target.value)}
                                                        style={{ ...inputStyle, width: "110px", fontFamily: "monospace" }}
                                                        placeholder="HH:MM:SS"
                                                    />
                                                </td>
                                            </tr>
                                        ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", alignItems: "flex-end", marginBottom: "16px" }}>
                                    <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ fontSize: "12px", fontWeight: 600, color: "#6b7280" }}>
                      Hourly Rate (US / hour)
                    </span>
                                        <input
                                            type="number"
                                            min={0}
                                            value={hourlyRate}
                                            onChange={(e) => { setHourlyRate(e.target.value); setCalculated(false); }}
                                            style={{ ...inputStyle, width: "160px" }}
                                            placeholder="e.g. 25.00"
                                        />
                                    </label>
                                    <button
                                        onClick={() => { if (rate > 0) setCalculated(true); else toast.error("Enter a valid hourly rate"); }}
                                        style={btnPrimary}
                                    >
                                        Calculate
                                    </button>
                                </div>

                                {calculated && (
                                    <div
                                        style={{
                                            backgroundColor: "#f0fdf4",
                                            border: "1px solid #bbf7d0",
                                            borderRadius: "12px",
                                            padding: "16px 20px",
                                            marginBottom: "16px",
                                        }}
                                    >
                                        <div style={{ display: "flex", gap: "32px", flexWrap: "wrap" }}>
                                            <div>
                                                <div style={{ fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>Total Hours Worked</div>
                                                <div style={{ fontSize: "22px", fontWeight: 700, color: "#15803d" }}>
                                                    {totalHours.toFixed(2)} h
                                                </div>
                                                <div style={{ fontSize: "12px", color: "#6b7280" }}>
                                                    ({formatDuration(totalAdjustedSeconds)})
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>Hourly Rate</div>
                                                <div style={{ fontSize: "22px", fontWeight: 700, color: "#15803d" }}>
                                                    {formatMoney(rate)}
                                                </div>
                                            </div>
                                            <div>
                                                <div style={{ fontSize: "12px", color: "#6b7280", fontWeight: 600 }}>Total to Pay</div>
                                                <div style={{ fontSize: "26px", fontWeight: 800, color: "#dc2626" }}>
                                                    {formatMoney(totalPayment)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {calculated && (
                                    <button
                                        onClick={handleSave}
                                        disabled={savingReport}
                                        style={{ ...btnPrimary, opacity: savingReport ? 0.6 : 1 }}
                                    >
                                        {savingReport ? "Saving…" : "Save Report"}
                                    </button>
                                )}
                            </>
                        )}
                    </>
                )}

                {tab === "history" && (
                    <>
                        {loadingReports ? (
                            <p style={{ color: "#6b7280", fontSize: "14px" }}>Loading…</p>
                        ) : reports.length === 0 ? (
                            <p style={{ color: "#6b7280", fontSize: "14px", textAlign: "center", padding: "24px 0" }}>
                                No reports saved yet.
                            </p>
                        ) : (
                            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                                {reports.map((r) => (
                                    <div
                                        key={r.id}
                                        style={{
                                            border: "1px solid #e5e7eb",
                                            borderRadius: "12px",
                                            padding: "14px 16px",
                                            backgroundColor: "#f9fafb",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: "8px" }}>
                                            <div>
                                                <div style={{ fontWeight: 700, fontSize: "14px", color: "#111" }}>
                                                    {r.fromDate} → {r.toDate}
                                                </div>
                                                <div style={{ fontSize: "12px", color: "#6b7280", marginTop: "2px" }}>
                                                    {r.entriesCount} shift{r.entriesCount !== 1 ? "s" : ""} · Created by {r.createdBy} · {new Date(r.createdAt).toLocaleDateString("es-CO")}
                                                </div>
                                            </div>
                                            <div style={{ textAlign: "right" }}>
                                                <div style={{ fontSize: "12px", color: "#6b7280" }}>
                                                    {(r.totalAdjustedSeconds / 3600).toFixed(2)} h @ {formatMoney(r.hourlyRate)}/h
                                                </div>
                                                <div style={{ fontWeight: 800, fontSize: "16px", color: "#dc2626" }}>
                                                    {formatMoney(r.totalPayment)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
}

const inputStyle: React.CSSProperties = {
    padding: "8px 10px",
    border: "1px solid #d1d5db",
    borderRadius: "8px",
    fontSize: "13px",
    outline: "none",
    width: "100%",
    boxSizing: "border-box",
};

const btnPrimary: React.CSSProperties = {
    backgroundColor: "#dc2626",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "9px 20px",
    fontWeight: 600,
    fontSize: "13px",
    cursor: "pointer",
};

const tdStyle: React.CSSProperties = {
    padding: "8px 10px",
    color: "#374151",
};