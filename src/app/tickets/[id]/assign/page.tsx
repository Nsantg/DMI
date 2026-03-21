"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { ticketsApi, employeesApi, ServiceTicket, TechnicianInfo } from "@/lib/ticketsApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiArrowLeft, FiSearch, FiCheck } from "react-icons/fi";

function getFullName(t: TechnicianInfo) {
  if (t.userInfo) return `${t.userInfo.name} ${t.userInfo.lastName}`.trim();
  return t.email;
}

function getInitials(name: string) {
  return name.split(" ").slice(0, 2).map((n) => n[0]?.toUpperCase() ?? "").join("");
}

export default function AssignTicketPage({ params }: { params: Promise<{ id: string }> }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) router.push("/login");
  }, [session, status, router]);

  const [ticket, setTicket] = useState<ServiceTicket | null>(null);
  const [allTechs, setAllTechs] = useState<TechnicianInfo[]>([]);
  const [loadError, setLoadError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  useEffect(() => {
    (async () => {
      const { id } = await params;
      try {
        const [ticketData, techsData] = await Promise.all([ticketsApi.get(id), employeesApi.list()]);
        setTicket(ticketData);
        setAllTechs(techsData);
        setSelected(new Set(ticketData.assignments.map((a) => a.technicianId)));
      } catch (e: unknown) {
        setLoadError(e instanceof Error ? e.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    })();
  }, [params]);

  const toggle = (id: string) => {
    setSelected((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });
  };

  const handleSave = async () => {
    if (!ticket) return;
    setSaving(true);
    setError("");
    const currentIds = new Set(ticket.assignments.map((a) => a.technicianId));
    const technicianIdsToAdd = [...selected].filter((id) => !currentIds.has(id));
    const technicianIdsToRemove = [...currentIds].filter((id) => !selected.has(id));
    try {
      await ticketsApi.assign(ticket.id, { technicianIdsToAdd, technicianIdsToRemove });
      router.push(`/tickets/${ticket.id}`);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to save assignments");
      setSaving(false);
    }
  };

  const filteredTechs = allTechs.filter((t) => {
    const q = search.toLowerCase();
    return getFullName(t).toLowerCase().includes(q) || t.email.toLowerCase().includes(q);
  });

  if (loading) return <p className="text-center text-gray-500 py-10">Loading…</p>;
  if (loadError || !ticket) return <p className="text-center text-red-500 py-10">{loadError || "Ticket not found"}</p>;

  return (
    <>
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => router.push(`/tickets/${ticket.id}`)} className="p-2 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50">
          <FiArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">Manage Assignment</h1>
          <p className="text-sm text-gray-500">{ticket.customerName}</p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto bg-white rounded-xl border border-gray-200 shadow-sm p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-700">Select Technicians</h2>
          <span className="text-xs text-gray-400">{selected.size} selected</span>
        </div>

        <div className="relative mb-3">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input className="pl-9" placeholder="Search technician…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="flex flex-col gap-1 mb-4 max-h-72 overflow-y-auto">
          {filteredTechs.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No employees found</p>
          ) : filteredTechs.map((t) => {
            const isSelected = selected.has(t.id);
            const name = getFullName(t);
            return (
              <button
                key={t.id}
                onClick={() => toggle(t.id)}
                disabled={saving}
                className={`flex items-center gap-3 w-full rounded-lg px-3 py-2.5 text-left transition-colors ${isSelected ? "bg-blue-50 border border-blue-200" : "hover:bg-gray-50 border border-transparent"}`}
              >
                <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center text-sm font-semibold text-gray-600 shrink-0">
                  {getInitials(name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{name}</p>
                  <p className="text-xs text-gray-400 truncate">{t.email}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${isSelected ? "bg-blue-600 border-blue-600" : "border-gray-300"}`}>
                  {isSelected && <FiCheck className="w-3 h-3 text-white" strokeWidth={3} />}
                </div>
              </button>
            );
          })}
        </div>

        {error && <div className="rounded-md bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-2 mb-4">{error}</div>}

        <div className="flex gap-2 pt-2 border-t border-gray-100">
          <Button variant="outline" className="flex-1" onClick={() => router.push(`/tickets/${ticket.id}`)} disabled={saving}>Cancel</Button>
          <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSave} disabled={saving}>
            {saving ? "Saving…" : "Save Assignment"}
          </Button>
        </div>
      </div>
    </>
  );
}