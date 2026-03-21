/**
 * inventoryApi.ts
 * Cliente HTTP del módulo de inventario.
 * Todos los tipos se importan desde inventoryTypes.ts.
 */

// ─── Re-exports públicos ──────────────────────────────────────────────────────
export {
  PartState,
  PartType,
  InventoryLocationType,
  PartMovementType,
  PART_STATE_LABELS,
  PART_STATE_COLORS,
  PART_TYPE_LABELS,
  PART_TYPE_COLORS,
  MOVEMENT_TYPE_LABELS,
} from "./inventoryTypes";

export type {
  InventoryPart,
  CreatePartDto,
  UpdatePartDto,
  AdjustQuantityDto,
  InventoryFilters,
  PaginatedPartsResponse,
  AdjustQuantityResult,
  AssignPartDto,
  ConsumePartDto,
  ReturnPartDto,
  TechnicianPartStockRow,
  InventoryMovement,
} from "./inventoryTypes";

import type {
  InventoryPart,
  CreatePartDto,
  UpdatePartDto,
  PaginatedPartsResponse,
  AdjustQuantityResult,
  InventoryFilters,
  AssignPartDto,
  ConsumePartDto,
  ReturnPartDto,
  TechnicianPartStockRow,
  InventoryMovement,
} from "./inventoryTypes";

// ─── fetch helper ─────────────────────────────────────────────────────────────

async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? "Request failed");
  return data as T;
}

// ─── API client ───────────────────────────────────────────────────────────────

export const inventoryApi = {
  list: (params?: InventoryFilters) => {
    const qs = new URLSearchParams();
    if (params?.q)                          qs.set("q",        params.q);
    if (params?.type)                       qs.set("type",     params.type);
    if (params?.state)                      qs.set("state",    params.state);
    if (params?.isActive !== undefined)     qs.set("isActive", String(params.isActive));
    if (params?.page)                       qs.set("page",     String(params.page));
    if (params?.limit)                      qs.set("limit",    String(params.limit));
    const q = qs.toString();
    return apiFetch<PaginatedPartsResponse>(
      `/api/admin/inventory/parts${q ? `?${q}` : ""}`
    );
  },

  get: (id: string) =>
    apiFetch<InventoryPart>(`/api/admin/inventory/parts/${id}`),

  create: (body: CreatePartDto) =>
    apiFetch<InventoryPart>("/api/admin/inventory/parts", {
      method: "POST",
      body:   JSON.stringify(body),
    }),

  update: (id: string, body: UpdatePartDto) =>
    apiFetch<InventoryPart>(`/api/admin/inventory/parts/${id}`, {
      method: "PATCH",
      body:   JSON.stringify(body),
    }),

  adjustQuantity: (id: string, delta: number, reason?: string) =>
    apiFetch<AdjustQuantityResult>(
      `/api/admin/inventory/parts/${id}/adjust`,
      {
        method: "POST",
        body:   JSON.stringify({ delta, reason }),
      }
    ),

  delete: (id: string) =>
    apiFetch<{ message: string }>(`/api/admin/inventory/parts/${id}`, {
      method: "DELETE",
    }),

  restore: (id: string) =>
    apiFetch<InventoryPart>(`/api/admin/inventory/parts/${id}/restore`, {
      method: "PATCH",
    }),

  assignToTechnician: (body: AssignPartDto) =>
    apiFetch<{
      partId: string;
      partNumber: string;
      hqQuantity: number;
      technicianId: string;
      technicianQuantity: number;
    }>("/api/admin/inventory/assignments", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  getTechnicianStock: (technicianId: string) =>
    apiFetch<{ items: TechnicianPartStockRow[] }>(
      `/api/admin/inventory/technicians/${technicianId}/stock`
    ),

  movements: (params?: { technicianId?: string; partId?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.technicianId) qs.set("technicianId", params.technicianId);
    if (params?.partId) qs.set("partId", params.partId);
    if (params?.limit != null) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return apiFetch<{ items: InventoryMovement[] }>(
      `/api/admin/inventory/movements${q ? `?${q}` : ""}`
    );
  },

  myStock: () =>
    apiFetch<{ items: TechnicianPartStockRow[] }>("/api/employee/inventory/stock"),

  consumeOnTicket: (body: ConsumePartDto) =>
    apiFetch<{
      partId: string;
      ticketId: string;
      technicianId: string;
      remainingQuantity: number;
    }>("/api/employee/inventory/consume", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  returnToHq: (body: ReturnPartDto) =>
    apiFetch<{
      partId: string;
      technicianId: string;
      technicianQuantity: number;
      hqQuantity: number;
    }>("/api/employee/inventory/return", {
      method: "POST",
      body: JSON.stringify(body),
    }),

  myMovements: (params?: { partId?: string; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.partId) qs.set("partId", params.partId);
    if (params?.limit != null) qs.set("limit", String(params.limit));
    const q = qs.toString();
    return apiFetch<{ items: InventoryMovement[] }>(
      `/api/employee/inventory/movements${q ? `?${q}` : ""}`
    );
  },
};
