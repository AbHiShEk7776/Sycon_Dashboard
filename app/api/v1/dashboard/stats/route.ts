export const dynamic = "force-dynamic"
/**
 * GET /api/v1/dashboard/stats
 * All dashboard KPIs in one round-trip — tenant-scoped.
 */
import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { requireSession, tenantScope } from "@/lib/auth"

export async function GET(request: Request) {
  const auth = requireSession(request, "Viewer")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const requestedOrgId = searchParams.get("orgId") ?? null

  const { clause: orgClause, params: orgParams, nextIdx: idx1 } =
    tenantScope(session, "m.organization_id", requestedOrgId, 1)
  const { clause: orgClauseMR, params: orgParamsMR, nextIdx: idx2 } =
    tenantScope(session, "mr2.meter_id", null, idx1) // we'll filter via meter join instead

  try {
    // ── 1. Latest reading per active meter ──
    const orgScopeMeters = tenantScope(session, "m.organization_id", requestedOrgId, 1)
    const latestReadings = await executeQuery(`
      SELECT
        mr.id, mr.meter_id, mr.ts,
        mr.v_rn, mr.v_yn, mr.v_bn,
        mr.v_ry, mr.v_yb, mr.v_br,
        mr.i_r, mr.i_y, mr.i_b,
        mr.pf_r, mr.pf_y, mr.pf_b, mr.pf_total,
        mr.kw_r, mr.kw_y, mr.kw_b, mr.kw_total,
        mr.kvar_r, mr.kvar_y, mr.kvar_b, mr.kvar_total,
        mr.kva_r, mr.kva_y, mr.kva_b, mr.kva_total,
        m.name AS meter_name, m.location AS meter_location,
        m.organization_id,
        mh.status AS health_status
      FROM meter_readings mr
      INNER JOIN (
        SELECT mr2.meter_id, MAX(mr2.ts) AS max_ts
        FROM meter_readings mr2
        INNER JOIN meters m2 ON m2.id = mr2.meter_id AND m2.status = 'active'
        WHERE 1=1 ${orgScopeMeters.clause.replace('m.organization_id', 'm2.organization_id')}
        GROUP BY mr2.meter_id
      ) latest ON mr.meter_id = latest.meter_id AND mr.ts = latest.max_ts
      INNER JOIN meters m ON m.id = mr.meter_id AND m.status = 'active'
      LEFT JOIN meter_health mh ON mh.meter_id = mr.meter_id
      ORDER BY m.name
    `, [...orgScopeMeters.params])

    // ── 2. KPI aggregates ──
    const meterCount       = latestReadings.length
    const totalActivePower = latestReadings
      .reduce((s: number, r: any) => s + Number(r.kw_total ?? 0), 0)
    const avgPowerFactor   = meterCount > 0
      ? latestReadings.reduce((s: number, r: any) => s + Number(r.pf_total ?? 0), 0) / meterCount
      : 0

    // ── 3. Energy last 24h ──
    const orgScopeEnergy = tenantScope(session, "e.meter_id", null, 1)
    // For energy, we filter by joining meters to check org
    const [energyRow] = await executeQuery<{ total_kwh: number }>(`
      SELECT COALESCE(SUM(e.kwh_import), 0) AS total_kwh
      FROM energy_readings e
      INNER JOIN meters m ON m.id = e.meter_id
      WHERE e.ts >= NOW() - INTERVAL '24 hours'
      ${tenantScope(session, "m.organization_id", requestedOrgId, 1).clause}
    `, [...tenantScope(session, "m.organization_id", requestedOrgId, 1).params])
    const totalEnergy24h = Number(energyRow?.total_kwh ?? 0)

    // ── 4. Active alarm count ──
    const orgScopeAlarms = tenantScope(session, "m.organization_id", requestedOrgId, 1)
    const [alarmRow] = await executeQuery<{ cnt: number }>(`
      SELECT COUNT(*) AS cnt
      FROM alarms a
      INNER JOIN meters m ON m.id = a.meter_id
      WHERE a.status = 'active'
      ${orgScopeAlarms.clause}
    `, orgScopeAlarms.params)
    const activeAlarms = Number(alarmRow?.cnt ?? 0)

    // ── 5. Alarm breakdown by type/status ──
    const alarmBreakdown = await executeQuery<{ alarm_type: string; cnt: number }>(`
      SELECT a.alarm_type, COUNT(*) AS cnt
      FROM alarms a
      INNER JOIN meters m ON m.id = a.meter_id
      WHERE a.status = 'active'
      ${orgScopeAlarms.clause}
      GROUP BY a.alarm_type
    `, orgScopeAlarms.params)
    const alarmSeverity = {
      info: 0, warning: 0, critical: 0,
      ...Object.fromEntries(alarmBreakdown.map(r => [r.alarm_type, Number(r.cnt)])),
    }

    // ── 6. Hourly trend last 24h ──
    const orgScopeHourly = tenantScope(session, "m.organization_id", requestedOrgId, 1)
    const historicalData = await executeQuery(`
      SELECT
        TO_CHAR(DATE_TRUNC('hour', mr.ts), 'YYYY-MM-DD HH24:00:00') AS hour,
        ROUND(AVG(mr.kw_total)::numeric, 4)     AS avg_power,
        ROUND(SUM(mr.kw_total / 60.0)::numeric, 4) AS total_energy,
        ROUND(AVG(mr.pf_total)::numeric, 4)     AS avg_pf,
        COUNT(*)                                  AS reading_count
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE mr.ts >= NOW() - INTERVAL '24 hours'
      ${orgScopeHourly.clause}
      GROUP BY DATE_TRUNC('hour', mr.ts)
      ORDER BY hour ASC
    `, orgScopeHourly.params)

    // ── 7. Top meters by load ──
    const topMeters = (latestReadings as any[])
      .map((r: any) => ({
        meter_id:  r.meter_id,
        name:      r.meter_name ?? `Meter ${r.meter_id}`,
        active_kw: Number(r.kw_total ?? 0),
      }))
      .sort((a: any, b: any) => b.active_kw - a.active_kw)
      .slice(0, 8)

    // ── 8. Meter health summary ──
    const orgScopeHealth = tenantScope(session, "m.organization_id", requestedOrgId, 1)
    const healthRows = await executeQuery<{ status: string; cnt: number }>(`
      SELECT mh.status, COUNT(*) AS cnt
      FROM meter_health mh
      INNER JOIN meters m ON m.id = mh.meter_id
      WHERE m.status = 'active'
      ${orgScopeHealth.clause}
      GROUP BY mh.status
    `, orgScopeHealth.params)
    const meterHealth = {
      healthy: 0, degraded: 0, critical: 0,
      ...Object.fromEntries(healthRows.map(r => [r.status, Number(r.cnt)])),
    }

    return NextResponse.json({
      success: true,
      data: {
        totalActivePower: Math.round(totalActivePower * 100) / 100,
        totalEnergy24h:   Math.round(totalEnergy24h * 100) / 100,
        avgPowerFactor:   Math.round(avgPowerFactor * 1000) / 1000,
        meterCount,
        activeAlarms,
        alarmSeverity,
        meterHealth,
        historicalData,
        latestReadings,
        topMeters,
      },
    })
  } catch (error: any) {
    console.error("[GET /api/v1/dashboard/stats]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
