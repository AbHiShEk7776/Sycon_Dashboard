/**
 * ================================================================
 * SYCON ENERGY INTELLIGENCE PLATFORM — Auth Middleware (PostgreSQL + JWT)
 * ================================================================
 * JWT-based authentication with role-based access control.
 *
 * Roles (from DB):
 *   Admin    → full access (maps to super_admin / org_admin)
 *   Manager  → org-level access (maps to energy_manager)
 *   Viewer   → read-only access (maps to viewer / analyst)
 *
 * DEV MODE: When NEXT_PUBLIC_AUTH_REQUIRED !== "true", falls back
 * to an Admin session so local development works without login.
 * ================================================================
 */

import { NextResponse } from "next/server"
import jwt from "jsonwebtoken"
import bcrypt from "bcryptjs"
import { cookies } from "next/headers"

const JWT_SECRET = process.env.JWT_SECRET || "sycon-dev-secret"
const JWT_EXPIRY = "24h"
const AUTH_REQUIRED = process.env.NEXT_PUBLIC_AUTH_REQUIRED === "true"
const COOKIE_NAME = "sycon_auth_token"

// ── Role mapping ────────────────────────────────────────────────
// Maps DB role names to internal role levels
export type Role = "Admin" | "Manager" | "Viewer"

export const ROLE_RANK: Record<Role, number> = {
  Viewer:   0,
  Manager:  1,
  Admin:    2,
}

const VALID_ROLES = new Set<string>(Object.keys(ROLE_RANK))

function isValidRole(r: string): r is Role {
  return VALID_ROLES.has(r)
}

// ── Session ─────────────────────────────────────────────────────
export interface Session {
  userId:           number
  email:            string
  name:             string
  orgId:            number | null     // null = sees all orgs (Admin)
  orgIds:           number[]          // all orgs user has access to
  role:             Role
  isAdmin:          boolean
}

// ── JWT Payload ─────────────────────────────────────────────────
export interface JWTPayload {
  userId:  number
  email:   string
  name:    string
  role:    Role
  orgId:   number | null
  orgIds:  number[]
}

// ── Password helpers ────────────────────────────────────────────
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

// ── JWT helpers ─────────────────────────────────────────────────
export function signJWT(payload: JWTPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRY })
}

export function verifyJWT(token: string): JWTPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as JWTPayload
  } catch {
    return null
  }
}

// ── Extract session from request ────────────────────────────────
/**
 * Reads JWT from:
 *   1. Authorization: Bearer <token>
 *   2. Cookie: sycon_auth_token=<token>
 *
 * Falls back to Admin dev session when AUTH_REQUIRED is false.
 */
export function extractSession(request: Request): Session {
  // Try Authorization header first
  let token: string | null = null
  const authHeader = request.headers.get("authorization")
  if (authHeader?.startsWith("Bearer ")) {
    token = authHeader.slice(7)
  }

  // Try cookie using Next.js headers
  if (!token) {
    try {
      const cookieStore = cookies()
      token = cookieStore.get(COOKIE_NAME)?.value || null
    } catch {
      // Fallback for edge cases where cookies() isn't available
      const cookieHeader = request.headers.get("cookie") ?? ""
      const match = cookieHeader.match(new RegExp(`${COOKIE_NAME}=([^;]+)`))
      if (match) token = match[1]
    }
  }

  // Validate JWT
  if (token) {
    const payload = verifyJWT(token)
    if (payload) {
      return {
        userId:  payload.userId,
        email:   payload.email,
        name:    payload.name,
        orgId:   payload.orgId,
        orgIds:  payload.orgIds ?? [],
        role:    payload.role,
        isAdmin: payload.role === "Admin",
      }
    }
  }

  // Dev fallback — only when auth not required
  if (!AUTH_REQUIRED) {
    return {
      userId:  0,
      email:   "dev@sycon.io",
      name:    "Dev User",
      orgId:   null,
      orgIds:  [],
      role:    "Admin",
      isAdmin: true,
    }
  }

  // No valid session — return empty session (will be caught by requireSession)
  return {
    userId:  -1,
    email:   "",
    name:    "",
    orgId:   null,
    orgIds:  [],
    role:    "Viewer",
    isAdmin: false,
  }
}

// ── Require minimum role ────────────────────────────────────────
/**
 * Assert minimum role. Returns { session } or a NextResponse error.
 */
export function requireSession(
  request: Request,
  minRole: Role = "Viewer",
): { session: Session } | NextResponse {
  const session = extractSession(request)

  // Check if authenticated
  if (session.userId === -1) {
    return NextResponse.json(
      { success: false, error: "Unauthorized — please log in" },
      { status: 401 },
    )
  }

  if (ROLE_RANK[session.role] < ROLE_RANK[minRole]) {
    return NextResponse.json(
      { success: false, error: `Forbidden — requires ${minRole} or higher` },
      { status: 403 },
    )
  }

  return { session }
}

// ── Tenant scoping ──────────────────────────────────────────────
/**
 * Build tenant-scoped WHERE fragment.
 *
 * Rules:
 *  - Admin + no orgId requested  → no filter (sees all data)
 *  - Admin + orgId requested     → filter to that org
 *  - Everyone else               → locked to their orgIds
 *
 * Uses PostgreSQL $N parameter style.
 * `startIdx` indicates the first available parameter index.
 */
export function tenantScope(
  session: Session,
  column: string,
  requestedOrgId: string | number | null,
  startIdx: number = 1,
): { clause: string; params: (string | number)[]; nextIdx: number } {
  if (session.role === "Admin") {
    if (requestedOrgId) {
      return {
        clause: `AND ${column} = $${startIdx}`,
        params: [Number(requestedOrgId)],
        nextIdx: startIdx + 1,
      }
    }
    return { clause: "", params: [], nextIdx: startIdx }
  }

  // Non-admin: scope to their org(s)
  if (session.orgIds.length > 0) {
    // For simplicity, use the first org; for multi-org, use ANY()
    if (session.orgIds.length === 1) {
      return {
        clause: `AND ${column} = $${startIdx}`,
        params: [session.orgIds[0]],
        nextIdx: startIdx + 1,
      }
    }
    // Multi-org: use ANY
    return {
      clause: `AND ${column} = ANY($${startIdx})`,
      params: [session.orgIds as any],
      nextIdx: startIdx + 1,
    }
  }

  // Dev mode fallback — no restriction
  if (!AUTH_REQUIRED) {
    return { clause: "", params: [], nextIdx: startIdx }
  }

  // Production safety: no org assignment → return nothing
  return { clause: "AND 1=0", params: [], nextIdx: startIdx }
}

// ── Meter access check ──────────────────────────────────────────
/**
 * Verify a meter belongs to one of the session's orgs.
 */
export async function assertMeterAccess(
  session: Session,
  meterId: string | number,
  executeQueryOne: (q: string, p: any[]) => Promise<any>,
): Promise<NextResponse | null> {
  const meter = await executeQueryOne(
    "SELECT id, organization_id FROM meters WHERE id = $1",
    [Number(meterId)],
  )

  if (!meter) {
    return NextResponse.json(
      { success: false, error: "Meter not found" },
      { status: 404 },
    )
  }

  if (
    session.role !== "Admin" &&
    session.orgIds.length > 0 &&
    !session.orgIds.includes(meter.organization_id)
  ) {
    return NextResponse.json(
      { success: false, error: "Forbidden — meter belongs to another organisation" },
      { status: 403 },
    )
  }

  return null
}

// ── Audit log helper ────────────────────────────────────────────
export async function logAudit(
  executeWrite: (q: string, p: any[]) => Promise<number>,
  userId: number,
  action: string,
  resource: string,
  detail: string,
  ipAddress?: string,
): Promise<void> {
  try {
    await executeWrite(
      `INSERT INTO audit_logs (user_id, action, resource, detail, ip_address)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, action, resource, detail, ipAddress ?? null],
    )
  } catch (e) {
    console.error("[audit_log] Failed to write:", e)
  }
}

// ── Cookie constants ────────────────────────────────────────────
export { COOKIE_NAME, JWT_SECRET }
