export const dynamic = "force-dynamic"
/**
 * GET  /api/v1/alerts  — list alarms, tenant-scoped, paginated
 * POST /api/v1/alerts  — acknowledge or resolve
 */
import { NextResponse } from "next/server"
import { executeQuery, executeQueryOne, executeWrite } from "@/lib/database"
import { requireSession, tenantScope, logAudit } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const requestedOrgId = searchParams.get("orgId")    ?? null
  const meterId        = searchParams.get("meterId")  ?? null
  const alarmType      = searchParams.get("alarmType") ?? null
  const status         = searchParams.get("status")   ?? null
  const page           = Math.max(1, parseInt(searchParams.get("page")  ?? "1") || 1)
  const limit          = Math.min(200, parseInt(searchParams.get("limit") ?? "50") || 50)
  const offset         = (page - 1) * limit

  try {
    const { clause: orgClause, params: orgParams, nextIdx } =
      tenantScope(session, "m.organization_id", requestedOrgId, 1)

    const conditions: string[] = ["1=1"]
    const params: any[]        = [...orgParams]
    let paramIdx = nextIdx

    if (meterId)   { conditions.push(`a.meter_id = $${paramIdx}`);   params.push(Number(meterId));   paramIdx++ }
    if (alarmType) { conditions.push(`a.alarm_type = $${paramIdx}`); params.push(alarmType); paramIdx++ }
    if (status)    { conditions.push(`a.status = $${paramIdx}`);     params.push(status);    paramIdx++ }

    const where = `WHERE ${conditions.join(" AND ")} ${orgClause}`

    const alarms = await executeQuery(`
      SELECT
        a.id, a.meter_id,
        a.alarm_type, a.value, a.ts, a.status,
        m.name     AS meter_name,
        m.location AS meter_location,
        m.organization_id,
        o.name     AS org_name
      FROM alarms a
      LEFT JOIN meters        m ON m.id = a.meter_id
      LEFT JOIN organizations o ON o.id = m.organization_id
      ${where}
      ORDER BY a.ts DESC
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `, [...params, limit, offset])

    const [countRow] = await executeQuery<{ cnt: number }>(`
      SELECT COUNT(*) AS cnt FROM alarms a
      LEFT JOIN meters m ON m.id = a.meter_id
      ${where}
    `, params)

    // Summary — active alarms only
    const summaryWhere = `WHERE a.status = 'active' ${orgClause}`
    const summaryRows = await executeQuery<{ alarm_type: string; cnt: number }>(`
      SELECT a.alarm_type, COUNT(*) AS cnt
      FROM alarms a
      LEFT JOIN meters m ON m.id = a.meter_id
      ${summaryWhere}
      GROUP BY a.alarm_type
    `, orgParams)

    const summary = {
      info: 0, warning: 0, critical: 0,
      total: summaryRows.reduce((s, r) => s + Number(r.cnt), 0),
      ...Object.fromEntries(summaryRows.map(r => [r.alarm_type, Number(r.cnt)])),
    }

    return NextResponse.json({
      success: true,
      data:    alarms,
      meta:    { page, limit, total: Number(countRow?.cnt ?? 0) },
      summary,
    })
  } catch (error: any) {
    console.error("[GET /api/v1/alerts]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  try {
    const body = await request.json()
    const { id, action } = body ?? {}
    if (!id || !action) {
      return NextResponse.json({ success: false, error: "id and action required" }, { status: 400 })
    }

    const alarm = await executeQueryOne<{ id: number; meter_id: number }>(
      "SELECT id, meter_id FROM alarms WHERE id = $1", [id],
    )
    if (!alarm) return NextResponse.json({ success: false, error: "Alarm not found" }, { status: 404 })

    // Check meter access
    const meter = await executeQueryOne<{ organization_id: number }>(
      "SELECT organization_id FROM meters WHERE id = $1", [alarm.meter_id],
    )
    if (meter && session.role !== "Admin" && session.orgIds.length > 0 && !session.orgIds.includes(meter.organization_id)) {
      return NextResponse.json({ success: false, error: "Forbidden" }, { status: 403 })
    }

    if (action === "acknowledge") {
      await executeWrite("UPDATE alarms SET status = 'acknowledged' WHERE id = $1", [id])
    } else if (action === "resolve") {
      await executeWrite("UPDATE alarms SET status = 'resolved' WHERE id = $1", [id])
    } else {
      return NextResponse.json({ success: false, error: "Use acknowledge or resolve" }, { status: 400 })
    }

    const ip = request.headers.get("x-forwarded-for") ?? "unknown"
    await logAudit(executeWrite, session.userId, `alarm_${action}`, "alarms", `${action} alarm ${id}`, ip)

    return NextResponse.json({ success: true, data: { id, action } })
  } catch (error: any) {
    console.error("[POST /api/v1/alerts]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
