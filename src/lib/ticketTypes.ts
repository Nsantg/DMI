// src/lib/ticketTypes.ts
// Separado para evitar referencias circulares en el build

export enum TicketStatus {
  OPEN = "OPEN",
  ASSIGNED = "ASSIGNED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELED = "CANCELED",
}

export enum ServiceReportType {
  BILLABLE = "BILLABLE",
  FULL_WARRANTY = "FULL_WARRANTY",
  EXTENDED_WARRANTY = "EXTENDED_WARRANTY",
  MATERIAL_WARRANTY_ONLY = "MATERIAL_WARRANTY_ONLY",
  LABOR_WARRANTY_ONLY = "LABOR_WARRANTY_ONLY",
  OTHER = "OTHER",
}

export enum TicketEventType {
  LEFT_TO_JOB = "LEFT_TO_JOB",
  ARRIVED_AT_SITE = "ARRIVED_AT_SITE",
  JOB_STARTED = "JOB_STARTED",
  JOB_COMPLETED = "JOB_COMPLETED",
}

export enum InitiationDeviceType {
  SMOKE_DETECTOR = "SMOKE_DETECTOR",
  HEAT_DETECTOR = "HEAT_DETECTOR",
  PULLSTATION = "PULLSTATION",
  CO_DETECTOR = "CO_DETECTOR",
  SPRINKLER_SYSTEM = "SPRINKLER_SYSTEM",
  OTHER = "OTHER",
}

export enum AnnunciatingDeviceType {
  KEYPAD = "KEYPAD",
  HORNSTROBE = "HORNSTROBE",
  STROBE = "STROBE",
  OTHER = "OTHER",
}

export enum NacsSystemState {
  NORMAL_CONNECTED = "NORMAL_CONNECTED",
  NOT_NORMAL_OR_DISCONNECTED = "NOT_NORMAL_OR_DISCONNECTED",
}

export const SERVICE_REPORT_TYPE_LABELS: Record<ServiceReportType, string> = {
  BILLABLE: "Billable",
  FULL_WARRANTY: "Full Warranty",
  EXTENDED_WARRANTY: "Extended Warranty",
  MATERIAL_WARRANTY_ONLY: "Material Warranty Only",
  LABOR_WARRANTY_ONLY: "Labor Warranty Only",
  OTHER: "Other",
};

export const TICKET_EVENT_LABELS: Record<TicketEventType, string> = {
  LEFT_TO_JOB: "Leave for Job",
  ARRIVED_AT_SITE: "Arrived at Site",
  JOB_STARTED: "Start Job",
  JOB_COMPLETED: "Complete Job",
};

export const INITIATION_DEVICE_TYPE_LABELS: Record<InitiationDeviceType, string> = {
  SMOKE_DETECTOR: "Smoke Detector",
  HEAT_DETECTOR: "Heat Detector",
  PULLSTATION: "Pullstation",
  CO_DETECTOR: "CO Detector",
  SPRINKLER_SYSTEM: "Sprinkler System",
  OTHER: "Other",
};

export const ANNUNCIATING_DEVICE_TYPE_LABELS: Record<AnnunciatingDeviceType, string> = {
  KEYPAD: "Keypad",
  HORNSTROBE: "Hornstrobe",
  STROBE: "Strobe",
  OTHER: "Other",
};

export const NACS_SYSTEM_STATE_LABELS: Record<NacsSystemState, string> = {
  NORMAL_CONNECTED: "Yes, normal and connected",
  NOT_NORMAL_OR_DISCONNECTED: "No, issue detected",
};

export const STATUS_LABELS: Record<TicketStatus, string> = {
  OPEN: "Open",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  CANCELED: "Canceled",
};

export const STATUS_COLORS: Record<TicketStatus, string> = {
  OPEN: "bg-amber-100 text-amber-700",
  ASSIGNED: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELED: "bg-gray-100 text-gray-500",
};

export interface TechnicianInfo {
  id: string;
  email: string;
  role: string;
  userInfo?: { name: string; lastName: string; cellphone: string };
}

export interface TicketAssignment {
  id: string;
  ticketId: string;
  technicianId: string;
  assignedByAdminId: string;
  assignedAt: string;
  isPrimary: boolean;
  technician?: TechnicianInfo;
}

export interface ServiceTicket {
  id: string;
  customerName: string;
  scheduledAt: string;
  status: TicketStatus;
  createdByAdminId: string;
  createdAt: string;
  updatedAt: string;
  assignments: TicketAssignment[];
  technicianCount?: number;
  technicianNames?: string[];
  // Additional details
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
    id: string;
    ticketId: string;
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
    createdAt: string;
    updatedAt: string;
  } | null;
}

export interface EmployeeTicketProgress {
  leftToJobAt: string | null;
  arrivedAtSiteAt: string | null;
  jobStartedAt: string | null;
  jobCompletedAt: string | null;
  travelDurationSeconds: number | null;
  workDurationSeconds: number | null;
}

export interface EmployeeTicketBasic {
  id: string;
  customerName: string;
  scheduledAt: string;
  status: TicketStatus;
}

export enum SignerType {
  CUSTOMER = "customer",
  TECH = "tech",
}

export interface TicketSignature {
  id: string;
  ticketId: string;
  signerType: SignerType;
  technicianId: string | null;
  signature: string;
  signedAt: string;
}

export interface EmployeeTicketDetailResponse {
  ticket: EmployeeTicketBasic;
  progress: EmployeeTicketProgress;
  nextAllowedEvent: TicketEventType | null;
}
