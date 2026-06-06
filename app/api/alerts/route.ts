export const dynamic = "force-dynamic"
/**
 * GET  /api/alerts  (legacy compat)
 * POST /api/alerts  (acknowledge / resolve)
 * Direct DB — PostgreSQL version.
 */
import { NextResponse, type NextRequest } from "next/server"
import { executeQuery, executeQueryOne, executeWrite } from "@/lib/database"

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const orgId    = searchParams.get("orgId")    ?? null
  const meterId  = searchParams.get("meterId")  ?? null
  const alarmType = searchParams.get("alarmType") ?? null
  const status   = searchParams.get("status")   ?? null
  const limit    = Math.min(200, parseInt(searchParams.get("limit") ?? "50"))

  try {
    const conditions: string[] = []
    const params: any[] = []
    let idx = 1

    if (orgId)     { conditions.push(`m.organization_id = $${idx}`); params.push(Number(orgId)); idx++ }
    if (meterId)   { conditions.push(`a.meter_id = $${idx}`);        params.push(Number(meterId)); idx++ }
    if (alarmType) { conditions.push(`a.alarm_type = $${idx}`);      params.push(alarmType); idx++ }
    if (status)    { conditions.push(`a.status = $${idx}`);          params.push(status); idx++ }

    const where = conditions.length ? "WHERE " + conditions.join(" AND ") : ""

    const alarms = await executeQuery(`
      SELECT a.id, a.meter_id, a.alarm_type,
        a.value, a.ts, a.status,
        m.name AS meter_name, m.location AS meter_location,
        o.name AS org_name
      FROM alarms a
      LEFT JOIN meters m ON m.id = a.meter_id
      LEFT JOIN organizations o ON o.id = m.organization_id
      ${where}
      ORDER BY a.ts DESC LIMIT $${idx}
    `, [...params, limit])

    return NextResponse.json(alarms)
  } catch (error: any) {
    console.error("[/api/alerts GET]", error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const { id, action } = await request.json()
    if (!id || !action) return NextResponse.json({ error: "id and action required" }, { status: 400 })
    const alarm = await executeQueryOne("SELECT id FROM alarms WHERE id = $1", [id])
    if (!alarm) return NextResponse.json({ error: "Alarm not found" }, { status: 404 })
    if (action === "acknowledge") {
      await executeWrite("UPDATE alarms SET status = 'acknowledged' WHERE id = $1", [id])
    } else if (action === "resolve") {
      await executeWrite("UPDATE alarms SET status = 'resolved' WHERE id = $1", [id])
    } else {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 })
    }
    return NextResponse.json({ success: true, id, action })
  } catch (error: any) {
    console.error("[/api/alerts POST]", error?.message)
    return NextResponse.json({ error: error?.message }, { status: 500 })
  }
}
