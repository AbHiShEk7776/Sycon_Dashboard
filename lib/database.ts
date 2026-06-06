/**
 * ================================================================
 * SYCON ENERGY INTELLIGENCE PLATFORM — Database Layer (PostgreSQL)
 * ================================================================
 * pg connection pool. Singleton via module-level variable.
 * Compatible with Next.js App Router (edge-safe pool reuse).
 *
 * Provides a `query()` helper that auto-converts MySQL-style `?`
 * placeholders to PostgreSQL `$1, $2, ...` for backward compat,
 * but new code should use `$N` directly.
 * ================================================================
 */
import { Pool, type QueryResult } from "pg"

let pool: Pool | null = null

export function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      host:     process.env.DB_HOST     || "localhost",
      port:     parseInt(process.env.DB_PORT || "5432"),
      user:     process.env.DB_USER     || "sycon_user",
      password: process.env.DB_PASSWORD || "password",
      database: process.env.DB_NAME     || "sycon_energy",
      max:      10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    })
  }
  return pool
}

/**
 * Convert MySQL-style `?` placeholders to PostgreSQL `$1, $2, ...`.
 * Skips anything inside single-quoted strings.
 */
function convertPlaceholders(sql: string): string {
  let idx = 0
  let inString = false
  let result = ""
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i]
    if (ch === "'" && sql[i - 1] !== "\\") {
      inString = !inString
      result += ch
    } else if (ch === "?" && !inString) {
      idx++
      result += `$${idx}`
    } else {
      result += ch
    }
  }
  return result
}

/** Run a query and return all rows as T[]. */
export async function executeQuery<T = any>(
  query: string,
  params: any[] = [],
): Promise<T[]> {
  const pg = getPool()
  const pgQuery = convertPlaceholders(query)
  const result: QueryResult = await pg.query(pgQuery, params)
  return result.rows as T[]
}

/** Run a query and return the first row, or null. */
export async function executeQueryOne<T = any>(
  query: string,
  params: any[] = [],
): Promise<T | null> {
  const rows = await executeQuery<T>(query, params)
  return rows[0] ?? null
}

/** Run an UPDATE/INSERT/DELETE and return affectedRows. */
export async function executeWrite(
  query: string,
  params: any[] = [],
): Promise<number> {
  const pg = getPool()
  const pgQuery = convertPlaceholders(query)
  const result: QueryResult = await pg.query(pgQuery, params)
  return result.rowCount ?? 0
}

// ── TypeScript interfaces matching SyconEMS PostgreSQL schema ──

export interface Organization {
  id: number
  name: string
  industry?: string
  status: string
  created_at: Date
}

export interface User {
  id: number
  name: string
  email: string
  password_hash: string
  status: string
  created_at: Date
  // joined fields
  role_name?: string
  role_id?: number
  organization_id?: number
  org_name?: string
}

export interface RoleRecord {
  id: number
  name: string
  description?: string
}

export interface UserOrgRole {
  id: number
  user_id: number
  organization_id: number
  role_id: number
}

export interface MeterType {
  id: number
  name: string
  manufacturer?: string
  model?: string
  modbus_map?: any
  created_at: Date
}

export interface Meter {
  id: number
  organization_id: number
  meter_type_id?: number
  name: string
  location?: string
  modbus_address?: number
  installation_date?: Date
  status: string
  created_at: Date
  // joined fields
  org_name?: string
  health_status?: string
  last_seen?: Date
  last_reading_ts?: Date
}

export interface MeterReading {
  id: number
  meter_id: number
  ts: Date
  // Voltages (Phase-Neutral)
  v_rn?: number
  v_yn?: number
  v_bn?: number
  // Voltages (Phase-Phase)
  v_ry?: number
  v_yb?: number
  v_br?: number
  // Currents
  i_r?: number
  i_y?: number
  i_b?: number
  // Power Factor
  pf_r?: number
  pf_y?: number
  pf_b?: number
  pf_total?: number
  // Active Power (kW)
  kw_r?: number
  kw_y?: number
  kw_b?: number
  kw_total?: number
  // Reactive Power (kVAR)
  kvar_r?: number
  kvar_y?: number
  kvar_b?: number
  kvar_total?: number
  // Apparent Power (kVA)
  kva_r?: number
  kva_y?: number
  kva_b?: number
  kva_total?: number
  // joined fields
  meter_name?: string
  meter_location?: string
  health_status?: string
}

export interface EnergyReading {
  id: number
  meter_id: number
  ts: Date
  kwh_import?: number
  kwh_export?: number
  kvah?: number
}

export interface Alarm {
  id: number
  meter_id: number
  ts: Date
  alarm_type?: string
  value?: number
  status?: string
  // joined fields
  meter_name?: string
  meter_location?: string
  org_name?: string
}

export interface MeterHealth {
  id: number
  meter_id: number
  last_seen?: Date
  status?: string
}

export interface AuditLog {
  id: number
  user_id: number
  action: string
  resource?: string
  detail?: string
  ip_address?: string
  created_at: Date
  // joined
  user_name?: string
  user_email?: string
}

// Dashboard response shapes
export interface DashboardStats {
  totalActivePower: number
  totalEnergy24h: number
  avgPowerFactor: number
  meterCount: number
  activeAlarms: number
  historicalData: HourlyAggregate[]
  latestReadings: MeterReading[]
  topMeters: MeterLoadItem[]
}

export interface HourlyAggregate {
  hour: string
  avg_power: number
  total_energy: number
  avg_pf: number
  reading_count: number
}

export interface MeterLoadItem {
  meter_id: number
  name: string
  active_kw: number
}
