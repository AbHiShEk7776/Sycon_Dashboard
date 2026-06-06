/**
 * ================================================================
 * SYCON ENERGY — Data Hooks (PostgreSQL Schema)
 * ================================================================
 * All hooks call /api/v1/* with cookie-based auth.
 * Field names match new PostgreSQL schema (v_rn, kw_total, etc.)
 * ================================================================
 */
"use client"

import { useState, useEffect, useCallback, useRef } from "react"
import { getAuthHeaders } from "./use-auth-headers"
import type {
  Meter, MeterReading, DashboardStats, Alarm, EnergyReading,
} from "@/lib/database"

// ─── Generic fetch hook ───────────────────────────────────────
function useFetch<T>(
  url: string | null,
  opts?: { refreshInterval?: number },
): { data: T | null; loading: boolean; error: string | null; refetch: () => void } {
  const [data,    setData]    = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const fetchData = useCallback(async () => {
    if (!url) { setLoading(false); return }
    try {
      const res  = await fetch(url, { headers: getAuthHeaders() })
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
      const json = await res.json()
      if (json.success === false) throw new Error(json.error ?? "API error")
      setData(json.data !== undefined ? json.data : json)
      setError(null)
    } catch (err: any) {
      setError(err.message ?? "Unknown error")
    } finally {
      setLoading(false)
    }
  }, [url])

  useEffect(() => {
    setLoading(true)
    fetchData()
    if (opts?.refreshInterval) {
      timerRef.current = setInterval(fetchData, opts.refreshInterval)
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current) }
  }, [fetchData, opts?.refreshInterval])

  return { data, loading, error, refetch: fetchData }
}

// ─── useMeters ───────────────────────────────────────────────
export function useMeters(orgId?: string) {
  const qs  = orgId ? `?orgId=${orgId}` : ""
  const { data, loading, error, refetch } = useFetch<Meter[]>(
    `/api/v1/meters${qs}`,
    { refreshInterval: 60_000 },
  )
  return { meters: data ?? [], loading, error, refetch }
}

// ─── useLatestReading ────────────────────────────────────────
export function useLatestReading(meterId: string | number | null) {
  const url = meterId ? `/api/v1/meters/${encodeURIComponent(meterId)}/latest` : null
  const { data, loading, error, refetch } = useFetch<MeterReading>(url, { refreshInterval: 60_000 })
  return { reading: data, loading, error, refetch }
}

// ─── useMeterReadings ────────────────────────────────────────
export function useMeterReadings(
  meterId: string | number | null,
  opts?: { limit?: number; startDate?: string; endDate?: string; period?: "raw"|"hourly"; page?: number },
) {
  const params = new URLSearchParams()
  if (opts?.limit)     params.set("limit",     String(opts.limit))
  if (opts?.startDate) params.set("startDate", opts.startDate)
  if (opts?.endDate)   params.set("endDate",   opts.endDate)
  if (opts?.period)    params.set("period",    opts.period)
  if (opts?.page)      params.set("page",      String(opts.page))

  const url = meterId
    ? `/api/v1/meters/${encodeURIComponent(meterId)}/readings?${params}`
    : null

  const [result,  setResult]  = useState<{ data: MeterReading[]; meta: any } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    if (!url) { setLoading(false); return }
    setLoading(true)
    fetch(url, { headers: getAuthHeaders() })
      .then(r => r.json())
      .then(j => { setResult(j); setError(null) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [url])

  return { readings: result?.data ?? [], meta: result?.meta ?? null, loading, error }
}

// ─── useMeterEnergy ──────────────────────────────────────────
export function useMeterEnergy(
  meterId: string | number | null,
  opts?: { period?: "15min"|"hourly"|"daily"; limit?: number; startDate?: string; endDate?: string },
) {
  const params = new URLSearchParams()
  if (opts?.period)    params.set("period",    opts.period)
  if (opts?.limit)     params.set("limit",     String(opts.limit))
  if (opts?.startDate) params.set("startDate", opts.startDate)
  if (opts?.endDate)   params.set("endDate",   opts.endDate)

  const url = meterId
    ? `/api/v1/meters/${encodeURIComponent(meterId)}/energy?${params}`
    : null

  const [result,  setResult]  = useState<{ data: EnergyReading[]; summary: any } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  useEffect(() => {
    if (!url) { setLoading(false); return }
    setLoading(true)
    fetch(url, { headers: getAuthHeaders() })
      .then(r => r.json())
      .then(j => { setResult(j); setError(null) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [url])

  return { energyData: result?.data ?? [], summary: result?.summary ?? null, loading, error }
}

// ─── useDashboardStats ───────────────────────────────────────
export function useDashboardStats(orgId?: string) {
  const qs  = orgId ? `?orgId=${orgId}` : ""
  const { data, loading, error, refetch } = useFetch<DashboardStats>(
    `/api/v1/dashboard/stats${qs}`,
    { refreshInterval: 60_000 },
  )
  return { stats: data, loading, error, refetch }
}

// ─── useAlerts ───────────────────────────────────────────────
export function useAlerts(opts?: {
  orgId?: string; meterId?: string; alarmType?: string;
  status?: string; limit?: number; page?: number;
}) {
  const params = new URLSearchParams()
  if (opts?.orgId)     params.set("orgId",     opts.orgId)
  if (opts?.meterId)   params.set("meterId",   opts.meterId)
  if (opts?.alarmType) params.set("alarmType",  opts.alarmType)
  if (opts?.status)    params.set("status",    opts.status)
  if (opts?.limit)     params.set("limit",     String(opts.limit))
  if (opts?.page)      params.set("page",      String(opts.page))

  const url = `/api/v1/alerts?${params}`

  const [result,  setResult]  = useState<{ data: Alarm[]; meta: any; summary: any } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState<string | null>(null)

  const refetch = useCallback(() => {
    setLoading(true)
    fetch(url, { headers: getAuthHeaders() })
      .then(r => r.json())
      .then(j => { setResult(j); setError(null) })
      .catch(e => setError(e.message))
      .finally(() => setLoading(false))
  }, [url])

  useEffect(() => { refetch() }, [refetch])

  const acknowledge = async (id: string | number) => {
    await fetch("/api/v1/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ id, action: "acknowledge" }),
    })
    refetch()
  }

  const resolve = async (id: string | number) => {
    await fetch("/api/v1/alerts", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...getAuthHeaders() },
      body: JSON.stringify({ id, action: "resolve" }),
    })
    refetch()
  }

  return {
    alerts:  result?.data    ?? [],
    meta:    result?.meta    ?? null,
    summary: result?.summary ?? { info: 0, warning: 0, critical: 0, total: 0 },
    loading, error, refetch, acknowledge, resolve,
  }
}

// ─── Derived helpers (updated for new column names) ──────────
export function avgVoltage(r: MeterReading): number {
  return ((r.v_rn ?? 0) + (r.v_yn ?? 0) + (r.v_bn ?? 0)) / 3
}
export function avgCurrent(r: MeterReading): number {
  return ((r.i_r ?? 0) + (r.i_y ?? 0) + (r.i_b ?? 0)) / 3
}
export function pfStatus(pf: number): "Excellent" | "Good" | "Poor" {
  return pf >= 0.9 ? "Excellent" : pf >= 0.8 ? "Good" : "Poor"
}
export function pfColor(pf: number): string {
  return pf >= 0.9 ? "#22c55e" : pf >= 0.8 ? "#F59E0B" : "#ef4444"
}
