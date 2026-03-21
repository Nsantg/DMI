/**
 * inventoryTypes.ts
 * Fuente única de verdad para todos los tipos del módulo de inventario
 * (frontend + API client). No importar desde aquí en código server-only.
 */

// ─── Enums ────────────────────────────────────────────────────────────────────

export enum PartState {
  NEW  = "NEW",
  USED = "USED",
}

export enum PartType {
  FIRE    = "FIRE",
  BURGLAR = "BURGLAR",
  CCTV    = "CCTV",
  ACCESS  = "ACCESS",
  SOUND   = "SOUND",
  OTHER   = "OTHER",
}

export enum InventoryLocationType {
  HQ = "HQ",
  TECHNICIAN = "TECHNICIAN",
  CONSUMED = "CONSUMED",
}

export enum PartMovementType {
  INBOUND_HQ = "INBOUND_HQ",
  ASSIGN_TO_TECH = "ASSIGN_TO_TECH",
  RETURN_TO_HQ = "RETURN_TO_HQ",
  CONSUME_ON_TICKET = "CONSUME_ON_TICKET",
  ADJUSTMENT = "ADJUSTMENT",
}

// ─── Etiquetas y colores (display) ────────────────────────────────────────────

export const PART_STATE_LABELS: Record<PartState, string> = {
  NEW:  "New",
  USED: "Used",
};

export const PART_STATE_COLORS: Record<PartState, string> = {
  NEW:  "bg-green-100 text-green-700",
  USED: "bg-amber-100 text-amber-700",
};

export const PART_TYPE_LABELS: Record<PartType, string> = {
  FIRE:    "Fire",
  BURGLAR: "Burglar",
  CCTV:    "CCTV",
  ACCESS:  "Access",
  SOUND:   "Sound",
  OTHER:   "Other",
};

export const PART_TYPE_COLORS: Record<PartType, string> = {
  FIRE:    "bg-red-100 text-red-700",
  BURGLAR: "bg-orange-100 text-orange-700",
  CCTV:    "bg-blue-100 text-blue-700",
  ACCESS:  "bg-purple-100 text-purple-700",
  SOUND:   "bg-teal-100 text-teal-700",
  OTHER:   "bg-gray-100 text-gray-600",
};

export const MOVEMENT_TYPE_LABELS: Record<PartMovementType, string> = {
  INBOUND_HQ: "Inbound to HQ",
  ASSIGN_TO_TECH: "Assigned to technician",
  RETURN_TO_HQ: "Returned to HQ",
  CONSUME_ON_TICKET: "Consumed on ticket",
  ADJUSTMENT: "Adjustment",
};

// ─── Interfaces de dominio ────────────────────────────────────────────────────

export interface InventoryPart {
  id: string;
  partName: string;
  sku: string;
  partNumber: string;
  description: string;
  quantity: number;
  price?: number | null;
  brand?: string | null;
  state: PartState;
  type: PartType;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface TechnicianPartStockRow {
  partId: string;
  technicianId: string;
  quantity: number;
  partNumber: string;
  description: string;
  type: PartType;
  state: PartState;
  brand?: string | null;
}

export interface InventoryMovement {
  id: string;
  partId: string;
  partNumber: string;
  partDescription: string;
  quantity: number;
  movementType: PartMovementType;
  fromLocationType: InventoryLocationType;
  toLocationType: InventoryLocationType;
  fromUserId?: string | null;
  fromUserEmail?: string | null;
  toUserId?: string | null;
  toUserEmail?: string | null;
  ticketId?: string | null;
  notes?: string | null;
  createdByUserId: string;
  createdAt: string;
}

// ─── DTOs ─────────────────────────────────────────────────────────────────────

export interface CreatePartDto {
  partName: string;
  sku: string;
  partNumber: string;
  description: string;
  quantity?: number;
  price?: number | null;
  brand?: string | null;
  state: PartState;
  type: PartType;
}

export interface UpdatePartDto {
  partName?: string;
  sku?: string;
  partNumber?: string;
  description?: string;
  quantity?: number;
  price?: number | null;
  brand?: string | null;
  state?: PartState;
  type?: PartType;
  isActive?: boolean;
}

export interface AdjustQuantityDto {
  delta: number;
  reason?: string;
}

export interface AssignPartDto {
  partId: string;
  technicianId: string;
  quantity: number;
  notes?: string;
}

export interface ConsumePartDto {
  partId: string;
  ticketId: string;
  quantity: number;
  notes?: string;
}

export interface ReturnPartDto {
  partId: string;
  quantity: number;
  notes?: string;
}

// ─── Filtros ──────────────────────────────────────────────────────────────────

export interface InventoryFilters {
  q?: string;
  type?: PartType;
  state?: PartState;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

// ─── Respuesta paginada ───────────────────────────────────────────────────────

export interface PaginatedPartsResponse {
  items: InventoryPart[];
  pagination: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

// ─── Resultado de adjustQuantity ─────────────────────────────────────────────

export interface AdjustQuantityResult {
  id: string;
  partNumber: string;
  quantity: number;
}
