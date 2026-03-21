"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  PartState,
  PartType,
  PART_STATE_LABELS,
  PART_STATE_COLORS,
  PART_TYPE_LABELS,
  PART_TYPE_COLORS,
  type InventoryPart,
} from "@/lib/inventoryTypes";
import { inventoryApi } from "@/lib/inventoryApi";
import {
  useInventoryParts,
  type InventoryPartsFilters,
} from "@/hooks/useInventoryParts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Pagination from "@/components/Pagination";
import InventoryPartModal from "@/components/InventoryPartModal";
import AdjustQuantityModal from "@/components/AdjustQuantityModal";
import DeleteConfirmModal from "@/components/DeleteConfirmModal";
import RestoreConfirmModal from "@/components/RestoreConfirmModal";
import { FiSearch, FiEdit2, FiSliders, FiTrash2, FiPlus, FiRefreshCw } from "react-icons/fi";
import { Toaster, toast } from "react-hot-toast";

function toastSuccess(message: string) {
  toast.custom(
    (t) => (
      <div className={`flex items-center gap-3 bg-white border border-gray-200 shadow-lg rounded-lg px-5 py-3 min-w-[240px] transition-all ${t.visible ? "opacity-100 translate-y-0" : "opacity-0 -translate-y-2"}`}>
        <div className="flex items-center justify-center w-8 h-8 rounded-full border-2 border-green-400 shrink-0">
          <svg className="w-4 h-4 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <span className="font-bold text-gray-800 uppercase text-sm tracking-wide">{message}</span>
      </div>
    ),
    { duration: 2500 }
  );
}

const LIMIT = 10;
const MOVEMENTS_PER_PAGE = 6;

function buildPageItems(totalPages: number, page: number): Array<number | "…"> {
  const pages: Array<number | "…"> = [];
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    return pages;
  }
  pages.push(1);
  if (page > 3) pages.push("…");
  for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pages.push(i);
  if (page < totalPages - 2) pages.push("…");
  pages.push(totalPages);
  return pages;
}

// ─── Badges ───────────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: PartType }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${PART_TYPE_COLORS[type]}`}>
      {PART_TYPE_LABELS[type]}
    </span>
  );
}

function StateBadge({ state }: { state: PartState }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ${PART_STATE_COLORS[state]}`}>
      {PART_STATE_LABELS[state]}
    </span>
  );
}

function formatPrice(price?: number | null) {
  if (price == null) return <span className="text-gray-400">—</span>;
  return `$${Number(price).toFixed(2)}`;
}

// ─── Skeleton row ─────────────────────────────────────────────────────────────

function SkeletonRow({ cols }: { cols: number }) {
  return (
    <tr className="border-b border-gray-50">
      {Array.from({ length: cols }).map((_, i) => (
        <td key={i} className="px-4 py-3">
          <div className="h-4 rounded bg-gray-100 animate-pulse" />
        </td>
      ))}
    </tr>
  );
}

// ─── Parts table (shared) ─────────────────────────────────────────────────────

type TabMode = "active" | "deactivated";

interface PartsTableProps {
  mode: TabMode;
  items: InventoryPart[];
  loading: boolean;
  onEdit: (part: InventoryPart) => void;
  onAdjust: (part: InventoryPart) => void;
  onDelete: (part: InventoryPart) => void;
  onRestore: (part: InventoryPart) => void;
}

function PartsTable({ mode, items, loading, onEdit, onAdjust, onDelete, onRestore }: PartsTableProps) {
  return (
    <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50">
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Part Name</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Part Number</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">SKU</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Description</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Type</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">State</th>
            <th className="text-left px-4 py-3 font-semibold text-gray-600">Brand</th>
            <th className="text-right px-4 py-3 font-semibold text-gray-600">Qty</th>
            <th className="text-right px-4 py-3 font-semibold text-gray-600">Price</th>
            <th className="text-right px-4 py-3 font-semibold text-gray-600">Actions</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            Array.from({ length: LIMIT }).map((_, i) => <SkeletonRow key={i} cols={10} />)
          ) : items.length === 0 ? (
            <tr>
              <td colSpan={10} className="text-center py-16">
                <div className="flex flex-col items-center gap-2 text-gray-400">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
                  </svg>
                  <p className="text-sm">No parts found</p>
                </div>
              </td>
            </tr>
          ) : (
            items.map((part) => (
              <tr key={part.id} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-gray-900 font-medium">{part.partName}</td>
                <td className="px-4 py-3 font-mono font-medium text-gray-900">{part.partNumber}</td>
                <td className="px-4 py-3 font-mono text-gray-700">{part.sku}</td>
                <td className="px-4 py-3 text-gray-600 max-w-[220px] truncate">{part.description}</td>
                <td className="px-4 py-3"><TypeBadge type={part.type} /></td>
                <td className="px-4 py-3"><StateBadge state={part.state} /></td>
                <td className="px-4 py-3 text-gray-500">{part.brand ?? <span className="text-gray-300">—</span>}</td>
                <td className="px-4 py-3 text-right font-semibold text-gray-900">{part.quantity}</td>
                <td className="px-4 py-3 text-right text-gray-600">{formatPrice(part.price)}</td>
                <td className="px-4 py-3">
                  <div className="flex items-center justify-end gap-2">
                    {mode === "active" ? (
                      <>
                        <button onClick={() => onEdit(part)} className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors" title="Edit">
                          <FiEdit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => onAdjust(part)} className="p-1.5 rounded-md border border-gray-200 text-blue-600 hover:bg-blue-50 transition-colors" title="Adjust quantity">
                          <FiSliders className="w-4 h-4" />
                        </button>
                        <button onClick={() => onDelete(part)} className="p-1.5 rounded-md border border-gray-200 text-red-500 hover:bg-red-50 transition-colors" title="Deactivate">
                          <FiTrash2 className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <button onClick={() => onRestore(part)} className="p-1.5 rounded-md border border-green-200 text-green-600 hover:bg-green-50 transition-colors" title="Restore">
                        <FiRefreshCw className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

// ─── Mobile cards (shared) ────────────────────────────────────────────────────

interface MobileCardsProps {
  mode: TabMode;
  items: InventoryPart[];
  loading: boolean;
  onEdit: (part: InventoryPart) => void;
  onAdjust: (part: InventoryPart) => void;
  onDelete: (part: InventoryPart) => void;
  onRestore: (part: InventoryPart) => void;
}

function MobileCards({ mode, items, loading, onEdit, onAdjust, onDelete, onRestore }: MobileCardsProps) {
  return (
    <div className="md:hidden flex flex-col gap-3">
      {loading ? (
        [1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse h-24" />
        ))
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-gray-400 gap-2">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 opacity-40" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10" />
          </svg>
          <p className="text-sm">No parts found</p>
        </div>
      ) : (
        items.map((part) => (
          <div key={part.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <p className="font-semibold text-sm text-gray-900 truncate">{part.partName}</p>
                <p className="text-xs text-gray-500 mt-0.5">SKU: <span className="font-mono">{part.sku}</span></p>
                <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">{part.description}</p>
              </div>
              <TypeBadge type={part.type} />
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500 mb-3">
              <StateBadge state={part.state} />
              {part.brand && <span>{part.brand}</span>}
              <span>Qty: <strong className="text-gray-900">{part.quantity}</strong></span>
              <span>{formatPrice(part.price)}</span>
            </div>
            <div className="flex items-center justify-end gap-2">
              {mode === "active" ? (
                <>
                  <button onClick={() => onEdit(part)} className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50" title="Edit">
                    <FiEdit2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => onAdjust(part)} className="p-1.5 rounded-md border border-gray-200 text-blue-600 hover:bg-blue-50" title="Adjust quantity">
                    <FiSliders className="w-4 h-4" />
                  </button>
                  <button onClick={() => onDelete(part)} className="p-1.5 rounded-md border border-gray-200 text-red-500 hover:bg-red-50" title="Deactivate">
                    <FiTrash2 className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <button onClick={() => onRestore(part)} className="p-1.5 rounded-md border border-green-200 text-green-600 hover:bg-green-50" title="Restore">
                  <FiRefreshCw className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ─── Filters bar ─────────────────────────────────────────────────────────────

interface FiltersBarProps {
  draft: { q: string; type: "" | PartType; state: "" | PartState };
  setDraft: React.Dispatch<React.SetStateAction<{ q: string; type: "" | PartType; state: "" | PartState }>>;
  onApply: () => void;
  onClear: () => void;
}

function FiltersBar({ draft, setDraft, onApply, onClear }: FiltersBarProps) {
  return (
    <div className="flex flex-col gap-2 mb-6">
      <p className="text-sm font-semibold text-gray-700">Filters</p>
      <div className="flex flex-col sm:flex-row flex-wrap gap-2">
        <div className="relative flex-1 min-w-[180px]">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Search part name, SKU, part number, description, brand…"
            value={draft.q}
            onChange={(e) => setDraft((p) => ({ ...p, q: e.target.value }))}
            onKeyDown={(e) => e.key === "Enter" && onApply()}
            className="pl-9"
          />
        </div>
        <select
          value={draft.type}
          onChange={(e) => setDraft((p) => ({ ...p, type: e.target.value as "" | PartType }))}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm text-foreground focus:outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
        >
          <option value="">All types</option>
          {Object.entries(PART_TYPE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <select
          value={draft.state}
          onChange={(e) => setDraft((p) => ({ ...p, state: e.target.value as "" | PartState }))}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm text-foreground focus:outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
        >
          <option value="">All states</option>
          {Object.entries(PART_STATE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={onApply}>
          Search
        </Button>
        <Button variant="ghost" size="sm" onClick={onClear}>
          Clear
        </Button>
      </div>
    </div>
  );
}

// ─── Vista principal ──────────────────────────────────────────────────────────

function AdminInventoryView() {
  const [activeTab, setActiveTab] = useState<TabMode>("active");

  // ── Active tab state ─────────────────────────────────────────────────
  const [activePage, setActivePage]     = useState(1);
  const [activeDraft, setActiveDraft]   = useState({ q: "", type: "" as "" | PartType, state: "" as "" | PartState });
  const [activeFilters, setActiveFilters] = useState<InventoryPartsFilters>({ isActive: true });

  // ── Deactivated tab state ────────────────────────────────────────────
  const [deactPage, setDeactPage]       = useState(1);
  const [deactDraft, setDeactDraft]     = useState({ q: "", type: "" as "" | PartType, state: "" as "" | PartState });
  const [deactFilters, setDeactFilters] = useState<InventoryPartsFilters>({ isActive: false });

  // ── Modales ──────────────────────────────────────────────────────────
  const [partModalOpen,   setPartModalOpen]   = useState(false);
  const [editPart,        setEditPart]        = useState<Partial<InventoryPart> | undefined>();
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [adjustPart,      setAdjustPart]      = useState<InventoryPart | null>(null);
  const [deleteConfirm,   setDeleteConfirm]   = useState<InventoryPart | null>(null);
  const [restoreConfirm,  setRestoreConfirm]  = useState<InventoryPart | null>(null);
  const [employees, setEmployees] = useState<Array<{ id: string; email: string; userInfo?: { name?: string; lastName?: string } }>>([]);
  const [assignForm, setAssignForm] = useState({
    partId: "",
    technicianId: "",
    quantity: "1",
    notes: "",
  });
  const [assignLoading, setAssignLoading] = useState(false);
  const [movementItems, setMovementItems] = useState<Array<{
    id: string;
    partNumber: string;
    quantity: number;
    movementType: string;
    createdAt: string;
    toUserEmail?: string | null;
    fromUserEmail?: string | null;
    ticketId?: string | null;
  }>>([]);
  const [movementCollapsed, setMovementCollapsed] = useState(false);
  const [movementPage, setMovementPage] = useState(1);

  const movementTotalPages = Math.max(1, Math.ceil(movementItems.length / MOVEMENTS_PER_PAGE));
  const movementStart = (movementPage - 1) * MOVEMENTS_PER_PAGE;
  const movementPageItems = movementItems.slice(movementStart, movementStart + MOVEMENTS_PER_PAGE);
  const movementPageItemsList = buildPageItems(movementTotalPages, movementPage);

  const {
    items: activeItems,
    pagination: activePagination,
    loading: activeLoading,
    error: activeError,
    refetch: refetchActive,
  } = useInventoryParts(activeFilters, activePage);

  const {
    items: deactItems,
    pagination: deactPagination,
    loading: deactLoading,
    error: deactError,
    refetch: refetchDeact,
  } = useInventoryParts(deactFilters, deactPage);

  // Reset page cuando cambian los filtros
  useEffect(() => { setActivePage(1); }, [activeFilters]);
  useEffect(() => { setDeactPage(1); }, [deactFilters]);

  useEffect(() => {
    (async () => {
      try {
        const usersRes = await fetch("/api/users");
        const users = await usersRes.json();
        const emps = Array.isArray(users)
          ? users.filter((u) => u.role === "employee" && !u.deleted)
          : [];
        setEmployees(emps);
      } catch {
        setEmployees([]);
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const data = await inventoryApi.movements({ limit: 60 });
        setMovementItems(data.items as typeof movementItems);
      } catch {
        setMovementItems([]);
      }
    })();
  }, [activeItems.length]);

  useEffect(() => {
    setMovementPage((prev) => Math.min(prev, movementTotalPages));
  }, [movementTotalPages]);

  // ── Handlers filtros Active ──────────────────────────────────────────
  function applyActiveFilters() {
    setActiveFilters({
      q:        activeDraft.q     || undefined,
      type:     activeDraft.type  || undefined,
      state:    activeDraft.state || undefined,
      isActive: true,
    });
  }
  function clearActiveFilters() {
    setActiveDraft({ q: "", type: "", state: "" });
    setActiveFilters({ isActive: true });
  }

  // ── Handlers filtros Deactivated ─────────────────────────────────────
  function applyDeactFilters() {
    setDeactFilters({
      q:        deactDraft.q     || undefined,
      type:     deactDraft.type  || undefined,
      state:    deactDraft.state || undefined,
      isActive: false,
    });
  }
  function clearDeactFilters() {
    setDeactDraft({ q: "", type: "", state: "" });
    setDeactFilters({ isActive: false });
  }

  // ── Handlers acciones ────────────────────────────────────────────────
  function openCreate() { setEditPart(undefined); setPartModalOpen(true); }
  function openEdit(part: InventoryPart) { setEditPart(part); setPartModalOpen(true); }
  function openAdjust(part: InventoryPart) { setAdjustPart(part); setAdjustModalOpen(true); }

  async function handleAssignPart() {
    if (!assignForm.partId || !assignForm.technicianId) {
      toast.error("Part and technician are required");
      return;
    }
    const qty = Number(assignForm.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      toast.error("Quantity must be an integer > 0");
      return;
    }
    try {
      setAssignLoading(true);
      await inventoryApi.assignToTechnician({
        partId: assignForm.partId,
        technicianId: assignForm.technicianId,
        quantity: qty,
        notes: assignForm.notes || undefined,
      });
      toastSuccess("Part Assigned");
      setAssignForm((prev) => ({ ...prev, quantity: "1", notes: "" }));
      refetchActive();
      const data = await inventoryApi.movements({ limit: 60 });
      setMovementItems(data.items as typeof movementItems);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to assign part");
    } finally {
      setAssignLoading(false);
    }
  }

  return (
    <>
      {/* ── Modales ─────────────────────────────────────────────────── */}
      <Toaster position="top-right" />

      <InventoryPartModal
        open={partModalOpen}
        initialData={editPart}
        onClose={() => { setPartModalOpen(false); setEditPart(undefined); }}
        onSuccess={() => {
          refetchActive();
          toastSuccess(editPart?.id ? "Part Updated" : "Part Created");
        }}
      />

      <AdjustQuantityModal
        open={adjustModalOpen}
        part={adjustPart}
        onClose={() => setAdjustModalOpen(false)}
        onSuccess={() => {
          refetchActive();
          setAdjustModalOpen(false);
          toastSuccess("Quantity Adjusted");
        }}
      />

      <DeleteConfirmModal
        open={deleteConfirm !== null}
        part={deleteConfirm}
        onClose={() => setDeleteConfirm(null)}
        onSuccess={() => {
          refetchActive();
          refetchDeact();
          setDeleteConfirm(null);
          toastSuccess("Part Deactivated");
        }}
      />

      <RestoreConfirmModal
        open={restoreConfirm !== null}
        part={restoreConfirm}
        onClose={() => setRestoreConfirm(null)}
        onSuccess={() => {
          refetchDeact();
          refetchActive();
          setRestoreConfirm(null);
          toastSuccess("Part Restored");
        }}
      />

      {/* ── Header ──────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-2">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Inventory</h1>
        <Button
          onClick={openCreate}
          className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
          size="lg"
        >
          <FiPlus className="w-4 h-4 mr-1" />
          Add Part
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Assign Part to Technician</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <select
            value={assignForm.partId}
            onChange={(e) => setAssignForm((prev) => ({ ...prev, partId: e.target.value }))}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">Select part</option>
            {activeItems.map((part) => (
              <option key={part.id} value={part.id}>
                {part.partName} · {part.partNumber} · {part.sku} (HQ: {part.quantity})
              </option>
            ))}
          </select>
          <select
            value={assignForm.technicianId}
            onChange={(e) => setAssignForm((prev) => ({ ...prev, technicianId: e.target.value }))}
            className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
          >
            <option value="">Select technician</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {[emp.userInfo?.name, emp.userInfo?.lastName].filter(Boolean).join(" ").trim() || emp.email}
              </option>
            ))}
          </select>
          <Input
            type="number"
            min={1}
            value={assignForm.quantity}
            onChange={(e) => setAssignForm((prev) => ({ ...prev, quantity: e.target.value }))}
            placeholder="Quantity"
          />
          <Button
            onClick={handleAssignPart}
            disabled={assignLoading}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {assignLoading ? "Assigning..." : "Assign"}
          </Button>
        </div>
        <Input
          className="mt-2"
          value={assignForm.notes}
          onChange={(e) => setAssignForm((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Notes (optional)"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-gray-700">Recent Inventory Movements</h2>
          <button
            type="button"
            onClick={() => setMovementCollapsed((prev) => !prev)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            {movementCollapsed ? "Show" : "Hide"}
          </button>
        </div>
        {!movementCollapsed && (
          <>
            {movementItems.length === 0 ? (
              <p className="text-sm text-gray-500">No movements yet.</p>
            ) : (
              <div className="space-y-2">
                {movementPageItems.map((m) => (
                  <div key={m.id} className="text-sm text-gray-700 border border-gray-100 rounded-lg px-3 py-2">
                    <span className="font-semibold">{m.partNumber}</span> · {m.movementType} · Qty {m.quantity}
                    {m.toUserEmail ? ` · To: ${m.toUserEmail}` : ""}
                    {m.fromUserEmail ? ` · From: ${m.fromUserEmail}` : ""}
                    {m.ticketId ? ` · Ticket: ${m.ticketId.slice(0, 8)}` : ""}
                    <span className="text-gray-400"> · {new Date(m.createdAt).toLocaleString("en-US")}</span>
                  </div>
                ))}
              </div>
            )}

            {movementItems.length > MOVEMENTS_PER_PAGE && (
              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Page {movementPage} of {movementTotalPages}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMovementPage((prev) => Math.max(1, prev - 1))}
                    disabled={movementPage === 1}
                    className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 disabled:opacity-40"
                  >
                    ‹
                  </button>
                  {movementPageItemsList.map((p, i) =>
                    p === "…" ? (
                      <span key={`m-ellipsis-${i}`} className="px-2 py-1 text-xs text-gray-400">…</span>
                    ) : (
                      <button
                        key={`m-page-${p}`}
                        type="button"
                        onClick={() => setMovementPage(p)}
                        className={`min-w-[28px] rounded-md border px-2 py-1 text-xs font-medium ${
                          p === movementPage
                            ? "border-blue-600 bg-blue-600 text-white"
                            : "border-gray-200 text-gray-600"
                        }`}
                      >
                        {p}
                      </button>
                    )
                  )}
                  <button
                    type="button"
                    onClick={() => setMovementPage((prev) => Math.min(movementTotalPages, prev + 1))}
                    disabled={movementPage === movementTotalPages}
                    className="rounded-md border border-gray-200 px-2 py-1 text-xs text-gray-600 disabled:opacity-40"
                  >
                    ›
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* ── Tabs ────────────────────────────────────────────────────── */}
      <div className="flex border-b border-gray-200 mb-6">
        <button
          onClick={() => setActiveTab("active")}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
            activeTab === "active"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Active Parts
        </button>
        <button
          onClick={() => setActiveTab("deactivated")}
          className={`px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
            activeTab === "deactivated"
              ? "border-blue-600 text-blue-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          Deactivated Parts
        </button>
      </div>

      {/* ── Active Parts tab ─────────────────────────────────────────── */}
      {activeTab === "active" && (
        <>
          <FiltersBar
            draft={activeDraft}
            setDraft={setActiveDraft}
            onApply={applyActiveFilters}
            onClear={clearActiveFilters}
          />
          {activeError && (
            <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
              {activeError}
            </div>
          )}
          <MobileCards
            mode="active"
            items={activeItems}
            loading={activeLoading}
            onEdit={openEdit}
            onAdjust={openAdjust}
            onDelete={setDeleteConfirm}
            onRestore={setRestoreConfirm}
          />
          <PartsTable
            mode="active"
            items={activeItems}
            loading={activeLoading}
            onEdit={openEdit}
            onAdjust={openAdjust}
            onDelete={setDeleteConfirm}
            onRestore={setRestoreConfirm}
          />
          <Pagination
            page={activePagination.page}
            totalPages={activePagination.totalPages}
            total={activePagination.totalItems}
            limit={activePagination.limit}
            onPageChange={setActivePage}
          />
        </>
      )}

      {/* ── Deactivated Parts tab ────────────────────────────────────── */}
      {activeTab === "deactivated" && (
        <>
          <FiltersBar
            draft={deactDraft}
            setDraft={setDeactDraft}
            onApply={applyDeactFilters}
            onClear={clearDeactFilters}
          />
          {deactError && (
            <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
              {deactError}
            </div>
          )}
          <MobileCards
            mode="deactivated"
            items={deactItems}
            loading={deactLoading}
            onEdit={openEdit}
            onAdjust={openAdjust}
            onDelete={setDeleteConfirm}
            onRestore={setRestoreConfirm}
          />
          <PartsTable
            mode="deactivated"
            items={deactItems}
            loading={deactLoading}
            onEdit={openEdit}
            onAdjust={openAdjust}
            onDelete={setDeleteConfirm}
            onRestore={setRestoreConfirm}
          />
          <Pagination
            page={deactPagination.page}
            totalPages={deactPagination.totalPages}
            total={deactPagination.totalItems}
            limit={deactPagination.limit}
            onPageChange={setDeactPage}
          />
        </>
      )}
    </>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function InventoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) { router.push("/login"); return; }
    if (session.user.role !== "admin") router.push("/dashboard");
  }, [session, status, router]);

  if (status === "loading" || !session?.user) return null;

  return <AdminInventoryView />;
}
