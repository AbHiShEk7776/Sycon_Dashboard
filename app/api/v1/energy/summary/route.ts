export const dynamic = "force-dynamic"
/**
 * GET /api/v1/energy/summary
 * Cross-meter energy rollup with cost estimation — tenant-scoped.
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

const RATE_KWH   = Number(process.env.ENERGY_RATE_KWH  ?? "0.15")
const RATE_DEMAND = Number(process.env.ENERGY_RATE_DEMAND ?? "12.5")

export async function GET(request: Request) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const requestedOrgId = searchParams.get("orgId")   ?? null
  const days           = Math.min(365, parseInt(searchParams.get("days") ?? "30"))
  const groupBy        = searchParams.get("groupBy") ?? "day"

  const { clause: orgCl, params: orgPr, nextIdx } =
    tenantScope(session, "m.organization_id", requestedOrgId, 2)

  try {
    // Overall totals
    const [totals] = await executeQuery<{ total_kwh: number; min_ts: Date; max_ts: Date }>(`
      SELECT
        ROUND(SUM(er.kwh_import)::numeric, 2) AS total_kwh,
        MIN(er.ts)                            AS min_ts,
        MAX(er.ts)                            AS max_ts
      FROM energy_readings er
      INNER JOIN meters m ON m.id = er.meter_id
      WHERE er.ts >= NOW() - INTERVAL '1 day' * $1
      ${orgCl}
    `, [days, ...orgPr])

    const totalKwh   = Number(totals?.total_kwh ?? 0)
    const energyCost = Math.round(totalKwh * RATE_KWH * 100) / 100

    // Peak demand
    const [peakRow] = await executeQuery<{ peak_kw: number }>(`
      SELECT ROUND(MAX(mr.kw_total)::numeric, 2) AS peak_kw
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE mr.ts >= NOW() - INTERVAL '1 day' * $1
      ${orgCl}
    `, [days, ...orgPr])
    const peakKw       = Number(peakRow?.peak_kw ?? 0)
    const demandCharge = Math.round(peakKw * RATE_DEMAND * 100) / 100

    // Breakdown
    let breakdown: any[] = []

    if (groupBy === "org") {
      breakdown = await executeQuery(`
        SELECT
          o.name                                          AS label,
          m.organization_id,
          ROUND(SUM(er.kwh_import)::numeric, 2)          AS kwh,
          ROUND((SUM(er.kwh_import) * ${RATE_KWH})::numeric, 2) AS cost_usd,
          COUNT(DISTINCT er.meter_id)                    AS meter_count
        FROM energy_readings er
        INNER JOIN meters m ON m.id = er.meter_id
        LEFT JOIN organizations o ON o.id = m.organization_id
        WHERE er.ts >= NOW() - INTERVAL '1 day' * $1
        ${orgCl}
        GROUP BY m.organization_id, o.name
        ORDER BY kwh DESC
      `, [days, ...orgPr])

    } else if (groupBy === "meter") {
      breakdown = await executeQuery(`
        SELECT
          m.name                                         AS label,
          er.meter_id,
          m.location,
          ROUND(SUM(er.kwh_import)::numeric, 2)         AS kwh,
          ROUND((SUM(er.kwh_import) * ${RATE_KWH})::numeric, 2) AS cost_usd
        FROM energy_readings er
        INNER JOIN meters m ON m.id = er.meter_id
        WHERE er.ts >= NOW() - INTERVAL '1 day' * $1
        ${orgCl}
        GROUP BY er.meter_id, m.name, m.location
        ORDER BY kwh DESC
      `, [days, ...orgPr])

    } else {
      // Daily trend
      breakdown = await executeQuery(`
        SELECT
          er.ts::date                                    AS label,
          ROUND(SUM(er.kwh_import)::numeric, 2)         AS kwh,
          ROUND((SUM(er.kwh_import) * ${RATE_KWH})::numeric, 2) AS cost_usd,
          COUNT(DISTINCT er.meter_id)                    AS active_meters
        FROM energy_readings er
        INNER JOIN meters m ON m.id = er.meter_id
        WHERE er.ts >= NOW() - INTERVAL '1 day' * $1
        ${orgCl}
        GROUP BY er.ts::date
        ORDER BY label ASC
      `, [days, ...orgPr])
    }

    return NextResponse.json({
      success: true,
      data: {
        period_days:   days,
        total_kwh:     totalKwh,
        energy_cost:   energyCost,
        peak_kw:       peakKw,
        demand_charge: demandCharge,
        total_bill:    Math.round((energyCost + demandCharge) * 100) / 100,
        rate_kwh:      RATE_KWH,
        rate_demand:   RATE_DEMAND,
        from_ts:       totals?.min_ts ?? null,
        to_ts:         totals?.max_ts ?? null,
        group_by:      groupBy,
        breakdown,
      },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/energy/summary]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
