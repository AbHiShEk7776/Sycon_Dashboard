export const dynamic = "force-dynamic"
/**
 * GET /api/analytics/forecast
 * Linear-regression power forecast from last 30 days of data (PostgreSQL).
 */
import { NextResponse, type NextRequest } from "next/server"
import { executeQuery, executeQueryOne } from "@/lib/database"
import { requireSession, assertMeterAccess, tenantScope } from "@/lib/auth"

export async function GET(request: NextRequest) {
  const auth = requireSession(request, "Manager")
  if (auth instanceof NextResponse) return auth
  const { session } = auth

  const { searchParams } = new URL(request.url)
  const meterId = searchParams.get("meterId") ?? null
  const days    = Math.min(30, Math.max(1, parseInt(searchParams.get("days") ?? "7")))

  try {
    if (meterId) {
      const accessError = await assertMeterAccess(session, meterId, executeQueryOne)
      if (accessError) return accessError
    }

    const conditions: string[] = ["mr.ts >= NOW() - INTERVAL '30 days'"]
    const params: any[]        = []
    let pIdx = 1

    if (meterId) {
      conditions.push(`mr.meter_id = $${pIdx}`)
      params.push(Number(meterId))
      pIdx++
    } else {
      const { clause, params: orgP } = tenantScope(session, "m.organization_id", null, pIdx)
      if (clause) {
        conditions.push(clause.replace(/^AND /, ""))
        params.push(...orgP)
        pIdx += orgP.length
      }
    }

    const where = conditions.join(" AND ")

    const historicalData = await executeQuery<{
      date: string; avg_power: number; peak_power: number; reading_count: number
    }>(`
      SELECT
        mr.ts::date                             AS date,
        ROUND(AVG(mr.kw_total)::numeric, 4)     AS avg_power,
        ROUND(MAX(mr.kw_total)::numeric, 4)     AS peak_power,
        COUNT(*)                                AS reading_count
      FROM meter_readings mr
      INNER JOIN meters m ON m.id = mr.meter_id
      WHERE ${where}
      GROUP BY mr.ts::date
      ORDER BY date ASC
    `, params)

    if (historicalData.length < 5) {
      return NextResponse.json(
        { success: false, error: `Insufficient data — need ≥5 days, got ${historicalData.length}` },
        { status: 400 },
      )
    }

    // Linear regression on last 14 available days
    const recent = historicalData.slice(-14)
    const n      = recent.length
    const xArr   = recent.map((_, i) => i)
    const yArr   = recent.map(d => Number(d.avg_power))

    const sumX  = xArr.reduce((a, b) => a + b, 0)
    const sumY  = yArr.reduce((a, b) => a + b, 0)
    const sumXY = xArr.reduce((s, x, i) => s + x * yArr[i], 0)
    const sumXX = xArr.reduce((s, x) => s + x * x, 0)
    const denom = n * sumXX - sumX * sumX

    const slope     = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0
    const intercept = (sumY - slope * sumX) / n

    const yMean  = sumY / n
    const ssTot  = yArr.reduce((s, y) => s + (y - yMean) ** 2, 0)
    const ssRes  = yArr.reduce((s, y, i) => s + (y - (intercept + slope * i)) ** 2, 0)
    const rSquared = ssTot > 0 ? Math.round((1 - ssRes / ssTot) * 1000) / 1000 : 0

    const forecast = Array.from({ length: days }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() + i + 1)
      const predicted = Math.max(0, intercept + slope * (n + i))
      const confidence = Math.max(0.40, (rSquared * 0.8 + 0.2) * (1 - (i + 1) * 0.035))

      return {
        date:             d.toISOString().split("T")[0],
        predicted_power:  Math.round(predicted * 100) / 100,
        predicted_energy: Math.round(predicted * 24 * 100) / 100,
        confidence_level: Math.round(confidence * 1000) / 1000,
        trend:            slope > 0.5 ? "increasing" : slope < -0.5 ? "decreasing" : "stable",
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        meter_id:               meterId ? Number(meterId) : "all",
        forecast_period:        `${days} days`,
        historical_data_points: historicalData.length,
        trend_slope:            Math.round(slope * 1000) / 1000,
        r_squared:              rSquared,
        forecast,
      },
    })
  } catch (error: any) {
    console.error("[GET /api/analytics/forecast]", error?.message)
    return NextResponse.json({ success: false, error: error?.message }, { status: 500 })
  }
}
