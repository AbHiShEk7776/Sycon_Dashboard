export const dynamic = "force-dynamic"
/**
 * POST /api/v1/auth/login
 * Authenticate user with email + password → return JWT + set cookie
 */
import { NextResponse } from "next/server"
import { executeQueryOne, executeWrite } from "@/lib/database"
import { verifyPassword, signJWT, logAudit, COOKIE_NAME } from "@/lib/auth"
import type { JWTPayload } from "@/lib/auth"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { email, password } = body ?? {}

    if (!email || !password) {
      return NextResponse.json(
        { success: false, error: "Email and password are required" },
        { status: 400 },
      )
    }

    // Find user
    const user = await executeQueryOne<{
      id: number; name: string; email: string; password_hash: string; status: string
    }>(
      "SELECT id, name, email, password_hash, status FROM users WHERE email = $1",
      [email.toLowerCase().trim()],
    )

    if (!user) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 },
      )
    }

    if (user.status !== "active") {
      return NextResponse.json(
        { success: false, error: "Account is inactive. Contact your administrator." },
        { status: 403 },
      )
    }

    // Verify password
    const valid = await verifyPassword(password, user.password_hash)
    if (!valid) {
      return NextResponse.json(
        { success: false, error: "Invalid email or password" },
        { status: 401 },
      )
    }

    // Get user's org roles
    const orgRoles = await executeQueryOne<{
      role_name: string; role_id: number; organization_id: number; org_name: string
    }>(
      `SELECT r.name AS role_name, r.id AS role_id,
              uor.organization_id, o.name AS org_name
       FROM user_organization_roles uor
       JOIN roles r ON r.id = uor.role_id
       JOIN organizations o ON o.id = uor.organization_id
       WHERE uor.user_id = $1
       ORDER BY r.id ASC
       LIMIT 1`,
      [user.id],
    )

    // Get all org IDs for this user
    const allOrgRows = await (await import("@/lib/database")).executeQuery<{ organization_id: number }>(
      "SELECT organization_id FROM user_organization_roles WHERE user_id = $1",
      [user.id],
    )
    const orgIds = allOrgRows.map(r => r.organization_id)

    const role = (orgRoles?.role_name ?? "Viewer") as "Admin" | "Manager" | "Viewer"
    const primaryOrgId = orgRoles?.organization_id ?? null

    // Sign JWT
    const payload: JWTPayload = {
      userId:  user.id,
      email:   user.email,
      name:    user.name,
      role,
      orgId:   primaryOrgId,
      orgIds,
    }
    const token = signJWT(payload)

    // Audit log
    const ip = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip") ?? "unknown"
    await logAudit(executeWrite, user.id, "login", "auth", `Login from ${ip}`, ip)

    // Build response with cookie
    const response = NextResponse.json({
      success: true,
      data: {
        user: {
          id:    user.id,
          name:  user.name,
          email: user.email,
          role,
          orgId: primaryOrgId,
          orgName: orgRoles?.org_name ?? null,
          orgIds,
        },
        token,
      },
    })

    // Set httpOnly cookie
    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure:   process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge:   24 * 60 * 60, // 24 hours
      path:     "/",
    })

    return response
  } catch (error: any) {
    console.error("[POST /api/v1/auth/login]", error?.message)
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 },
    )
  }
}
