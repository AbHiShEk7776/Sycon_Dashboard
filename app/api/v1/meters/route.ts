export const dynamic = "force-dynamic"
/**
 * GET /api/v1/meters
 * List meters — tenant-scoped, filterable, with health + last reading ts.
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const requestedOrgId = searchParams.get("orgId")   ?? null
  const status         = searchParams.get("status")  ?? null
  const search         = searchParams.get("search")  ?? null
  const page           = Math.max(1, parseInt(searchParams.get("page")  ?? "1"))
  const limit          = Math.min(200, parseInt(searchParams.get("limit") ?? "50"))
  const offset         = (page - 1) * limit

  try {
    const { clause: orgClause, params: orgParams, nextIdx } =
      tenantScope(session, "m.organization_id", requestedOrgId, 1)

    const conditions: string[] = ["1=1"]
    const params: any[] = [...orgParams]
    let paramIdx = nextIdx

    if (status) {
      conditions.push(`m.status = $${paramIdx}`)
      params.push(status)
      paramIdx++
    }
    if (search) {
      conditions.push(`(m.name ILIKE $${paramIdx} OR m.location ILIKE $${paramIdx + 1})`)
      params.push(`%${search}%`, `%${search}%`)
      paramIdx += 2
    }

    const where = `WHERE ${conditions.join(" AND ")} ${orgClause}`

    params.push(limit, offset)

    const meters = await executeQuery(`
      SELECT
        m.id, m.organization_id, m.meter_type_id,
        m.name, m.location, m.modbus_address,
        m.installation_date, m.status, m.created_at,
        o.name AS org_name,
        mh.status AS health_status,
        mh.last_seen,
        (SELECT ts FROM meter_readings
         WHERE meter_id = m.id
         ORDER BY ts DESC LIMIT 1) AS last_reading_ts
      FROM meters m
      LEFT JOIN organizations o ON o.id = m.organization_id
      LEFT JOIN meter_health mh ON mh.meter_id = m.id
      ${where}
      ORDER BY m.organization_id, m.name
      LIMIT $${paramIdx} OFFSET $${paramIdx + 1}
    `, params)

    const countParams = [...orgParams]
    if (status) countParams.push(status)
    if (search) countParams.push(`%${search}%`, `%${search}%`)

    const [countRow] = await executeQuery<{ cnt: number }>(`
      SELECT COUNT(*) AS cnt FROM meters m ${where}
    `, countParams)

    return NextResponse.json({
      success: true,
      data:    meters,
      meta:    { page, limit, total: Number(countRow?.cnt ?? 0) },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/meters]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
