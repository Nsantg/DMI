"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  ticketsApi,
  TicketStatus,
  STATUS_LABELS,
  STATUS_COLORS,
  SERVICE_REPORT_TYPE_LABELS,
  ServiceReportType,
  TicketEventType,
  INITIATION_DEVICE_TYPE_LABELS,
  ANNUNCIATING_DEVICE_TYPE_LABELS,
  NACS_SYSTEM_STATE_LABELS,
  ticketEvidencesApi,
  ticketSignaturesApi,
  SignerType,
} from "@/lib/ticketsApi";
import type { ServiceTicket, TicketSignature } from "@/lib/ticketsApi";
import { Button } from "@/components/ui/button";
import { FiArrowLeft, FiEdit2, FiUserPlus, FiMail, FiPhone, FiMapPin } from "react-icons/fi";
import TicketEventsMapModal from "@/components/TicketEventsMapModal";
import SignatureCanvas from "@/components/SignatureCanvas";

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

function formatDuration(seconds: number | null): string {
  if (seconds == null) return "-";
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

interface AdminProgressItem {
  employeeId: string;
  employeeName: string;
  employeeEmail: string;
  progress: {
    leftToJobAt: string | null;
    leftToJobLat: number | null;
    leftToJobLng: number | null;
    leftToJobAccuracyM: number | null;
    arrivedAtSiteAt: string | null;
    arrivedAtSiteLat: number | null;
    arrivedAtSiteLng: number | null;
    arrivedAtSiteAccuracyM: number | null;
    jobStartedAt: string | null;
    jobStartedLat: number | null;
    jobStartedLng: number | null;
    jobStartedAccuracyM: number | null;
    jobCompletedAt: string | null;
    jobCompletedLat: number | null;
    jobCompletedLng: number | null;
    jobCompletedAccuracyM: number | null;
    travelDurationSeconds: number | null;
    workDurationSeconds: number | null;
  };
  events: {
    eventType: TicketEventType;
    eventAt: string;
    lat: number;
    lng: number;
    accuracyM: number | null;
  }[];
}

interface TicketConsumedPart {
  partId: string;
  partNumber: string;
  partDescription: string;
  totalQuantity: number;
  usages: {
    movementId: string;
    quantity: number;
    technicianId: string | null;
    technicianEmail: string | null;
    notes: string | null;
    createdAt: string;
  }[];
}

interface TicketEvidence {
  id: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  viewUrl: string;
}

type ProgressView = AdminProgressItem["progress"];

function getProgressFromEventsFallback(item: AdminProgressItem): ProgressView {
  const byType = new Map(item.events.map((event) => [event.eventType, event]));
  const left = byType.get(TicketEventType.LEFT_TO_JOB);
  const arrived = byType.get(TicketEventType.ARRIVED_AT_SITE);
  const started = byType.get(TicketEventType.JOB_STARTED);
  const completed = byType.get(TicketEventType.JOB_COMPLETED);

  const travelDurationSeconds =
    item.progress.travelDurationSeconds ??
    (left && arrived
      ? Math.max(
          0,
          Math.floor(
            (new Date(arrived.eventAt).getTime() - new Date(left.eventAt).getTime()) / 1000
          )
        )
      : null);

  const workDurationSeconds =
    item.progress.workDurationSeconds ??
    (started && completed
      ? Math.max(
          0,
          Math.floor(
            (new Date(completed.eventAt).getTime() - new Date(started.eventAt).getTime()) / 1000
          )
        )
      : null);

  return {
    leftToJobAt: item.progress.leftToJobAt ?? left?.eventAt ?? null,
    leftToJobLat: item.progress.leftToJobLat ?? left?.lat ?? null,
    leftToJobLng: item.progress.leftToJobLng ?? left?.lng ?? null,
    leftToJobAccuracyM: item.progress.leftToJobAccuracyM ?? left?.accuracyM ?? null,
    arrivedAtSiteAt: item.progress.arrivedAtSiteAt ?? arrived?.eventAt ?? null,
    arrivedAtSiteLat: item.progress.arrivedAtSiteLat ?? arrived?.lat ?? null,
    arrivedAtSiteLng: item.progress.arrivedAtSiteLng ?? arrived?.lng ?? null,
    arrivedAtSiteAccuracyM: item.progress.arrivedAtSiteAccuracyM ?? arrived?.accuracyM ?? null,
    jobStartedAt: item.progress.jobStartedAt ?? started?.eventAt ?? null,
    jobStartedLat: item.progress.jobStartedLat ?? started?.lat ?? null,
    jobStartedLng: item.progress.jobStartedLng ?? started?.lng ?? null,
    jobStartedAccuracyM: item.progress.jobStartedAccuracyM ?? started?.accuracyM ?? null,
    jobCompletedAt: item.progress.jobCompletedAt ?? completed?.eventAt ?? null,
    jobCompletedLat: item.progress.jobCompletedLat ?? completed?.lat ?? null,
    jobCompletedLng: item.progress.jobCompletedLng ?? completed?.lng ?? null,
    jobCompletedAccuracyM: item.progress.jobCompletedAccuracyM ?? completed?.accuracyM ?? null,
    travelDurationSeconds,
    workDurationSeconds,
  };
}

export default function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const isAdmin = session?.user?.role === "admin";

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role === "employee") {
      (async () => {
        const { id } = await params;
        router.replace(`/my-tickets/${id}`);
      })();
    }
  }, [session, status, router, params]);

  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [newStatus, setNewStatus] = useState<TicketStatus>(TicketStatus.OPEN);
  const [savingStatus, setSavingStatus] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [progressItems, setProgressItems] = useState<AdminProgressItem[]>([]);
  const [progressLoading, setProgressLoading] = useState(false);
  const [progressError, setProgressError] = useState("");
  const [selectedProgressForMap, setSelectedProgressForMap] = useState<AdminProgressItem | null>(null);
  const [consumedParts, setConsumedParts] = useState<TicketConsumedPart[]>([]);
  const [consumedLoading, setConsumedLoading] = useState(false);
  const [consumedError, setConsumedError] = useState("");
  const [evidences, setEvidences] = useState<TicketEvidence[]>([]);
  const [signatures, setSignatures] = useState<TicketSignature[]>([]);
  const [signaturesLoading, setSignaturesLoading] = useState(false);
  const [evidencesLoading, setEvidencesLoading] = useState(false);

  useEffect(() => {
    (async () => {
      const { id } = await params;
      try {
        const data = await ticketsApi.get(id);
        setTicket(data);
        setNewStatus(data.status);
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load ticket");
      } finally {
        setLoading(false);
      }
    })();
  }, [params]);

  const getMapMarkers = (item: AdminProgressItem) => {
    if (item.events.length > 0) return item.events;

    const markers: AdminProgressItem["events"] = [];
    if (item.progress.leftToJobAt && item.progress.leftToJobLat != null && item.progress.leftToJobLng != null) {
      markers.push({
        eventType: TicketEventType.LEFT_TO_JOB,
        eventAt: item.progress.leftToJobAt,
        lat: item.progress.leftToJobLat,
        lng: item.progress.leftToJobLng,
        accuracyM: item.progress.leftToJobAccuracyM,
      });
    }
    if (item.progress.arrivedAtSiteAt && item.progress.arrivedAtSiteLat != null && item.progress.arrivedAtSiteLng != null) {
      markers.push({
        eventType: TicketEventType.ARRIVED_AT_SITE,
        eventAt: item.progress.arrivedAtSiteAt,
        lat: item.progress.arrivedAtSiteLat,
        lng: item.progress.arrivedAtSiteLng,
        accuracyM: item.progress.arrivedAtSiteAccuracyM,
      });
    }
    if (item.progress.jobStartedAt && item.progress.jobStartedLat != null && item.progress.jobStartedLng != null) {
      markers.push({
        eventType: TicketEventType.JOB_STARTED,
        eventAt: item.progress.jobStartedAt,
        lat: item.progress.jobStartedLat,
        lng: item.progress.jobStartedLng,
        accuracyM: item.progress.jobStartedAccuracyM,
      });
    }
    if (item.progress.jobCompletedAt && item.progress.jobCompletedLat != null && item.progress.jobCompletedLng != null) {
      markers.push({
        eventType: TicketEventType.JOB_COMPLETED,
        eventAt: item.progress.jobCompletedAt,
        lat: item.progress.jobCompletedLat,
        lng: item.progress.jobCompletedLng,
        accuracyM: item.progress.jobCompletedAccuracyM,
      });
    }
    return markers;
  };

  useEffect(() => {
    if (!ticket || !isAdmin) return;
    const fetchProgress = async () => {
      setProgressLoading(true);
      setProgressError("");
      try {
        const res = await fetch(`/api/admin/tickets/${ticket.id}/progress`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load ticket progress");
        setProgressItems(data.items ?? []);
      } catch (e: unknown) {
        setProgressError(e instanceof Error ? e.message : "Failed to load ticket progress");
      } finally {
        setProgressLoading(false);
      }
    };

    fetchProgress();
  }, [ticket, isAdmin]);

  useEffect(() => {
    if (!ticket) return;
    const fetchConsumedParts = async () => {
      setConsumedLoading(true);
      setConsumedError("");
      try {
        const res = await fetch(`/api/tickets/${ticket.id}/consumed-parts`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error ?? "Failed to load consumed parts");
        setConsumedParts(data.items ?? []);
      } catch (e: unknown) {
        setConsumedError(e instanceof Error ? e.message : "Failed to load consumed parts");
      } finally {
        setConsumedLoading(false);
      }
    };
    fetchConsumedParts();
  }, [ticket]);

  useEffect(() => {
    if (!ticket) return;
    const fetchEvidences = async () => {
      setEvidencesLoading(true);
      try {
        const data = await ticketEvidencesApi.list(ticket.id);
        setEvidences(data.items);
      } catch {
        setEvidences([]);
      } finally {
        setEvidencesLoading(false);
      }
    };
    fetchEvidences();
  }, [ticket]);

  useEffect(() => {
    if (!ticket) return;
    const fetchSignatures = async () => {
      setSignaturesLoading(true);
      try {
        const data = await ticketSignaturesApi.list(ticket.id);
        setSignatures(data.signatures);
      } catch {
        setSignatures([]);
      } finally {
        setSignaturesLoading(false);
      }
    };
    fetchSignatures();
  }, [ticket]);

  const handleStatusSave = async () => {
    if (!ticket || newStatus === ticket.status) return;
    setSavingStatus(true);
    setStatusError("");
    try {
      const updated = await ticketsApi.update(ticket.id, { status: newStatus });
      setTicket(updated);
      setNewStatus(updated.status);
    } catch (e: unknown) {
      setStatusError(e instanceof Error ? e.message : "Failed to update status");
    } finally {
      setSavingStatus(false);
    }
  };

  if (loading) return <p className="text-center text-gray-500 py-10">Loading…</p>;
  if (error || !ticket) return <p className="text-center text-red-500 py-10">{error || "Ticket not found"}</p>;

  return (
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <button onClick={() => router.push("/tickets")} className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
            <FiArrowLeft className="w-4 h-4" />
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 truncate">{ticket.customerName}</h1>
            <p className="text-xs text-gray-400 font-mono">#{ticket.id.slice(0, 8).toUpperCase()}</p>
          </div>
          <StatusBadge status={ticket.status} />
        </div>

        <div className="flex flex-col gap-4">
          {/* Info card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Ticket Info</h2>
            <div className="flex flex-col gap-3">
              <div>
                <p className="text-xs text-gray-400">Customer</p>
                <p className="text-sm font-medium text-gray-900">{ticket.customerName}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Scheduled</p>
                <p className="text-sm font-medium text-gray-900">{formatDate(ticket.scheduledAt)}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Created</p>
                <p className="text-sm text-gray-600">{formatDate(ticket.createdAt)}</p>
              </div>
            </div>
          </div>

          {/* Status card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Change Status</h2>
            <div className="flex gap-2">
              <select
                  className="flex-1 h-9 rounded-md border border-input bg-transparent px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                  value={newStatus}
                  onChange={(e) => setNewStatus(e.target.value as TicketStatus)}
                  disabled={savingStatus}
              >
                {Object.entries(STATUS_LABELS).map(([v, l]) => (
                    <option key={v} value={v}>{l}</option>
                ))}
              </select>
              <Button
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={handleStatusSave}
                  disabled={savingStatus || newStatus === ticket.status}
              >
                {savingStatus ? "Saving…" : "Save"}
              </Button>
            </div>
            {statusError && <p className="text-xs text-red-500 mt-2">{statusError}</p>}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Additional Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <p className="text-xs text-gray-400">Account Number</p>
                <p className="text-sm text-gray-900">{ticket.accountNumber ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">System</p>
                <p className="text-sm text-gray-900">{ticket.system ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Service Report Type</p>
                <p className="text-sm text-gray-900">
                  {ticket.serviceReportType
                      ? (SERVICE_REPORT_TYPE_LABELS[ticket.serviceReportType as ServiceReportType] ?? ticket.serviceReportType)
                      : "—"}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Address</p>
                <p className="text-sm text-gray-900">{ticket.address ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Panel</p>
                <p className="text-sm text-gray-900">{ticket.panel ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Model</p>
                <p className="text-sm text-gray-900">{ticket.model ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Requested By</p>
                <p className="text-sm text-gray-900">{ticket.requestedBy ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Phone Number</p>
                <p className="text-sm text-gray-900">{ticket.phoneNumber ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Cellphone Number</p>
                <p className="text-sm text-gray-900">{ticket.cellphoneNumber ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">Panel Location</p>
                <p className="text-sm text-gray-900">{ticket.panelLocation ?? "—"}</p>
              </div>
              <div>
                <p className="text-xs text-gray-400">A/C Adapter Location</p>
                <p className="text-sm text-gray-900">{ticket.acAdapterLocation ?? "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-gray-400">Reason for Call</p>
                <p className="text-sm text-gray-900 whitespace-pre-wrap">{ticket.reasonForCall ?? "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-gray-400">Corrective Action</p>
                <p className="text-sm text-gray-900 whitespace-pre-wrap">{ticket.correctiveAction ?? "—"}</p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-gray-400">Notes</p>
                <p className="text-sm text-gray-900 whitespace-pre-wrap">{ticket.notes ?? "—"}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Fire Alarm Inspection</h2>
            {!ticket.fireAlarmInspectionEnabled ? (
              <p className="text-sm text-gray-500">Not enabled for this ticket.</p>
            ) : !ticket.fireAlarmInspection ? (
              <p className="text-sm text-amber-600">Enabled, but checklist is not completed yet.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <p className="text-xs text-gray-400">System in test mode</p>
                  <p className="text-sm text-gray-900">{ticket.fireAlarmInspection.systemInTest ? "Yes" : "No"}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Technicians on test</p>
                  <p className="text-sm text-gray-900">{ticket.fireAlarmInspection.techniciansOnTest}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Battery sticker date</p>
                  <p className="text-sm text-gray-900">{ticket.fireAlarmInspection.batteryStickerDate}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Initiation device</p>
                  <p className="text-sm text-gray-900">
                    {INITIATION_DEVICE_TYPE_LABELS[ticket.fireAlarmInspection.initiationDeviceType]} ({ticket.fireAlarmInspection.initiationDeviceCount})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">Annunciating device</p>
                  <p className="text-sm text-gray-900">
                    {ANNUNCIATING_DEVICE_TYPE_LABELS[ticket.fireAlarmInspection.annunciatingDeviceType]} ({ticket.fireAlarmInspection.annunciatingDeviceCount})
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-400">System/NACS state</p>
                  <p className="text-sm text-gray-900">
                    {NACS_SYSTEM_STATE_LABELS[ticket.fireAlarmInspection.nacsSystemState]}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-400">Visual inspection notes</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{ticket.fireAlarmInspection.visualInspectionNotes}</p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs text-gray-400">NACS comments</p>
                  <p className="text-sm text-gray-900 whitespace-pre-wrap">{ticket.fireAlarmInspection.nacsComments}</p>
                </div>
              </div>
            )}
          </div>

          {/* Technicians card */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">
              Assigned Technicians ({ticket.assignments?.length ?? 0})
            </h2>
            {!ticket.assignments?.length ? (
                <p className="text-sm text-gray-400 text-center py-4">No technicians assigned yet</p>
            ) : (
                <div className="flex flex-col gap-3">
                  {ticket.assignments.map((a) => {
                    const name = a.technician?.userInfo
                        ? `${a.technician.userInfo.name} ${a.technician.userInfo.lastName}`.trim()
                        : a.technician?.email ?? "Unknown";
                    return (
                        <div key={a.id} className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-600 shrink-0">
                            {getInitials(name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
                            {a.technician?.email && (
                                <p className="text-xs text-gray-400 flex items-center gap-1 truncate">
                                  <FiMail className="w-3 h-3 shrink-0" />{a.technician.email}
                                </p>
                            )}
                            {a.technician?.userInfo?.cellphone && (
                                <p className="text-xs text-gray-400 flex items-center gap-1">
                                  <FiPhone className="w-3 h-3 shrink-0" />{a.technician.userInfo.cellphone}
                                </p>
                            )}
                          </div>
                          {a.isPrimary && (
                              <span className="ml-auto text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full font-medium shrink-0">Primary</span>
                          )}
                        </div>
                    );
                  })}
                </div>
            )}
          </div>

          {isAdmin && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
              <h2 className="text-sm font-semibold text-gray-700 mb-4">Progress Summary (By Employee)</h2>
              {progressLoading ? (
                <p className="text-sm text-gray-500">Loading progress...</p>
              ) : progressError ? (
                <p className="text-sm text-red-600">{progressError}</p>
              ) : progressItems.length === 0 ? (
                <p className="text-sm text-gray-500">No assigned employees.</p>
              ) : (
                <div className="space-y-4">
                  {progressItems.map((item) => {
                    const mergedProgress = getProgressFromEventsFallback(item);
                    const markerCount = getMapMarkers({ ...item, progress: mergedProgress }).length;
                    return (
                    <div key={item.employeeId} className="rounded-lg border border-gray-100 p-3">
                      <p className="text-sm font-semibold text-gray-900">{item.employeeName}</p>
                      <p className="text-xs text-gray-500 mb-2">{item.employeeEmail}</p>
                      <button
                        onClick={() => setSelectedProgressForMap({ ...item, progress: mergedProgress })}
                        className="mb-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                      >
                        <FiMapPin className="w-3 h-3" />
                        View actions on map ({markerCount})
                      </button>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-gray-700">
                        <p><span className="text-gray-500">Left to job: </span>{mergedProgress.leftToJobAt ? formatDate(mergedProgress.leftToJobAt) : "Not marked"}</p>
                        <p><span className="text-gray-500">Arrived at site: </span>{mergedProgress.arrivedAtSiteAt ? formatDate(mergedProgress.arrivedAtSiteAt) : "Not marked"}</p>
                        <p><span className="text-gray-500">Job started: </span>{mergedProgress.jobStartedAt ? formatDate(mergedProgress.jobStartedAt) : "Not marked"}</p>
                        <p><span className="text-gray-500">Job completed: </span>{mergedProgress.jobCompletedAt ? formatDate(mergedProgress.jobCompletedAt) : "Not marked"}</p>
                        <p><span className="text-gray-500">Travel time: </span>{formatDuration(mergedProgress.travelDurationSeconds)}</p>
                        <p><span className="text-gray-500">Work time: </span>{formatDuration(mergedProgress.workDurationSeconds)}</p>
                      </div>
                    </div>
                  )})}
                </div>
              )}
            </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Parts Used On This Ticket</h2>
            {consumedLoading ? (
              <p className="text-sm text-gray-500">Loading parts usage...</p>
            ) : consumedError ? (
              <p className="text-sm text-red-600">{consumedError}</p>
            ) : consumedParts.length === 0 ? (
              <p className="text-sm text-gray-500">No parts have been consumed on this ticket yet.</p>
            ) : (
              <div className="space-y-3">
                {consumedParts.map((part) => (
                  <div key={part.partId} className="rounded-lg border border-gray-100 p-3">
                    <p className="text-sm font-semibold text-gray-900">
                      {part.partNumber} · Qty used: {part.totalQuantity}
                    </p>
                    <p className="text-xs text-gray-500 mb-2">{part.partDescription}</p>
                    <div className="space-y-1">
                      {part.usages.map((usage) => (
                        <p key={usage.movementId} className="text-xs text-gray-600">
                          {usage.quantity} by {usage.technicianEmail ?? "Unknown technician"} ·{" "}
                          {formatDate(usage.createdAt)}
                          {usage.notes ? ` · ${usage.notes}` : ""}
                        </p>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Ticket Evidences (Photos)</h2>
            {evidencesLoading ? (
              <p className="text-sm text-gray-500">Loading evidences...</p>
            ) : evidences.length === 0 ? (
              <p className="text-sm text-gray-500">No evidences uploaded yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {evidences.map((ev) => (
                  <a key={ev.id} href={ev.viewUrl} target="_blank" rel="noreferrer" className="group block">
                    <img
                      src={ev.viewUrl}
                      alt={ev.originalFileName}
                      className="w-full h-28 object-cover rounded-lg border border-gray-200 group-hover:opacity-90 transition-opacity"
                    />
                    <p className="text-xs text-gray-500 mt-1 truncate">{ev.originalFileName}</p>
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* ── SIGNATURES ── */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Signatures</h2>
            {signaturesLoading ? (
                <p className="text-sm text-gray-500">Loading signatures...</p>
            ) : (
                <div className="flex flex-col gap-6">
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
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-2 pb-6">
            <Button
                variant="outline"
                className={isAdmin ? "flex-1" : "w-full"}
                onClick={() => router.push(`/tickets/${ticket.id}/edit`)}
            >
              <FiEdit2 className="w-4 h-4 mr-2" /> Edit Ticket
            </Button>
            {isAdmin && (
                <Button
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
                    onClick={() => router.push(`/tickets/${ticket.id}/assign`)}
                >
                  <FiUserPlus className="w-4 h-4 mr-2" /> Manage Assignment
                </Button>
            )}
          </div>
        </div>

        {selectedProgressForMap && (
          <TicketEventsMapModal
            open={true}
            onClose={() => setSelectedProgressForMap(null)}
            title={`${selectedProgressForMap.employeeName} — Ticket Actions`}
            markers={getMapMarkers(selectedProgressForMap)}
          />
        )}
      </div>
  );
}
