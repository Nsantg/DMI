"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  ticketsApi,
  employeeTicketsApi,
  TICKET_EVENT_LABELS,
  TicketStatus,
  STATUS_LABELS,
  ServiceReportType,
  SERVICE_REPORT_TYPE_LABELS,
  InitiationDeviceType,
  AnnunciatingDeviceType,
  NacsSystemState,
  INITIATION_DEVICE_TYPE_LABELS,
  ANNUNCIATING_DEVICE_TYPE_LABELS,
  NACS_SYSTEM_STATE_LABELS,
  ticketSignaturesApi,
  SignerType,
} from "@/lib/ticketsApi";
import type { EmployeeTicketDetailResponse, ServiceTicket, TicketSignature  } from "@/lib/ticketsApi";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiArrowLeft } from "react-icons/fi";
import SignatureCanvas from "@/components/SignatureCanvas";

function toDatetimeLocal(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EditTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) router.push("/login");
  }, [session, status, router]);

  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [showAdditional, setShowAdditional] = useState(false);
  const [fireAlarmInspectionEnabled, setFireAlarmInspectionEnabled] = useState(false);

  const [employeeDetail, setEmployeeDetail] = useState<EmployeeTicketDetailResponse | null>(null);
  const [eventSubmitting, setEventSubmitting] = useState(false);
  const [eventError, setEventError] = useState("");
  const [signatures, setSignatures] = useState<TicketSignature[]>([]);

  const [customerName, setCustomerName] = useState("");
  const [scheduledAt, setScheduledAt] = useState("");
  const [ticketStatus, setTicketStatus] = useState<TicketStatus>(TicketStatus.OPEN);

  const [additional, setAdditional] = useState({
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
    correctiveAction: "",
    notes: "",
  });
  const [inspection, setInspection] = useState({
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
  });

  useEffect(() => {
    (async () => {
      const { id } = await params;
      try {
        const data = await ticketsApi.get(id);
        setTicket(data);
        setCustomerName(data.customerName);
        setScheduledAt(toDatetimeLocal(data.scheduledAt));
        setTicketStatus(data.status);
        setAdditional({
          accountNumber:     data.accountNumber     ?? "",
          system:            data.system            ?? "",
          serviceReportType: (data.serviceReportType as ServiceReportType) ?? "",
          address:           data.address           ?? "",
          panel:             data.panel             ?? "",
          model:             data.model             ?? "",
          requestedBy:       data.requestedBy       ?? "",
          phoneNumber:       data.phoneNumber       ?? "",
          cellphoneNumber:   data.cellphoneNumber   ?? "",
          panelLocation:     data.panelLocation     ?? "",
          acAdapterLocation: data.acAdapterLocation ?? "",
          reasonForCall:     data.reasonForCall     ?? "",
          correctiveAction:  data.correctiveAction  ?? "",
          notes:             data.notes             ?? "",
        });
        setFireAlarmInspectionEnabled(data.fireAlarmInspectionEnabled ?? false);
        setInspection({
          systemInTest: data.fireAlarmInspection?.systemInTest ?? false,
          techniciansOnTest: data.fireAlarmInspection?.techniciansOnTest?.toString() ?? "",
          visualInspectionNotes: data.fireAlarmInspection?.visualInspectionNotes ?? "",
          batteryStickerDate: data.fireAlarmInspection?.batteryStickerDate ?? "",
          initiationDeviceType: data.fireAlarmInspection?.initiationDeviceType ?? "",
          initiationDeviceCount: data.fireAlarmInspection?.initiationDeviceCount?.toString() ?? "",
          annunciatingDeviceType: data.fireAlarmInspection?.annunciatingDeviceType ?? "",
          annunciatingDeviceCount: data.fireAlarmInspection?.annunciatingDeviceCount?.toString() ?? "",
          nacsSystemState: data.fireAlarmInspection?.nacsSystemState ?? "",
          nacsComments: data.fireAlarmInspection?.nacsComments ?? "",
        });
        if (data.accountNumber || data.system || data.address || data.panel ||
            data.model || data.requestedBy || data.phoneNumber || data.reasonForCall) {
          setShowAdditional(true);
        }
      } catch (e: unknown) {
        setLoadError(e instanceof Error ? e.message : "Failed to load ticket");
      } finally {
        setLoading(false);
      }
    })();
  }, [params]);

  const isEmployee = session?.user?.role === "employee";
  const detailPath = isEmployee && ticket ? `/my-tickets/${ticket.id}` : ticket ? `/tickets/${ticket.id}` : "/tickets";
  const canEditTicketInfo = !isEmployee || ticketStatus !== TicketStatus.COMPLETED;

  useEffect(() => {
    if (status === "loading" || !isEmployee) return;
    (async () => {
      const { id } = await params;
      try {
        const detail = await employeeTicketsApi.get(id);
        setEmployeeDetail(detail);
      } catch {
        // If employee detail fails we keep edit screen available but without event actions.
      }
    })();
  }, [params, isEmployee, status]);

  useEffect(() => {
    if (!ticket) return;
    const fetchSignatures = async () => {
      try {
        const data = await ticketSignaturesApi.list(ticket.id);
        setSignatures(data.signatures);
      } catch {
        setSignatures([]);
      }
    };
    fetchSignatures();
  }, [ticket]);


  const handleSubmit = async () => {
    if (!customerName.trim()) { setError("Customer name is required."); return; }
    if (!scheduledAt) { setError("Scheduled date & time is required."); return; }
    if (!ticket) return;
    if (!canEditTicketInfo) {
      setError("Employees can edit ticket info only while ticket is OPEN.");
      return;
    }
    if (isEmployee && fireAlarmInspectionEnabled) {
      if (!inspection.techniciansOnTest || Number(inspection.techniciansOnTest) < 1) {
        setError("Technicians on test is required and must be >= 1.");
        return;
      }
      if (!inspection.visualInspectionNotes.trim()) { setError("Visual inspection notes are required."); return; }
      if (!inspection.batteryStickerDate) { setError("Battery sticker date is required."); return; }
      if (!inspection.initiationDeviceType) { setError("Initiation device type is required."); return; }
      if (!inspection.initiationDeviceCount || Number(inspection.initiationDeviceCount) < 0) {
        setError("Initiation device count is required.");
        return;
      }
      if (!inspection.annunciatingDeviceType) { setError("Annunciating device type is required."); return; }
      if (!inspection.annunciatingDeviceCount || Number(inspection.annunciatingDeviceCount) < 0) {
        setError("Annunciating device count is required.");
        return;
      }
      if (!inspection.nacsSystemState) { setError("NACS/system state is required."); return; }
      if (!inspection.nacsComments.trim()) { setError("NACS comments are required."); return; }
    }
    setSaving(true);
    setError("");

    const toValue = (v: string) => v.trim() || null;
    const hasCompleteInspection =
      !!inspection.techniciansOnTest &&
      Number(inspection.techniciansOnTest) >= 1 &&
      !!inspection.visualInspectionNotes.trim() &&
      !!inspection.batteryStickerDate &&
      !!inspection.initiationDeviceType &&
      inspection.initiationDeviceCount !== "" &&
      Number(inspection.initiationDeviceCount) >= 0 &&
      !!inspection.annunciatingDeviceType &&
      inspection.annunciatingDeviceCount !== "" &&
      Number(inspection.annunciatingDeviceCount) >= 0 &&
      !!inspection.nacsSystemState &&
      !!inspection.nacsComments.trim();

    try {
      await ticketsApi.update(ticket.id, {
        customerName:      customerName.trim(),
        scheduledAt:       new Date(scheduledAt).toISOString(),
        status:            ticketStatus,
        accountNumber:     toValue(additional.accountNumber),
        system:            toValue(additional.system),
        serviceReportType: (additional.serviceReportType as ServiceReportType) || null,
        address:           toValue(additional.address),
        panel:             toValue(additional.panel),
        model:             toValue(additional.model),
        requestedBy:       toValue(additional.requestedBy),
        phoneNumber:       toValue(additional.phoneNumber),
        cellphoneNumber:   toValue(additional.cellphoneNumber),
        panelLocation:     toValue(additional.panelLocation),
        acAdapterLocation: toValue(additional.acAdapterLocation),
        reasonForCall:     toValue(additional.reasonForCall),
        correctiveAction:  toValue(additional.correctiveAction),
        notes:             toValue(additional.notes),
        fireAlarmInspectionEnabled,
        fireAlarmInspection: fireAlarmInspectionEnabled && hasCompleteInspection
          ? {
              systemInTest: inspection.systemInTest,
              techniciansOnTest: Number(inspection.techniciansOnTest),
              visualInspectionNotes: inspection.visualInspectionNotes.trim(),
              batteryStickerDate: inspection.batteryStickerDate,
              initiationDeviceType: inspection.initiationDeviceType as InitiationDeviceType,
              initiationDeviceCount: Number(inspection.initiationDeviceCount),
              annunciatingDeviceType: inspection.annunciatingDeviceType as AnnunciatingDeviceType,
              annunciatingDeviceCount: Number(inspection.annunciatingDeviceCount),
              nacsSystemState: inspection.nacsSystemState as NacsSystemState,
              nacsComments: inspection.nacsComments.trim(),
            }
          : fireAlarmInspectionEnabled
          ? undefined
          : null,
      });
      router.push(detailPath);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to update ticket");
      setSaving(false);
    }
  };

  const handleEmployeeEvent = async () => {
    if (!ticket || !employeeDetail?.nextAllowedEvent || eventSubmitting) return;
    setEventSubmitting(true);
    setEventError("");
    try {
      if (!navigator.geolocation) {
        throw new Error("Geolocation is not available in this browser");
      }
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 15000,
        });
      });

      const result = await employeeTicketsApi.createEvent(ticket.id, {
        eventType: employeeDetail.nextAllowedEvent,
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null,
      });
      setEmployeeDetail((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          progress: result.progress,
          nextAllowedEvent: result.nextAllowedEvent,
        };
      });
      if (employeeDetail.nextAllowedEvent === "JOB_STARTED" && ticketStatus !== TicketStatus.IN_PROGRESS) {
        setTicketStatus(TicketStatus.IN_PROGRESS);
      }
    } catch (e: unknown) {
      if (e && typeof e === "object" && "code" in e) {
        const geoError = e as GeolocationPositionError;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setEventError("Location permission denied. Please enable it in browser settings.");
        } else {
          setEventError("Could not get your location. Try again.");
        }
      } else {
        setEventError(e instanceof Error ? e.message : "Failed to register ticket event");
      }
    } finally {
      setEventSubmitting(false);
    }
  };

  if (loading) return <p className="text-center text-gray-500 py-10">Loading…</p>;
  if (loadError || !ticket) return <p className="text-center text-red-500 py-10">{loadError || "Ticket not found"}</p>;

  return (
      <div className="max-w-lg mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button
              onClick={() => router.push(detailPath)}
              className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <FiArrowLeft className="w-4 h-4" />
          </button>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Edit Ticket</h1>
            <p className="text-xs text-gray-400 font-mono">#{ticket.id.slice(0, 8).toUpperCase()}</p>
          </div>
        </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 flex flex-col gap-4">
          {isEmployee && (
            <div className="rounded-md bg-amber-50 border border-amber-200 text-amber-700 text-sm px-4 py-2">
              {canEditTicketInfo
                ? "You can edit ticket info until the ticket is closed."
                : "Ticket info is locked for employees because this ticket is closed."}
            </div>
          )}

          {/* Customer Name */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-700">
              Customer Name <span className="text-red-500">*</span>
            </label>
            <Input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                disabled={saving || !canEditTicketInfo}
            />
          </div>

          {/* Scheduled */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-700">
              Scheduled Date & Time <span className="text-red-500">*</span>
            </label>
            <Input
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                disabled={saving || !canEditTicketInfo}
            />
          </div>

          {/* Status */}
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-semibold text-gray-700">Status</label>
            <select
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                value={ticketStatus}
                onChange={(e) => setTicketStatus(e.target.value as TicketStatus)}
                disabled={saving || !canEditTicketInfo}
            >
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
              ))}
            </select>
          </div>

          <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
            <input
              type="checkbox"
              checked={fireAlarmInspectionEnabled}
              onChange={(e) => setFireAlarmInspectionEnabled(e.target.checked)}
              disabled={saving || !canEditTicketInfo}
            />
            Fire Alarm Inspection
          </label>

          {fireAlarmInspectionEnabled && (
            <div className="rounded-lg border border-gray-200 p-4 flex flex-col gap-4">
              <p className="text-sm font-semibold text-gray-700">Fire Alarm Inspection Checklist</p>

              <label className="flex items-center gap-2 text-sm text-gray-700">
                <input
                  type="checkbox"
                  checked={inspection.systemInTest}
                  onChange={(e) => setInspection({ ...inspection, systemInTest: e.target.checked })}
                  disabled={saving || !canEditTicketInfo}
                />
                Is system in test mode?
              </label>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">How many technicians are testing?</label>
                <Input
                  type="number"
                  min={1}
                  value={inspection.techniciansOnTest}
                  onChange={(e) => setInspection({ ...inspection, techniciansOnTest: e.target.value })}
                  disabled={saving || !canEditTicketInfo}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">Visual system review notes</label>
                <textarea
                  className="min-h-[80px] rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  value={inspection.visualInspectionNotes}
                  onChange={(e) => setInspection({ ...inspection, visualInspectionNotes: e.target.value })}
                  disabled={saving || !canEditTicketInfo}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">Battery sticker date</label>
                <Input
                  type="date"
                  value={inspection.batteryStickerDate}
                  onChange={(e) => setInspection({ ...inspection, batteryStickerDate: e.target.value })}
                  disabled={saving || !canEditTicketInfo}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Initiation device type</label>
                  <select
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    value={inspection.initiationDeviceType}
                    onChange={(e) =>
                      setInspection({ ...inspection, initiationDeviceType: e.target.value as InitiationDeviceType | "" })
                    }
                    disabled={saving || !canEditTicketInfo}
                  >
                    <option value="">Select</option>
                    {Object.entries(INITIATION_DEVICE_TYPE_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Initiation count</label>
                  <Input
                    type="number"
                    min={0}
                    value={inspection.initiationDeviceCount}
                    onChange={(e) => setInspection({ ...inspection, initiationDeviceCount: e.target.value })}
                    disabled={saving || !canEditTicketInfo}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Annunciating device type</label>
                  <select
                    className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    value={inspection.annunciatingDeviceType}
                    onChange={(e) =>
                      setInspection({ ...inspection, annunciatingDeviceType: e.target.value as AnnunciatingDeviceType | "" })
                    }
                    disabled={saving || !canEditTicketInfo}
                  >
                    <option value="">Select</option>
                    {Object.entries(ANNUNCIATING_DEVICE_TYPE_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Annunciating count</label>
                  <Input
                    type="number"
                    min={0}
                    value={inspection.annunciatingDeviceCount}
                    onChange={(e) => setInspection({ ...inspection, annunciatingDeviceCount: e.target.value })}
                    disabled={saving || !canEditTicketInfo}
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">Is system normal and NACS connected?</label>
                <select
                  className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  value={inspection.nacsSystemState}
                  onChange={(e) =>
                    setInspection({ ...inspection, nacsSystemState: e.target.value as NacsSystemState | "" })
                  }
                  disabled={saving || !canEditTicketInfo}
                >
                  <option value="">Select</option>
                  {Object.entries(NACS_SYSTEM_STATE_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-sm font-semibold text-gray-700">Comments / notes</label>
                <textarea
                  className="min-h-[80px] rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                  value={inspection.nacsComments}
                  onChange={(e) => setInspection({ ...inspection, nacsComments: e.target.value })}
                  disabled={saving || !canEditTicketInfo}
                />
              </div>
            </div>
          )}

          {/* Toggle additional */}
          <button
              type="button"
              onClick={() => setShowAdditional((prev) => !prev)}
              className="flex items-center justify-between rounded-lg border border-gray-200 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Additional details (optional)
            <span className="text-xs text-gray-400">{showAdditional ? "▲ Hide" : "▼ Show"}</span>
          </button>

          {showAdditional && (
              <div className="flex flex-col gap-4 pt-1">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Account Number</label>
                  <Input value={additional.accountNumber} onChange={(e) => setAdditional({ ...additional, accountNumber: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">System</label>
                  <Input value={additional.system} onChange={(e) => setAdditional({ ...additional, system: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Service Report Type</label>
                  <select
                      className="h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      value={additional.serviceReportType}
                      onChange={(e) => setAdditional({ ...additional, serviceReportType: e.target.value as ServiceReportType | "" })}
                      disabled={saving || !canEditTicketInfo}
                  >
                    <option value="">— Select —</option>
                    {Object.entries(SERVICE_REPORT_TYPE_LABELS).map(([v, l]) => (
                        <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Address</label>
                  <Input value={additional.address} onChange={(e) => setAdditional({ ...additional, address: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-gray-700">Panel</label>
                    <Input value={additional.panel} onChange={(e) => setAdditional({ ...additional, panel: e.target.value })} disabled={saving || !canEditTicketInfo} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-gray-700">Model</label>
                    <Input value={additional.model} onChange={(e) => setAdditional({ ...additional, model: e.target.value })} disabled={saving || !canEditTicketInfo} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Requested By</label>
                  <Input value={additional.requestedBy} onChange={(e) => setAdditional({ ...additional, requestedBy: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-gray-700">Phone Number</label>
                    <Input value={additional.phoneNumber} onChange={(e) => setAdditional({ ...additional, phoneNumber: e.target.value })} disabled={saving || !canEditTicketInfo} />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-sm font-semibold text-gray-700">Cellphone Number</label>
                    <Input value={additional.cellphoneNumber} onChange={(e) => setAdditional({ ...additional, cellphoneNumber: e.target.value })} disabled={saving || !canEditTicketInfo} />
                  </div>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Panel Location</label>
                  <Input value={additional.panelLocation} onChange={(e) => setAdditional({ ...additional, panelLocation: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">A/C Adapter Location</label>
                  <Input value={additional.acAdapterLocation} onChange={(e) => setAdditional({ ...additional, acAdapterLocation: e.target.value })} disabled={saving || !canEditTicketInfo} />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Reason for Call</label>
                  <textarea
                      className="min-h-[80px] rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      value={additional.reasonForCall}
                      onChange={(e) => setAdditional({ ...additional, reasonForCall: e.target.value })}
                      disabled={saving || !canEditTicketInfo}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Corrective Action</label>
                  <textarea
                      className="min-h-[80px] rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      value={additional.correctiveAction}
                      onChange={(e) => setAdditional({ ...additional, correctiveAction: e.target.value })}
                      disabled={saving || !canEditTicketInfo}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700">Notes</label>
                  <textarea
                      className="min-h-[80px] rounded-md border border-input bg-white px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                      value={additional.notes}
                      onChange={(e) => setAdditional({ ...additional, notes: e.target.value })}
                      disabled={saving || !canEditTicketInfo}
                  />
                </div>
              </div>
          )}

            {/* ── SIGNATURES ── */}
            <div className="rounded-lg border border-gray-200 p-4 flex flex-col gap-6">
              <h2 className="text-sm font-semibold text-gray-700">Signatures</h2>
              <SignatureCanvas
                  label="Customer Signature"
                  existingSignature={signatures.find((s) => s.signerType === SignerType.CUSTOMER)?.signature ?? null}
                  onSave={async (base64) => {
                    const saved = await ticketSignaturesApi.save(ticket.id, {
                      signerType: SignerType.CUSTOMER,
                      signature: base64,
                    });
                    setSignatures((prev) => [...prev.filter((s) => s.signerType !== SignerType.CUSTOMER), saved]);
                  }}
              />
            </div>

          {isEmployee && employeeDetail && (
            <div className="rounded-lg border border-gray-200 p-4">
              <h2 className="text-sm font-semibold text-gray-700 mb-3">Job Progress Actions</h2>
              {employeeDetail.nextAllowedEvent ? (
                <button
                  onClick={handleEmployeeEvent}
                  disabled={eventSubmitting}
                  className={buttonVariants({
                    className: "w-full bg-blue-600 hover:bg-blue-700 text-white",
                  })}
                >
                  {eventSubmitting ? "Submitting..." : TICKET_EVENT_LABELS[employeeDetail.nextAllowedEvent]}
                </button>
              ) : (
                <p className="text-sm font-medium text-green-700">Job completed</p>
              )}
              {eventError && (
                <p className="text-xs text-red-500 mt-2">{eventError}</p>
              )}
            </div>
          )}

          {error && (
              <div className="rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
                {error}
              </div>
          )}

          {/* Buttons */}
          <div className="flex gap-2 pt-2">
            <Button
                variant="outline"
                className="flex-1"
                onClick={() => router.push(detailPath)}
                disabled={saving}
            >
              Cancel
            </Button>
            <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleSubmit}
                disabled={saving || !canEditTicketInfo}
            >
              {saving ? "Saving…" : "Save Changes"}
            </Button>
          </div>
        </div>
      </div>
  );
}
