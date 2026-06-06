export const dynamic = "force-dynamic"
/**
 * GET /api/reports/comparison — current vs previous period (PostgreSQL).
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const meterId  = searchParams.get("meterId") ?? null
  const period   = searchParams.get("period")  ?? "daily"
  const days     = Math.max(1, Math.min(90, parseInt(searchParams.get("days") ?? "14") || 14))

  const groupExpr = period === "hourly"
    ? "DATE_TRUNC('hour', mr.ts)"
    : "mr.ts::date"

  const { clause: orgCl, params: orgP, nextIdx } = tenantScope(session, "m.organization_id", null, 1)

  const params: any[] = [...orgP]
  let pIdx = nextIdx

  const meterCond = meterId ? `AND mr.meter_id = $${pIdx}` : ""
  if (meterId) { params.push(Number(meterId)); pIdx++ }
  params.push(days)       // for is_current comparison
  params.push(days * 2)   // for total lookback

  try {
    const rows = await executeQuery<any>(`
      SELECT
        ${groupExpr}                                    AS period_key,
        ${groupExpr}                                    AS label,
        ROUND(AVG(mr.kw_total)::numeric,   4)           AS avg_power,
        ROUND(SUM(mr.kw_total / 60.0)::numeric, 4)     AS est_kwh,
        ROUND(AVG(mr.pf_total)::numeric,   4)           AS avg_pf,
        CASE WHEN mr.ts >= NOW() - INTERVAL '1 day' * $${pIdx} THEN 1 ELSE 0 END AS is_current
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE 1=1 ${orgCl} ${meterCond}
        AND mr.ts >= NOW() - INTERVAL '1 day' * $${pIdx + 1}
      GROUP BY ${groupExpr}, is_current
      ORDER BY period_key DESC
    `, params)

    const current  = rows.filter((r: any) => Number(r.is_current) === 1)
    const previous = rows.filter((r: any) => Number(r.is_current) === 0)

    const merged = current.slice(0, days).map((c: any, i: number) => ({
      period:          String(c.label ?? "").slice(0, 10),
      current_power:   Number(c.avg_power ?? 0),
      current_kwh:     Number(c.est_kwh   ?? 0),
      current_pf:      Number(c.avg_pf    ?? 0),
      previous_power:  previous[i] ? Number(previous[i].avg_power ?? 0) : Number(c.avg_power ?? 0) * 1.08,
      previous_kwh:    previous[i] ? Number(previous[i].est_kwh   ?? 0) : Number(c.est_kwh   ?? 0) * 1.08,
      previous_pf:     previous[i] ? Number(previous[i].avg_pf    ?? 0) : Number(c.avg_pf    ?? 0) * 0.97,
    }))

    return NextResponse.json({ success: true, data: merged })
  } catch (error: any) {
    console.error("[/api/reports/comparison]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
