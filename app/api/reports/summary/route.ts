export const dynamic = "force-dynamic"
/**
 * GET /api/reports/summary — 30-day summary KPIs (PostgreSQL).
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const meterId = searchParams.get("meterId") ?? null
  const days    = Math.max(1, Math.min(365, parseInt(searchParams.get("days") ?? "30") || 30))

  const { clause: orgCl, params: orgP, nextIdx } = tenantScope(session, "m.organization_id", null, 1)

  try {
    const meterWhere = meterId ? `AND mr.meter_id = $${nextIdx + (orgP.length > 0 ? 0 : 0)}` : ""
    const p1: any[] = [...orgP]
    let pIdx = nextIdx
    if (meterId) { p1.push(Number(meterId)); pIdx++ }
    p1.push(days)

    const [s] = await executeQuery<any>(`
      SELECT
        COUNT(*)                                           AS total_readings,
        ROUND(AVG(mr.kw_total)::numeric,    4)             AS avg_power,
        ROUND(MAX(mr.kw_total)::numeric,    4)             AS peak_power,
        ROUND(MIN(mr.kw_total)::numeric,    4)             AS min_power,
        ROUND(AVG(mr.kva_total)::numeric,   4)             AS avg_kva,
        ROUND(AVG(mr.kvar_total)::numeric,  4)             AS avg_kvar,
        ROUND(AVG(mr.pf_total)::numeric,    4)             AS avg_power_factor,
        ROUND(MIN(mr.pf_total)::numeric,    4)             AS min_power_factor,
        ROUND(AVG((mr.v_rn+mr.v_yn+mr.v_bn)/3)::numeric, 2) AS avg_voltage,
        ROUND(AVG((mr.i_r+mr.i_y+mr.i_b)/3)::numeric, 4) AS avg_current,
        MIN(mr.ts)                                         AS first_reading,
        MAX(mr.ts)                                         AS last_reading
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE 1=1 ${orgCl} ${meterWhere}
        AND mr.ts >= NOW() - INTERVAL '1 day' * $${pIdx}
    `, p1)

    // Energy
    const p2: any[] = [...orgP]
    let pIdx2 = nextIdx
    if (meterId) { p2.push(Number(meterId)); pIdx2++ }
    p2.push(days)

    const [energyRow] = await executeQuery<{ total_kwh: number }>(`
      SELECT ROUND(SUM(er.kwh_import)::numeric, 4) AS total_kwh
      FROM energy_readings er
      INNER JOIN meters m ON m.id = er.meter_id
      WHERE 1=1 ${orgCl} ${meterId ? `AND er.meter_id = $${nextIdx}` : ""}
        AND er.ts >= NOW() - INTERVAL '1 day' * $${pIdx2}
    `, p2)

    const totalKwh   = Number(energyRow?.total_kwh  ?? 0)
    const avgPF      = Number(s?.avg_power_factor   ?? 0)
    const peakPower  = Number(s?.peak_power         ?? 0)
    const avgVoltage = Number(s?.avg_voltage        ?? 0)
    const pfe        = avgPF * 100
    const totalCost  = totalKwh * 0.15
    const demandChrg = peakPower * 12.5

    return NextResponse.json({
      success: true,
      data: {
        ...s,
        total_kwh:               Math.round(totalKwh * 100) / 100,
        total_cost:              Math.round(totalCost * 100) / 100,
        peak_demand_charge:      Math.round(demandChrg * 100) / 100,
        total_bill:              Math.round((totalCost + demandChrg) * 100) / 100,
        power_factor_efficiency: Math.round(pfe * 100) / 100,
        efficiency_rating:       pfe > 90 ? "Excellent" : pfe > 80 ? "Good" : "Poor",
        voltage_stability:       (avgVoltage > 220 && avgVoltage < 240) ? "Good" : "Needs Attention",
      },
    })
  } catch (error: any) {
    console.error("[/api/reports/summary]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
