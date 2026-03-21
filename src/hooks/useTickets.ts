"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { TicketStatus } from "@/lib/ticketsApi";

export interface PaginatedTicketsResponse {
  data: TicketRow[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TicketRow {
  id: string;
  customerName: string;
  scheduledAt: string;
  status: TicketStatus;
  technicianCount?: number;
  technicianNames?: string[];
  createdAt: string;
  updatedAt: string;
  createdByAdminId: string;
  assignments: import("@/lib/ticketTypes").TicketAssignment[];
  // Additional details
  accountNumber?: string | null;
  system?: string | null;
  serviceReportType?: string | null;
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
  fireAlarmInspection?: import("@/lib/ticketTypes").ServiceTicket["fireAlarmInspection"];
}

export interface UseTicketsFilters {
  status?: string;
  customerName?: string;
  from?: string;
  to?: string;
  limit?: string;
}

interface UseTicketsState {
  tickets: TicketRow[];
  total: number;
  page: number;
  totalPages: number;
  loading: boolean;
  error: string | null;
}

const LIMIT = 10;

function buildUrl(filters: UseTicketsFilters, page: number): string {
  const params = new URLSearchParams();
  params.set("page", String(page));
  params.set("limit", filters.limit ?? String(LIMIT));
  if (filters.status)       params.set("status",       filters.status);
  if (filters.customerName) params.set("customerName", filters.customerName);
  if (filters.from)         params.set("from",         filters.from);
  if (filters.to)           params.set("to",           filters.to);
  return `/api/tickets?${params.toString()}`;
}

export function useTickets(filters: UseTicketsFilters, page: number) {
  const [state, setState] = useState<UseTicketsState>({
    tickets: [],
    total: 0,
    page: 1,
    totalPages: 1,
    loading: true,
    error: null,
  });

  // Ref para cancelar requests obsoletos
  const abortRef = useRef<AbortController | null>(null);

  const fetch_ = useCallback(async () => {
    // Cancelar request anterior si existe
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch(buildUrl(filters, page), { signal: controller.signal });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error ?? `Error ${res.status}`);
      }

      const json: PaginatedTicketsResponse = await res.json();
      setState({
        tickets:    json.data,
        total:      json.total,
        page:       json.page,
        totalPages: json.totalPages,
        loading:    false,
        error:      null,
      });
    } catch (e: unknown) {
      // Ignorar error de abort (request cancelado intencionalmente)
      if (e instanceof Error && e.name === "AbortError") return;
      setState((prev) => ({
        ...prev,
        loading: false,
        error: e instanceof Error ? e.message : "Unknown error",
      }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters.status, filters.customerName, filters.from, filters.to, filters.limit, page]);

  useEffect(() => {
    fetch_();
    return () => { abortRef.current?.abort(); };
  }, [fetch_]);

  return { ...state, refetch: fetch_ };
}
