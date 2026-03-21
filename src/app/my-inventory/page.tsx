"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { inventoryApi, MOVEMENT_TYPE_LABELS } from "@/lib/inventoryApi";
import { employeeTicketsApi } from "@/lib/ticketsApi";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast, Toaster } from "react-hot-toast";

interface StockRow {
  partId: string;
  quantity: number;
  partNumber: string;
  description: string;
}

interface TicketRow {
  id: string;
  customerName: string;
}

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

export default function MyInventoryPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [stock, setStock] = useState<StockRow[]>([]);
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [movements, setMovements] = useState<Array<{
    id: string;
    partNumber: string;
    quantity: number;
    movementType: keyof typeof MOVEMENT_TYPE_LABELS;
    createdAt: string;
    ticketId?: string | null;
  }>>([]);
  const [movementsCollapsed, setMovementsCollapsed] = useState(false);
  const [movementsPage, setMovementsPage] = useState(1);
  const [consumeForm, setConsumeForm] = useState({
    partId: "",
    ticketId: "",
    quantity: "1",
    notes: "",
  });
  const [returnForm, setReturnForm] = useState({
    partId: "",
    quantity: "1",
    notes: "",
  });
  const [loadingConsume, setLoadingConsume] = useState(false);
  const [loadingReturn, setLoadingReturn] = useState(false);

  const movementTotalPages = Math.max(1, Math.ceil(movements.length / MOVEMENTS_PER_PAGE));
  const movementStart = (movementsPage - 1) * MOVEMENTS_PER_PAGE;
  const movementPageItems = movements.slice(movementStart, movementStart + MOVEMENTS_PER_PAGE);
  const movementPageItemsList = buildPageItems(movementTotalPages, movementsPage);

  async function loadData() {
    const [stockRes, ticketRes, movementRes] = await Promise.all([
      inventoryApi.myStock(),
      employeeTicketsApi.list(),
      inventoryApi.myMovements({ limit: 60 }),
    ]);
    setStock(stockRes.items as StockRow[]);
    setTickets(ticketRes.items.map((t) => ({ id: t.id, customerName: t.customerName })));
    setMovements(movementRes.items as typeof movements);
  }

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      router.push("/login");
      return;
    }
    if (session.user.role !== "employee") {
      router.push("/dashboard");
      return;
    }
    loadData().catch((e) => toast.error(e instanceof Error ? e.message : "Failed to load inventory"));
  }, [session, status, router]);

  useEffect(() => {
    setMovementsPage((prev) => Math.min(prev, movementTotalPages));
  }, [movementTotalPages]);

  async function handleConsume() {
    const quantity = Number(consumeForm.quantity);
    if (!consumeForm.partId || !consumeForm.ticketId) {
      toast.error("Part and ticket are required");
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      toast.error("Quantity must be an integer > 0");
      return;
    }
    try {
      setLoadingConsume(true);
      await inventoryApi.consumeOnTicket({
        partId: consumeForm.partId,
        ticketId: consumeForm.ticketId,
        quantity,
        notes: consumeForm.notes || undefined,
      });
      toast.success("Part consumed");
      setConsumeForm((prev) => ({ ...prev, quantity: "1", notes: "" }));
      await loadData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to consume part");
    } finally {
      setLoadingConsume(false);
    }
  }

  async function handleReturn() {
    const quantity = Number(returnForm.quantity);
    if (!returnForm.partId) {
      toast.error("Part is required");
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      toast.error("Quantity must be an integer > 0");
      return;
    }
    try {
      setLoadingReturn(true);
      await inventoryApi.returnToHq({
        partId: returnForm.partId,
        quantity,
        notes: returnForm.notes || undefined,
      });
      toast.success("Part returned to HQ");
      setReturnForm((prev) => ({ ...prev, quantity: "1", notes: "" }));
      await loadData();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to return part");
    } finally {
      setLoadingReturn(false);
    }
  }

  return (
    <div className="space-y-6">
      <Toaster position="top-right" />
      <div className="mb-1">
        <h1 className="text-2xl lg:text-3xl font-bold text-gray-900">My Inventory</h1>
        <p className="text-gray-500 mt-1">Use parts on jobs or return them to HQ.</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Consume Part on Ticket</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
          <select
            value={consumeForm.partId}
            onChange={(e) => setConsumeForm((prev) => ({ ...prev, partId: e.target.value }))}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          >
            <option value="">Select part</option>
            {stock.map((s) => (
              <option key={s.partId} value={s.partId}>
                {s.partNumber} (You: {s.quantity})
              </option>
            ))}
          </select>
          <select
            value={consumeForm.ticketId}
            onChange={(e) => setConsumeForm((prev) => ({ ...prev, ticketId: e.target.value }))}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          >
            <option value="">Select assigned ticket</option>
            {tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.customerName} ({t.id.slice(0, 8)})
              </option>
            ))}
          </select>
          <Input
            type="number"
            min={1}
            value={consumeForm.quantity}
            onChange={(e) => setConsumeForm((prev) => ({ ...prev, quantity: e.target.value }))}
            placeholder="Quantity"
          />
          <Button onClick={handleConsume} disabled={loadingConsume} className="bg-blue-600 hover:bg-blue-700 text-white w-full md:w-auto">
            {loadingConsume ? "Saving..." : "Consume"}
          </Button>
        </div>
        <Input
          className="mt-2"
          value={consumeForm.notes}
          onChange={(e) => setConsumeForm((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Notes (optional)"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">Return Part to HQ</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <select
            value={returnForm.partId}
            onChange={(e) => setReturnForm((prev) => ({ ...prev, partId: e.target.value }))}
            className="h-9 rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px]"
          >
            <option value="">Select part</option>
            {stock.map((s) => (
              <option key={s.partId} value={s.partId}>
                {s.partNumber} (You: {s.quantity})
              </option>
            ))}
          </select>
          <Input
            type="number"
            min={1}
            value={returnForm.quantity}
            onChange={(e) => setReturnForm((prev) => ({ ...prev, quantity: e.target.value }))}
            placeholder="Quantity"
          />
          <Button onClick={handleReturn} disabled={loadingReturn} className="bg-blue-600 hover:bg-blue-700 text-white w-full md:w-auto">
            {loadingReturn ? "Saving..." : "Return to HQ"}
          </Button>
        </div>
        <Input
          className="mt-2"
          value={returnForm.notes}
          onChange={(e) => setReturnForm((prev) => ({ ...prev, notes: e.target.value }))}
          placeholder="Notes (optional)"
        />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-gray-200">
          <h2 className="text-sm font-semibold text-gray-700">My Current Stock</h2>
        </div>
        <div className="md:hidden p-4 space-y-2">
          {stock.length === 0 ? (
            <p className="text-sm text-gray-500 text-center py-6">No parts assigned yet.</p>
          ) : (
            stock.map((s) => (
              <div key={s.partId} className="rounded-lg border border-gray-100 p-3">
                <p className="text-sm font-semibold text-gray-900">{s.partNumber}</p>
                <p className="text-xs text-gray-500">{s.description}</p>
                <p className="text-sm mt-1 text-gray-700">
                  Qty: <span className="font-semibold text-gray-900">{s.quantity}</span>
                </p>
              </div>
            ))
          )}
        </div>
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Part</th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700">Description</th>
                <th className="px-4 py-3 text-right font-semibold text-gray-700">Qty</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {stock.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-4 py-10 text-center text-gray-500">
                    No parts assigned yet.
                  </td>
                </tr>
              ) : (
                stock.map((s) => (
                  <tr key={s.partId}>
                    <td className="px-4 py-3 font-medium text-gray-900">{s.partNumber}</td>
                    <td className="px-4 py-3 text-gray-600">{s.description}</td>
                    <td className="px-4 py-3 text-right font-semibold text-gray-900">{s.quantity}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-gray-700">Recent Inventory Movements</h2>
          <button
            type="button"
            onClick={() => setMovementsCollapsed((prev) => !prev)}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            {movementsCollapsed ? "Show" : "Hide"}
          </button>
        </div>
        {!movementsCollapsed && (
          <>
            {movements.length === 0 ? (
              <p className="text-sm text-gray-500">No movements yet.</p>
            ) : (
              <div className="space-y-2">
                {movementPageItems.map((m) => (
                  <div key={m.id} className="text-sm text-gray-700 border border-gray-100 rounded-lg px-3 py-2 break-words">
                    <span className="font-semibold">{m.partNumber}</span> · {MOVEMENT_TYPE_LABELS[m.movementType]} · Qty {m.quantity}
                    {m.ticketId ? ` · Ticket ${m.ticketId.slice(0, 8)}` : ""}
                    <span className="text-gray-400"> · {new Date(m.createdAt).toLocaleString("en-US")}</span>
                  </div>
                ))}
              </div>
            )}

            {movements.length > MOVEMENTS_PER_PAGE && (
              <div className="mt-3 flex items-center justify-between">
                <p className="text-xs text-gray-400">
                  Page {movementsPage} of {movementTotalPages}
                </p>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setMovementsPage((prev) => Math.max(1, prev - 1))}
                    disabled={movementsPage === 1}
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
                        onClick={() => setMovementsPage(p)}
                        className={`min-w-[28px] rounded-md border px-2 py-1 text-xs font-medium ${
                          p === movementsPage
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
                    onClick={() => setMovementsPage((prev) => Math.min(movementTotalPages, prev + 1))}
                    disabled={movementsPage === movementTotalPages}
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
    </div>
  );
}
