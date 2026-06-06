export const dynamic = "force-dynamic"
/**
 * POST /api/v1/auth/register
 * Create a new user (Admin only)
 */
import { NextResponse } from "next/server"
import { executeQuery, executeQueryOne, executeWrite } from "@/lib/database"
import { requireSession, hashPassword, logAudit } from "@/lib/auth"

export async function POST(request: Request) {
  const auth = requireSession(request, "Admin")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  try {
    const body = await request.json()
    const { name, email, password, role, organizationId } = body ?? {}

    if (!name || !email || !password) {
      return NextResponse.json(
        { success: false, error: "name, email, and password are required" },
        { status: 400 },
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, error: "Password must be at least 8 characters" },
        { status: 400 },
      )
    }

    // Check for existing user
    const existing = await executeQueryOne(
      "SELECT id FROM users WHERE email = $1",
      [email.toLowerCase().trim()],
    )
    if (existing) {
      return NextResponse.json(
        { success: false, error: "A user with this email already exists" },
        { status: 409 },
      )
    }

    // Hash password
    const passwordHash = await hashPassword(password)

    // Create user
    const [newUser] = await executeQuery<{ id: number }>(
      `INSERT INTO users (name, email, password_hash, status)
       VALUES ($1, $2, $3, 'active')
       RETURNING id`,
      [name, email.toLowerCase().trim(), passwordHash],
    )

    // Assign role if organizationId and role provided
    if (organizationId && role) {
      const roleRecord = await executeQueryOne<{ id: number }>(
        "SELECT id FROM roles WHERE name = $1",
        [role],
      )
      if (roleRecord) {
        await executeWrite(
          `INSERT INTO user_organization_roles (user_id, organization_id, role_id)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id, organization_id) DO UPDATE SET role_id = $3`,
          [newUser.id, organizationId, roleRecord.id],
        )
      }
    }

    // Audit log
    const ip = request.headers.get("x-forwarded-for") ?? "unknown"
    await logAudit(
      executeWrite, session.userId, "create_user", "users",
      `Created user ${email} with role ${role ?? "none"}`, ip,
    )

    return NextResponse.json({
      success: true,
      data: { id: newUser.id, name, email: email.toLowerCase().trim() },
    })
  } catch (error: any) {
    console.error("[POST /api/v1/auth/register]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
