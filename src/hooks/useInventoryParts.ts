"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type InventoryPart,
  type InventoryFilters,
  type PaginatedPartsResponse,
} from "@/lib/inventoryTypes";

// ─── Tipos exportados ─────────────────────────────────────────────────────────

/** Alias público: los filtros que admite el hook (sin page/limit, que son internos) */
export type InventoryPartsFilters = Omit<InventoryFilters, "page" | "limit">;

// ─── Estado interno ───────────────────────────────────────────────────────────

interface UseInventoryPartsState {
  items:      InventoryPart[];
  pagination: PaginatedPartsResponse["pagination"];
  loading:    boolean;
  error:      string | null;
}

const LIMIT = 10;

const EMPTY_PAGINATION: PaginatedPartsResponse["pagination"] = {
  page:       1,
  limit:      LIMIT,
  totalItems: 0,
  totalPages: 1,
};

// ─── URL builder ─────────────────────────────────────────────────────────────

function buildUrl(filters: InventoryPartsFilters, page: number): string {
  const params = new URLSearchParams();
  params.set("page",  String(page));
  params.set("limit", String(LIMIT));
  if (filters.q)                      params.set("q",        filters.q);
  if (filters.type)                   params.set("type",     filters.type);
  if (filters.state)                  params.set("state",    filters.state);
  if (filters.isActive !== undefined) params.set("isActive", String(filters.isActive));
  return `/api/admin/inventory/parts?${params.toString()}`;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useInventoryParts(filters: InventoryPartsFilters, page: number) {
  const [state, setState] = useState<UseInventoryPartsState>({
    items:      [],
    pagination: EMPTY_PAGINATION,
    loading:    true,
    error:      null,
  });

  // Debounce de "q": espera 350 ms tras dejar de escribir antes de hacer fetch
  const [debouncedQ, setDebouncedQ] = useState(filters.q ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedQ(filters.q ?? "");
    }, 350);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [filters.q]);

  // AbortController: cancela requests obsoletos al cambiar filtros
  const abortRef = useRef<AbortController | null>(null);

  const fetchParts = useCallback(async () => {
    if (abortRef.current) abortRef.current.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setState((prev) => ({ ...prev, loading: true, error: null }));

    try {
      const effectiveFilters: InventoryPartsFilters = {
        ...filters,
        q: debouncedQ || undefined,
      };
      const res = await fetch(buildUrl(effectiveFilters, page), {
        signal: controller.signal,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({})) as { error?: string };
        throw new Error(body.error ?? `Error ${res.status}`);
      }

      const json = await res.json() as PaginatedPartsResponse;

      setState({
        items:      json.items,
        pagination: json.pagination,
        loading:    false,
        error:      null,
      });
    } catch (e: unknown) {
      if (e instanceof Error && e.name === "AbortError") return;
      setState((prev) => ({
        ...prev,
        loading: false,
        error: e instanceof Error ? e.message : "Unknown error",
      }));
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedQ, filters.type, filters.state, filters.isActive, page]);

  useEffect(() => {
    fetchParts();
    return () => { abortRef.current?.abort(); };
  }, [fetchParts]);

  return { ...state, refetch: fetchParts };
}
