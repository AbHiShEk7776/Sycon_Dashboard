export const dynamic = "force-dynamic"
/**
 * GET /api/meters  (legacy compat)
 * Direct DB — PostgreSQL version.
 */
import { NextResponse, type NextRequest } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const orgId  = searchParams.get("orgId")  ?? null
  const status = searchParams.get("status") ?? null

  try {
    const conditions: string[] = []
    const params: any[] = []
    let idx = 1
    if (orgId)  { conditions.push(`m.organization_id = $${idx}`); params.push(Number(orgId)); idx++ }
    if (status) { conditions.push(`m.status = $${idx}`);          params.push(status);        idx++ }
    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : ""

    const meters = await executeQuery(`
      SELECT
        m.id, m.organization_id, m.meter_type_id,
        m.name, m.location, m.modbus_address,
        m.installation_date, m.status, m.created_at,
        o.name          AS org_name,
        mh.status       AS health_status,
        mh.last_seen,
        (SELECT ts FROM meter_readings
         WHERE meter_id = m.id ORDER BY ts DESC LIMIT 1) AS last_reading_ts
      FROM meters m
      LEFT JOIN organizations o  ON o.id = m.organization_id
      LEFT JOIN meter_health  mh ON mh.meter_id = m.id
      ${where}
      ORDER BY m.organization_id, m.name
    `, params)

    return NextResponse.json(meters)
  } catch (error: any) {
    console.error("[/api/meters]", error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}
