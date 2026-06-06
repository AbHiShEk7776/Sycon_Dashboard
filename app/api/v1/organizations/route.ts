export const dynamic = "force-dynamic"
/**
 * GET /api/v1/organizations
 * Org list with meter counts and alarm summary.
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Admin")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  try {
    const orgFilter = session.role === "Admin" && session.orgIds.length === 0
      ? ""
      : "WHERE o.id = ANY($1)"
    const params = session.role === "Admin" && session.orgIds.length === 0
      ? []
      : [session.orgIds]

    const orgs = await executeQuery(`
      SELECT
        o.id, o.name, o.industry, o.status, o.created_at,
        COUNT(DISTINCT m.id)                               AS meter_count,
        COUNT(DISTINCT CASE WHEN m.status = 'active'
              THEN m.id END)                               AS active_meters,
        COUNT(DISTINCT CASE WHEN a.status = 'active'
              THEN a.id END)                               AS open_alarms,
        (SELECT MAX(ts) FROM meter_readings mr2
         INNER JOIN meters m2 ON m2.id = mr2.meter_id
         WHERE m2.organization_id = o.id)                  AS last_data_ts
      FROM organizations o
      LEFT JOIN meters m ON m.organization_id = o.id
      LEFT JOIN alarms a ON a.meter_id = m.id
      ${orgFilter}
      GROUP BY o.id, o.name, o.industry, o.status, o.created_at
      ORDER BY o.name
    `, params)

    return NextResponse.json({ success: true, data: orgs })
  } catch (error: any) {
    console.error("[GET /api/v1/organizations]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
