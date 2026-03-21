"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { employeeTicketsApi, EmployeeTicketBasic, STATUS_LABELS } from "@/lib/ticketsApi";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function EmployeeAssignedTickets() {
  const [items, setItems] = useState<EmployeeTicketBasic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const data = await employeeTicketsApi.list();
        setItems(data.items.slice(0, 5));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Failed to load tickets");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">My Assigned Tickets</h2>
        <Link href="/my-tickets" className="text-sm text-blue-600 hover:text-blue-700">
          View all
        </Link>
      </div>
      {loading ? (
        <p className="text-sm text-gray-500">Loading tickets...</p>
      ) : error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : items.length === 0 ? (
        <p className="text-sm text-gray-500">No tickets assigned yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((ticket) => (
            <Link
              key={ticket.id}
              href={`/my-tickets/${ticket.id}`}
              className="block rounded-lg border border-gray-100 px-3 py-2 hover:bg-gray-50"
            >
              <p className="text-sm font-medium text-gray-900">{ticket.customerName}</p>
              <p className="text-xs text-gray-500">
                {formatDate(ticket.scheduledAt)} • {STATUS_LABELS[ticket.status]}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
