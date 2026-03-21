"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  employeeTicketsApi,
  EmployeeTicketDetailResponse,
  STATUS_COLORS,
  STATUS_LABELS,
  TicketStatus,
  TICKET_EVENT_LABELS,
  ticketEvidencesApi,
  ticketSignaturesApi,
  SignerType,
} from "@/lib/ticketsApi";
import { FiArrowLeft } from "react-icons/fi";
import type { TicketSignature } from "@/lib/ticketsApi";
import SignatureCanvas from "@/components/SignatureCanvas";

interface TicketConsumedPart {
  partId: string;
  partNumber: string;
  partDescription: string;
  totalQuantity: number;
}

interface TicketEvidence {
  id: string;
  originalFileName: string;
  mimeType: string;
  fileSize: number;
  createdAt: string;
  viewUrl: string;
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function MyTicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const {data: session, status} = useSession();
  const router = useRouter();
  const [detail, setDetail] = useState<EmployeeTicketDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [consumedParts, setConsumedParts] = useState<TicketConsumedPart[]>([]);
  const [consumedLoading, setConsumedLoading] = useState(false);
  const [evidences, setEvidences] = useState<TicketEvidence[]>([]);
  const [uploadingEvidence, setUploadingEvidence] = useState(false);
  const [signatures, setSignatures] = useState<TicketSignature[]>([]);

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "employee") {
      router.push("/tickets");
      return;
    }
    (async () => {
      const {id} = await params;
      try {
        const data = await employeeTicketsApi.get(id);
        setDetail(data);
        setConsumedLoading(true);
        try {
          const res = await fetch(`/api/tickets/${id}/consumed-parts`, {cache: "no-store"});
          const body = await res.json();
          if (res.ok) setConsumedParts(body.items ?? []);
        } finally {
          setConsumedLoading(false);
        }
        const evidencesRes = await ticketEvidencesApi.list(id);
        setEvidences(evidencesRes.items);
        try {
          const signaturesRes = await ticketSignaturesApi.list(id);
          setSignatures(signaturesRes.signatures);
        } catch {
          setSignatures([]);
        }
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load ticket detail");
      } finally {
        setLoading(false);
      }
    })();
  }, [params, router, session, status]);

  const submitNextEvent = async () => {
    if (!detail?.nextAllowedEvent || submitting) return;
    setSubmitting(true);
    setError("");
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

      const {id} = await params;
      const result = await employeeTicketsApi.createEvent(id, {
        eventType: detail.nextAllowedEvent,
        lat: position.coords.latitude,
        lng: position.coords.longitude,
        accuracy: position.coords.accuracy ?? null,
      });

      setDetail((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          progress: result.progress,
          nextAllowedEvent: result.nextAllowedEvent,
        };
      });
    } catch (e: unknown) {
      if (e && typeof e === "object" && "code" in e) {
        const geoError = e as GeolocationPositionError;
        if (geoError.code === geoError.PERMISSION_DENIED) {
          setError("Location permission denied. Please enable it in browser settings.");
        } else {
          setError("Could not get your location. Try again.");
        }
      } else {
        setError(e instanceof Error ? e.message : "Could not register progress event");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const uploadEvidenceFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const {id} = await params;
    setUploadingEvidence(true);
    setError("");
    try {
      for (const file of Array.from(files)) {
        const presign = await ticketEvidencesApi.presign(id, {
          fileName: file.name,
          contentType: file.type,
          fileSize: file.size,
        });

        const uploadRes = await fetch(presign.uploadUrl, {
          method: "PUT",
          headers: {
            "Content-Type": file.type,
          },
          body: file,
        });
        if (!uploadRes.ok) {
          throw new Error(`Failed uploading ${file.name}`);
        }

        await ticketEvidencesApi.register(id, {
          key: presign.key,
          originalFileName: file.name,
          mimeType: file.type,
          fileSize: file.size,
        });
      }

      const refreshed = await ticketEvidencesApi.list(id);
      setEvidences(refreshed.items);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed uploading evidence");
    } finally {
      setUploadingEvidence(false);
    }
  };

  if (loading) return <p className="text-center text-gray-500 py-10">Loading...</p>;
  if (!detail) return <p className="text-center text-red-500 py-10">{error || "Ticket not found"}</p>;

  const ticketStatus = detail.ticket.status;
  return (
      <>
        <div className="flex items-center gap-3 mb-6">
          <button
              onClick={() => router.push("/my-tickets")}
              className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50"
          >
            <FiArrowLeft className="w-4 h-4"/>
          </button>
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-900 truncate">
              {detail.ticket.customerName}
            </h1>
          </div>
          <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[ticketStatus]}`}
          >
          {STATUS_LABELS[ticketStatus]}
        </span>
        </div>

        {error && (
            <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
              {error}
            </div>
        )}

        <div className="max-w-2xl w-full mx-auto flex flex-col gap-4">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Ticket</h2>
            <div className="space-y-2">
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Customer: </span>
                {detail.ticket.customerName}
              </p>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Scheduled: </span>
                {formatDate(detail.ticket.scheduledAt)}
              </p>
              <p className="text-sm text-gray-700">
                <span className="text-gray-500">Status: </span>
                {STATUS_LABELS[detail.ticket.status]}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            {detail.nextAllowedEvent ? (
                <button
                    onClick={submitNextEvent}
                    disabled={submitting}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-medium rounded-lg transition-colors text-sm"
                >
                  {submitting ? "Submitting..." : TICKET_EVENT_LABELS[detail.nextAllowedEvent]}
                </button>
            ) : (
                <p className="text-sm font-medium text-green-700">Job completed</p>
            )}
          </div>

          {detail.ticket.status !== TicketStatus.COMPLETED && (
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
                <button
                    onClick={async () => {
                      const {id} = await params;
                      router.push(`/tickets/${id}/edit`);
                    }}
                    className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white font-medium rounded-lg transition-colors text-sm"
                >
                  Edit Ticket Info
                </button>
              </div>
          )}

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Parts Used On This Ticket</h2>
            {consumedLoading ? (
                <p className="text-sm text-gray-500">Loading parts usage...</p>
            ) : consumedParts.length === 0 ? (
                <p className="text-sm text-gray-500">No parts have been consumed on this ticket yet.</p>
            ) : (
                <div className="space-y-2">
                  {consumedParts.map((part) => (
                      <div key={part.partId} className="rounded-lg border border-gray-100 p-3">
                        <p className="text-sm font-semibold text-gray-900">
                          {part.partNumber} · Qty used: {part.totalQuantity}
                        </p>
                        <p className="text-xs text-gray-500">{part.partDescription}</p>
                      </div>
                  ))}
                </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-3">Ticket Evidences (Photos)</h2>
            <label
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer">
              <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => uploadEvidenceFiles(e.target.files)}
                  disabled={uploadingEvidence}
              />
              {uploadingEvidence ? "Uploading..." : "Upload photos"}
            </label>

            {evidences.length === 0 ? (
                <p className="text-sm text-gray-500 mt-3">No evidences uploaded yet.</p>
            ) : (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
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
            <div className="flex flex-col gap-6">
              <SignatureCanvas
                  label="Customer Signature"
                  existingSignature={signatures.find((s) => s.signerType === SignerType.CUSTOMER)?.signature ?? null}
                  onSave={async (base64) => {
                    const {id} = await params;
                    const saved = await ticketSignaturesApi.save(id, {
                      signerType: SignerType.CUSTOMER,
                      signature: base64,
                    });
                    setSignatures((prev) => [...prev.filter((s) => s.signerType !== SignerType.CUSTOMER), saved]);
                  }}
              />
              <SignatureCanvas
                  label={`Tech Signature — ${session?.user?.name ?? "You"}`}
                  existingSignature={signatures.find((s) => s.signerType === SignerType.TECH && s.technicianId === session?.user?.id)?.signature ?? null}
                  onSave={async (base64) => {
                    const {id} = await params;
                    const saved = await ticketSignaturesApi.save(id, {
                      signerType: SignerType.TECH,
                      technicianId: session?.user?.id,
                      signature: base64,
                    });
                    setSignatures((prev) => [
                      ...prev.filter((s) => !(s.signerType === SignerType.TECH && s.technicianId === session?.user?.id)),
                      saved,
                    ]);
                  }}
              />
            </div>
          </div>
        </div>

      </>
  );
}
