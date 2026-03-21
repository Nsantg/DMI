"use client";

import {useEffect, useState} from "react";
import {useRouter} from "next/navigation";
import {useSession} from "next-auth/react";
import {STATUS_LABELS, TicketStatus} from "@/lib/ticketsApi";

interface TechnicianInfo {
  email: string;
  userInfo?: { name: string; lastName: string; cellphone?: string };
}

interface TicketAssignment {
  id: string;
  technicianId: string;
  isPrimary: boolean;
  technician?: TechnicianInfo;
}

interface TodayTicket {
  id: string;
  customerName: string;
  scheduledAt: string;
  status: TicketStatus;
  technicianCount?: number;
  assignedAt?: string | null;
  assignments?: TicketAssignment[];
}

const STATUS_STYLES: Record<TicketStatus, string> = {
  OPEN: "bg-gray-100 text-gray-700",
  ASSIGNED: "bg-blue-100 text-blue-700",
  IN_PROGRESS: "bg-amber-100 text-amber-700",
  COMPLETED: "bg-green-100 text-green-700",
  CANCELED: "bg-red-100 text-red-500",
};

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
}

const EMPLOYEE_ACTIVE_STATUSES: TicketStatus[] = [
  TicketStatus.ASSIGNED,
  TicketStatus.IN_PROGRESS,
  TicketStatus.OPEN
];

const EMPLOYEE_STATUS_ORDER: Record<TicketStatus, number> = {
  [TicketStatus.ASSIGNED]:    0,
  [TicketStatus.IN_PROGRESS]: 1,
  [TicketStatus.OPEN]:        2,
  [TicketStatus.COMPLETED]:   3,
  [TicketStatus.CANCELED]:    4,
};

const ADMIN_DASHBOARD_PAGE_SIZE = 10;

export default function TrabajosDelDia() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [tickets, setTickets] = useState<TodayTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [adminPage, setAdminPage] = useState(1);

  const isEmployee = session?.user?.role === "employee";

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) { setLoading(false); return; }

    let cancelled = false;
    setLoading(true);

    let params: URLSearchParams;

    if (isEmployee) {
      params = new URLSearchParams({ limit: "100" });
    } else {
      const now = new Date();
      const fromDate = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
      const toDate   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
      params = new URLSearchParams({ from: fromDate.toISOString(), to: toDate.toISOString(), limit: "100" });
    }

    fetch(`/api/tickets?${params.toString()}`, { credentials: "include" })
        .then(async (res) => {
          if (!res.ok) {
            const body = await res.json().catch(() => ({}));
            throw new Error(body.error ?? `HTTP ${res.status}`);
          }
          return res.json();
        })
        .then((json) => {
          if (cancelled) return;
          const list: TodayTicket[] = Array.isArray(json) ? json : (json.data ?? []);
          const filtered = isEmployee
              ? list
                  .filter((t) => EMPLOYEE_ACTIVE_STATUSES.includes(t.status))
                  .sort((a, b) =>
                      (EMPLOYEE_STATUS_ORDER[a.status] ?? 99) - (EMPLOYEE_STATUS_ORDER[b.status] ?? 99)
                  )
              : list;
          setTickets(filtered);
        })
        .catch((e: Error) => { if (!cancelled) setError(e.message); })
        .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [session, status, refreshKey, isEmployee]);

  useEffect(() => {
    const interval = setInterval(() => setRefreshKey((k) => k + 1), 30_000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => { setAdminPage(1); }, [search]);

  const filteredTickets = tickets.filter((t) =>
      t.customerName.toLowerCase().includes(search.toLowerCase())
  );

  const adminTotalPages = Math.max(1, Math.ceil(filteredTickets.length / ADMIN_DASHBOARD_PAGE_SIZE));
  const visibleTickets = isEmployee
      ? filteredTickets
      : filteredTickets.slice(
          (adminPage - 1) * ADMIN_DASHBOARD_PAGE_SIZE,
          adminPage * ADMIN_DASHBOARD_PAGE_SIZE
      );

  const sectionTitle = isEmployee ? "My Active Tickets" : "Today's Tickets";
  const emptyMessage = isEmployee ? "No active assigned tickets" : "No tickets scheduled for today";

  return (
      <div className="mt-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-gray-900">{sectionTitle}</h2>
            <button
                onClick={() => setRefreshKey((k) => k + 1)}
                title="Refresh"
                className="p-1.5 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
          </div>
          <button
              onClick={() => router.push("/tickets")}
              className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium hover:bg-blue-700 transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            View All
          </button>
        </div>

        {error && (
            <div className="rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 mb-4">{error}</div>
        )}

        {/* Search — solo admin */}
        {!isEmployee && (
            <input
                type="text"
                placeholder="Search by customer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full mb-4 px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
        )}

        {loading ? (
            <div className="flex flex-col gap-2">
              {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse h-16" />
              ))}
            </div>
        ) : visibleTickets.length === 0 ? (
            <p className="text-sm text-gray-400 py-8 text-center">{emptyMessage}</p>
        ) : (
            <div className="flex flex-col gap-2">
              {visibleTickets.map((t) => (
                  <div
                      key={t.id}
                      onClick={() => router.push("/tickets")}
                      className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm text-gray-900 truncate">{t.customerName}</p>
                            <p className="text-xs text-gray-500 mt-0.5">{formatDate(t.scheduledAt)}</p>
                      </div>
                      <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold shrink-0 ${STATUS_STYLES[t.status]}`}>
                  {STATUS_LABELS[t.status]}
                </span>
                    </div>
                  </div>
              ))}
            </div>
        )}

        {/* Paginación admin */}
        {!isEmployee && adminTotalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-4">
              <button
                  onClick={() => setAdminPage((p) => Math.max(1, p - 1))}
                  disabled={adminPage === 1}
                  className="px-3 py-1 rounded border border-gray-200 text-sm disabled:opacity-40"
              >
                ←
              </button>
              <span className="text-sm text-gray-600">{adminPage} / {adminTotalPages}</span>
              <button
                  onClick={() => setAdminPage((p) => Math.min(adminTotalPages, p + 1))}
                  disabled={adminPage === adminTotalPages}
                  className="px-3 py-1 rounded border border-gray-200 text-sm disabled:opacity-40"
              >
                →
              </button>
            </div>
        )}
      </div>
  );
}