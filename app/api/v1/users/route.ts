export const dynamic = "force-dynamic"
/**
 * GET  /api/v1/users  — list users (Admin sees all, Manager sees own org)
 * PATCH /api/v1/users — update user role/status (Admin only)
 */
import { NextResponse } from "next/server"
import { executeQuery, executeWrite } from "@/lib/database"
import { requireSession, logAudit } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  try {
    let users
    if (session.role === "Admin") {
      // Admin sees all users
      users = await executeQuery(`
        SELECT u.id, u.name, u.email, u.status, u.created_at,
               r.name AS role_name,
               uor.organization_id,
               o.name AS org_name
        FROM users u
        LEFT JOIN user_organization_roles uor ON uor.user_id = u.id
        LEFT JOIN roles r ON r.id = uor.role_id
        LEFT JOIN organizations o ON o.id = uor.organization_id
        ORDER BY u.created_at DESC
      `)
    } else {
      // Manager sees users in their org(s)
      users = await executeQuery(`
        SELECT u.id, u.name, u.email, u.status, u.created_at,
               r.name AS role_name,
               uor.organization_id,
               o.name AS org_name
        FROM users u
        JOIN user_organization_roles uor ON uor.user_id = u.id
        LEFT JOIN roles r ON r.id = uor.role_id
        LEFT JOIN organizations o ON o.id = uor.organization_id
        WHERE uor.organization_id = ANY($1)
        ORDER BY u.created_at DESC
      `, [session.orgIds])
    }

    return NextResponse.json({ success: true, data: users })
  } catch (error: any) {
    console.error("[GET /api/v1/users]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}

export async function PATCH(request: Request) {
  const auth = requireSession(request, "Admin")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  try {
    const body = await request.json()
    const { userId, status, role, organizationId } = body ?? {}

    if (!userId) {
      return NextResponse.json({ success: false, error: "userId required" }, { status: 400 })
    }

    const updates: string[] = []
    if (status) {
      await executeWrite(
        "UPDATE users SET status = $1 WHERE id = $2",
        [status, userId],
      )
      updates.push(`status → ${status}`)
    }

    if (role && organizationId) {
      const roleRecord = await (await import("@/lib/database")).executeQueryOne<{ id: number }>(
        "SELECT id FROM roles WHERE name = $1",
        [role],
      )
      if (roleRecord) {
        await executeWrite(
          `INSERT INTO user_organization_roles (user_id, organization_id, role_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, organization_id) DO UPDATE SET role_id = $3`,
          [userId, organizationId, roleRecord.id],
        )
        updates.push(`role → ${role} for org ${organizationId}`)
      }
    }

    const ip = request.headers.get("x-forwarded-for") ?? "unknown"
    await logAudit(executeWrite, session.userId, "update_user", "users", `Updated user ${userId}: ${updates.join(", ")}`, ip)

    return NextResponse.json({ success: true, data: { userId, updates } })
  } catch (error: any) {
    console.error("[PATCH /api/v1/users]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
