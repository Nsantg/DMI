"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";

export interface DashboardMetrics {
  activeOperators: number;
  inProgressTickets: number;
  todayTickets: number;
  completedTickets: number;
}

interface MetricsState {
  data: DashboardMetrics | null;
  loading: boolean;
  error: string | null;
}

async function fetchMetrics(): Promise<DashboardMetrics> {
  // Calcular el rango del día actual en hora local del browser
  // y enviarlo al servidor para evitar desfases de timezone
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0).toISOString();
  const to   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();
  const res = await fetch(`/api/admin/metrics?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`);
  if (!res.ok) throw new Error("Failed to fetch metrics");
  return res.json();
}

export function useDashboardMetrics(): MetricsState {
  const { data: session, status } = useSession();
  const [state, setState] = useState<MetricsState>({
    data: null,
    loading: true,
    error: null,
  });

  useEffect(() => {
    if (status === "loading") return;
    if (!session?.user) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    let cancelled = false;

    fetchMetrics()
      .then((data) => { if (!cancelled) setState({ data, loading: false, error: null }); })
      .catch((err: Error) => { if (!cancelled) setState({ data: null, loading: false, error: err.message }); });

    return () => { cancelled = true; };
  }, [session, status]);

  return state;
}