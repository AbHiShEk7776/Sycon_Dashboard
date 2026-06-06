export const dynamic = "force-dynamic"
/**
 * GET /api/v1/audit — list audit logs (Admin only, paginated)
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Admin")
  if (auth instanceof NextResponse) return auth

  const { searchParams } = new URL(request.url)
  const page  = Math.max(1, parseInt(searchParams.get("page")  ?? "1"))
  const limit = Math.min(200, parseInt(searchParams.get("limit") ?? "50"))
  const offset = (page - 1) * limit

  try {
    const logs = await executeQuery(`
      SELECT al.id, al.user_id, al.action, al.resource, al.detail,
             al.ip_address, al.created_at,
             u.name AS user_name, u.email AS user_email
      FROM audit_logs al
      LEFT JOIN users u ON u.id = al.user_id
      ORDER BY al.created_at DESC
      LIMIT $1 OFFSET $2
    `, [limit, offset])

    const [countRow] = await executeQuery<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM audit_logs",
    )

    return NextResponse.json({
      success: true,
      data: logs,
      meta: { page, limit, total: Number(countRow?.cnt ?? 0) },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/audit]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
