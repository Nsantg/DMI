// src/lib/ticketsApi.ts
export {
  TicketStatus,
  ServiceReportType,
  TicketEventType,
  InitiationDeviceType,
  AnnunciatingDeviceType,
  NacsSystemState,
  SignerType,
  STATUS_LABELS,
  STATUS_COLORS,
  SERVICE_REPORT_TYPE_LABELS,
  TICKET_EVENT_LABELS,
  INITIATION_DEVICE_TYPE_LABELS,
  ANNUNCIATING_DEVICE_TYPE_LABELS,
  NACS_SYSTEM_STATE_LABELS,
} from "./ticketTypes";
export type {
  ServiceTicket,
  TechnicianInfo,
  TicketAssignment,
  EmployeeTicketBasic,
  EmployeeTicketDetailResponse,
  TicketSignature,
} from "./ticketTypes";

import type {
  ServiceTicket,
  TechnicianInfo,
  EmployeeTicketBasic,
  EmployeeTicketDetailResponse,
  TicketSignature,
} from "./ticketTypes";
import {
  TicketStatus,
  ServiceReportType,
  TicketEventType,
  InitiationDeviceType,
  AnnunciatingDeviceType,
  NacsSystemState,
  SignerType,
} from "./ticketTypes";

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

interface AdditionalDetails {
  accountNumber?: string | null;
  system?: string | null;
  serviceReportType?: ServiceReportType | null;
  address?: string | null;
  panel?: string | null;
  model?: string | null;
  requestedBy?: string | null;
  phoneNumber?: string | null;
  cellphoneNumber?: string | null;
  panelLocation?: string | null;
  acAdapterLocation?: string | null;
  reasonForCall?: string | null;
  correctiveAction?: string | null;
  notes?: string | null;
  fireAlarmInspectionEnabled?: boolean;
  fireAlarmInspection?: {
    systemInTest: boolean;
    techniciansOnTest: number;
    visualInspectionNotes: string;
    batteryStickerDate: string;
    initiationDeviceType: InitiationDeviceType;
    initiationDeviceCount: number;
    annunciatingDeviceType: AnnunciatingDeviceType;
    annunciatingDeviceCount: number;
    nacsSystemState: NacsSystemState;
    nacsComments: string;
  } | null;
}

export const ticketsApi = {
  list: (params?: {
    status?: string;
    customerName?: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set("status", params.status);
    if (params?.customerName) qs.set("customerName", params.customerName);
    if (params?.from) qs.set("from", params.from);
    if (params?.to) qs.set("to", params.to);
    if (params?.page != null) qs.set("page", String(params.page));
    if (params?.limit != null) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return apiFetch<{ data: ServiceTicket[]; total: number; page: number; limit: number; totalPages: number }>(
      `/api/tickets${q ? `?${q}` : ""}`
    );
  },

  get: (id: string) => apiFetch<ServiceTicket>(`/api/tickets/${id}`),

  create: (body: { customerName: string; scheduledAt: string; status?: TicketStatus } & AdditionalDetails) =>
    apiFetch<ServiceTicket>("/api/tickets", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  update: (id: string, body: { customerName?: string; scheduledAt?: string; status?: TicketStatus } & AdditionalDetails) =>
    apiFetch<ServiceTicket>(`/api/tickets/${id}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    }),

  assign: (id: string, body: { technicianIdsToAdd?: string[]; technicianIdsToRemove?: string[] }) =>
    apiFetch<ServiceTicket>(`/api/tickets/${id}/assign`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const employeesApi = {
  list: () => apiFetch<TechnicianInfo[]>("/api/users?role=employee"),
};

export const employeeTicketsApi = {
  list: () => apiFetch<{ items: EmployeeTicketBasic[] }>("/api/employee/tickets"),

  get: (id: string) =>
    apiFetch<EmployeeTicketDetailResponse>(`/api/employee/tickets/${id}`),

  createEvent: (
    id: string,
    body: {
      eventType: TicketEventType;
      lat: number;
      lng: number;
      accuracy?: number | null;
    }
  ) =>
    apiFetch<{
      progress: EmployeeTicketDetailResponse["progress"];
      nextAllowedEvent: EmployeeTicketDetailResponse["nextAllowedEvent"];
    }>(`/api/employee/tickets/${id}/events`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};

export const ticketEvidencesApi = {
  list: (ticketId: string) =>
    apiFetch<{
      items: {
        id: string;
        ticketId: string;
        uploadedByUserId: string;
        originalFileName: string;
        mimeType: string;
        fileSize: number;
        createdAt: string;
        viewUrl: string;
      }[];
    }>(`/api/tickets/${ticketId}/evidences`),

  presign: (
    ticketId: string,
    body: { fileName: string; contentType: string; fileSize: number }
  ) =>
    apiFetch<{ uploadUrl: string; key: string; expiresIn: number }>(
      `/api/tickets/${ticketId}/evidences/presign`,
      {
        method: "POST",
        body: JSON.stringify(body),
      }
    ),

  register: (
    ticketId: string,
    body: {
      key: string;
      originalFileName: string;
      mimeType: string;
      fileSize: number;
    }
  ) =>
    apiFetch(`/api/tickets/${ticketId}/evidences`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
};
export const ticketSignaturesApi = {
  list: (ticketId: string) =>
      apiFetch<{ signatures: TicketSignature[] }>(
          `/api/tickets/${ticketId}/signatures`
      ),

  save: (
      ticketId: string,
      body: {
        signerType: SignerType;
        technicianId?: string | null;
        signature: string;
      }
  ) =>
      apiFetch<TicketSignature>(`/api/tickets/${ticketId}/signatures`, {
        method: "POST",
        body: JSON.stringify(body),
      }),
};
