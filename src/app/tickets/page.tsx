"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { TicketStatus, STATUS_LABELS, STATUS_COLORS } from "@/lib/ticketsApi";
import { useTickets, UseTicketsFilters } from "@/hooks/useTickets";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import TicketModal from "@/components/TicketModal";
import Pagination from "@/components/Pagination";
import { FiSearch, FiEye, FiEdit2, FiUserPlus, FiPlus } from "react-icons/fi";
import type { ServiceTicket } from "@/lib/ticketsApi";

const LIMIT = 10;
const SKELETON_ROWS = [0, 1, 2, 3, 4] as const;

function StatusBadge({ status }: { status: TicketStatus }) {
  return (
      <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_COLORS[status]}`}
      >
      {STATUS_LABELS[status]}
    </span>
  );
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

// ─── Vista Employee ───────────────────────────────────────────────────────────
function EmployeeTicketsView() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<UseTicketsFilters>({});
  const [draftFilters, setDraftFilters] = useState({
    name: "",
    status: "",
    from: "",
    to: "",
  });

  const { tickets, total, totalPages, loading, error } = useTickets(filters, page);

  useEffect(() => { setPage(1); }, [filters]);

  function applyFilters() {
    setFilters({
      customerName: draftFilters.name   || undefined,
      status:       draftFilters.status || undefined,
      from:         draftFilters.from   || undefined,
      to:           draftFilters.to     || undefined,
    });
  }

  function clearFilters() {
    setDraftFilters({ name: "", status: "", from: "", to: "" });
    setFilters({});
  }

  return (
      <>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">My Tickets</h1>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6">
          <p className="text-sm font-semibold text-gray-700 mb-3">Filters</p>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[160px]">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                  placeholder="Search by customer..."
                  value={draftFilters.name}
                  onChange={(e) => setDraftFilters((p) => ({ ...p, name: e.target.value }))}
                  className="pl-9"
              />
            </div>
            <select
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={draftFilters.status}
                onChange={(e) => setDraftFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <Input
                type="date"
                className="w-auto"
                value={draftFilters.from}
                onChange={(e) => setDraftFilters((p) => ({ ...p, from: e.target.value }))}
                title="From"
            />
            <Input
                type="date"
                className="w-auto"
                value={draftFilters.to}
                onChange={(e) => setDraftFilters((p) => ({ ...p, to: e.target.value }))}
                title="To"
            />
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={applyFilters}>
              Search
            </Button>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear
            </Button>
          </div>
        </div>

        {error && (
            <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
              {error}
            </div>
        )}

        {/* Mobile cards */}
        <div className="md:hidden flex flex-col gap-3">
          {loading ? (
              SKELETON_ROWS.map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse h-20" />
              ))
          ) : tickets.length === 0 ? (
              <p className="text-center text-gray-500 py-10 text-sm">No assigned tickets found</p>
          ) : (
              tickets.map((t) => (
                  <div key={t.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-gray-900 truncate">{t.customerName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{formatDate(t.scheduledAt)}</p>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                    <div className="flex items-center justify-end gap-2 mt-3">
                      <button
                          onClick={() => router.push(`/tickets/${t.id}`)}
                          className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                          title="View"
                      >
                        <FiEye className="w-4 h-4" />
                      </button>
                      <button
                          onClick={() => router.push(`/tickets/${t.id}/edit`)}
                          className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                          title="Edit"
                      >
                        <FiEdit2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
              ))
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Customer</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Scheduled</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
            </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
            {loading ? (
                SKELETON_ROWS.map((i) => (
                    <tr key={i}>
                      <td colSpan={4} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 animate-pulse rounded" />
                      </td>
                    </tr>
                ))
            ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-10 text-center text-gray-500">
                    No assigned tickets found
                  </td>
                </tr>
            ) : (
                tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{t.customerName}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(t.scheduledAt)}</td>
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                              onClick={() => router.push(`/tickets/${t.id}`)}
                              className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                              title="View"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          <button
                              onClick={() => router.push(`/tickets/${t.id}/edit`)}
                              className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                              title="Edit"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                ))
            )}
            </tbody>
          </table>
        </div>

        <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
        />
      </>
  );
}

// ─── Vista Admin ──────────────────────────────────────────────────────────────
function AdminTicketsView() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<UseTicketsFilters>({});
  const [draftFilters, setDraftFilters] = useState({
    name: "",
    status: "",
    from: "",
    to: "",
  });

  const [createEditOpen, setCreateEditOpen] = useState(false);
  const [editData, setEditData] = useState<ServiceTicket | undefined>(undefined);
  const { tickets, total, totalPages, loading, error, refetch } = useTickets(filters, page);

  useEffect(() => { setPage(1); }, [filters]);

  function applyFilters() {
    setFilters({
      customerName: draftFilters.name   || undefined,
      status:       draftFilters.status || undefined,
      from:         draftFilters.from   || undefined,
      to:           draftFilters.to     || undefined,
    });
  }

  function clearFilters() {
    setDraftFilters({ name: "", status: "", from: "", to: "" });
    setFilters({});
  }

  function openEdit(t: ServiceTicket) {
    router.push(`/tickets/${t.id}/edit`);
  }

  function openAssign(t: ServiceTicket) {
    router.push(`/tickets/${t.id}/assign`);
  }

  return (
      <>
        <TicketModal
            open={createEditOpen}
            onClose={() => { setCreateEditOpen(false); setEditData(undefined); }}
            onSave={() => { refetch(); setEditData(undefined); }}
            initialData={editData}
        />

        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 gap-2">
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Tickets</h1>
          <Button
              onClick={() => { setEditData(undefined); setCreateEditOpen(true); }}
              className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700 text-white"
              size="lg"
          >
            <FiPlus className="w-4 h-4 mr-1" /> New Ticket
          </Button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-6">
          <p className="text-sm font-semibold text-gray-700 mb-3">Filters</p>
          <div className="flex flex-wrap gap-2 items-center">
            <div className="relative flex-1 min-w-[160px]">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                  placeholder="Search by customer..."
                  value={draftFilters.name}
                  onChange={(e) => setDraftFilters((p) => ({ ...p, name: e.target.value }))}
                  className="pl-9"
              />
            </div>
            <select
                className="h-9 rounded-md border border-input bg-transparent px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                value={draftFilters.status}
                onChange={(e) => setDraftFilters((p) => ({ ...p, status: e.target.value }))}
            >
              <option value="">All statuses</option>
              {Object.entries(STATUS_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <Input
                type="date"
                className="w-auto"
                value={draftFilters.from}
                onChange={(e) => setDraftFilters((p) => ({ ...p, from: e.target.value }))}
                title="From"
            />
            <Input
                type="date"
                className="w-auto"
                value={draftFilters.to}
                onChange={(e) => setDraftFilters((p) => ({ ...p, to: e.target.value }))}
                title="To"
            />
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={applyFilters}>
              Search
            </Button>
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear
            </Button>
          </div>
        </div>

        {error && (
            <div className="mb-4 rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2">
              {error}
            </div>
        )}

        {/* Mobile cards */}
        <div className="md:hidden flex flex-col gap-3">
          {loading ? (
              SKELETON_ROWS.map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse h-20" />
              ))
          ) : tickets.length === 0 ? (
              <p className="text-center text-gray-500 py-10 text-sm">No tickets found</p>
          ) : (
              tickets.map((t) => (
                  <div key={t.id} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm text-gray-900 truncate">{t.customerName}</p>
                        <p className="text-xs text-gray-500 mt-0.5">{formatDate(t.scheduledAt)}</p>
                        <p className="text-xs text-gray-500 mt-0.5 truncate">
                          {t.address?.trim() ? t.address : "No address"}
                        </p>
                      </div>
                      <StatusBadge status={t.status} />
                    </div>
                    <div className="flex items-center justify-between mt-3">
                      <span className="text-xs text-gray-500 truncate max-w-[58%]">
                        {(t.technicianNames?.length ?? 0) > 0
                          ? t.technicianNames!.join(", ")
                          : "No technicians assigned"}
                      </span>
                      <div className="flex gap-2">
                        <button
                            onClick={() => router.push(`/tickets/${t.id}`)}
                            className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                            title="View"
                        >
                          <FiEye className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => openEdit(t as ServiceTicket)}
                            className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                            title="Edit"
                        >
                          <FiEdit2 className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => openAssign(t as ServiceTicket)}
                            className="p-1.5 rounded-md border border-gray-200 text-blue-600 hover:bg-blue-50"
                            title="Assign"
                        >
                          <FiUserPlus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
              ))
          )}
        </div>

        {/* Desktop table */}
        <div className="hidden md:block bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Customer</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Address</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Scheduled</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Status</th>
              <th className="px-4 py-3 text-left font-semibold text-gray-700">Technicians</th>
              <th className="px-4 py-3 text-right font-semibold text-gray-700">Actions</th>
            </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
            {loading ? (
                SKELETON_ROWS.map((i) => (
                    <tr key={i}>
                      <td colSpan={6} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 animate-pulse rounded" />
                      </td>
                    </tr>
                ))
            ) : tickets.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                    No tickets found
                  </td>
                </tr>
            ) : (
                tickets.map((t) => (
                    <tr key={t.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{t.customerName}</td>
                      <td className="px-4 py-3 text-gray-600 max-w-[220px] truncate">{t.address?.trim() || "—"}</td>
                      <td className="px-4 py-3 text-gray-600">{formatDate(t.scheduledAt)}</td>
                      <td className="px-4 py-3"><StatusBadge status={t.status} /></td>
                      <td className="px-4 py-3 text-gray-600 max-w-[240px] truncate">
                        {(t.technicianNames?.length ?? 0) > 0
                          ? t.technicianNames!.join(", ")
                          : "No technicians assigned"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-2">
                          <button
                              onClick={() => router.push(`/tickets/${t.id}`)}
                              className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                              title="View"
                          >
                            <FiEye className="w-4 h-4" />
                          </button>
                          <button
                              onClick={() => openEdit(t as ServiceTicket)}
                              className="p-1.5 rounded-md border border-gray-200 text-gray-600 hover:bg-gray-50"
                              title="Edit"
                          >
                            <FiEdit2 className="w-4 h-4" />
                          </button>
                          <button
                              onClick={() => openAssign(t as ServiceTicket)}
                              className="p-1.5 rounded-md border border-gray-200 text-blue-600 hover:bg-blue-50"
                              title="Assign"
                          >
                            <FiUserPlus className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                ))
            )}
            </tbody>
          </table>
        </div>

        <Pagination
            page={page}
            totalPages={totalPages}
            total={total}
            limit={LIMIT}
            onPageChange={setPage}
        />
      </>
  );
}

// ─── Page principal ───────────────────────────────────────────────────────────
export default function TicketsPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) router.push("/login");
    if (session?.user?.role === "employee") router.replace("/my-tickets");
  }, [session, status, router]);

  if (status === "loading" || !session?.user) return null;

  const isAdmin = session.user.role === "admin";
  if (!isAdmin) return null;

  return <AdminTicketsView />;
}
