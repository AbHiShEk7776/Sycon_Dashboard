"use client"
import { fmt } from "@/lib/format"

import { useEffect, useState } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Brain, RefreshCw, TrendingUp, TrendingDown, Minus } from "lucide-react"
import { Area, AreaChart, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine, CartesianGrid } from "recharts"
import { useMeters } from "@/hooks/use-meter-data"
import { getAuthHeaders } from "@/hooks/use-auth-headers"

interface ForecastPoint {
  date:             string
  predicted_power:  number
  confidence_level: number
  predicted_energy: number
  trend:            string
}

function DarkTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:"var(--card-bg)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"0.5rem",
      padding:"0.6rem 0.875rem", boxShadow:"0 8px 24px rgba(0,0,0,0.5)" }}>
      <p style={{ fontSize:"0.65rem", color:"var(--text-3)", marginBottom:"0.35rem" }}>{label}</p>
      <p style={{ fontSize:"0.72rem", fontWeight:600, color:"var(--blue)", fontFamily:"DM Mono,monospace" }}>
        {Number(payload[0]?.value ?? 0).toFixed(2)} kW
      </p>
      <p style={{ fontSize:"0.65rem", color:"var(--text-3)", marginTop:"0.15rem" }}>
        Conf: {(Number(payload[0]?.payload?.confidence_level ?? 0) * 100).toFixed(0)}%
      </p>
    </div>
  )
}

export function ForecastChart() {
  const [forecastData, setForecastData] = useState<ForecastPoint[]>([])
  const [loading,      setLoading]      = useState(false)
  const [meterId,      setMeterId]      = useState<string>("")
  const [days,         setDays]         = useState("7")
  const [error,        setError]        = useState<string | null>(null)

  const { meters } = useMeters()

  // Auto-select first meter once loaded
  useEffect(() => {
    if (meters.length && !meterId) setMeterId(meters[0].id)
  }, [meters])

  useEffect(() => {
    if (meterId) fetchForecast()
  }, [meterId, days])

  const fetchForecast = async () => {
    if (!meterId) return
    setLoading(true); setError(null)
    try {
      const res  = await fetch(`/api/analytics/forecast?meterId=${encodeURIComponent(meterId)}&days=${days}`, { headers: getAuthHeaders() })
      const json = await res.json()
      if (json.success === false) { setError(json.error ?? "Failed"); return }
      setForecastData((json.data?.forecast) ?? (json.forecast) ?? [])
    } catch (e: any) {
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }

  const avgConf = forecastData.length
    ? fmt((forecastData.reduce((s, d) => s + d.confidence_level, 0) / forecastData.length) * 100, 0)
    : "—"
  const peakKw = forecastData.length
    ? fmt(Math.max(...forecastData.map(d => d.predicted_power)), 2)
    : "—"
  const trend = forecastData[0]?.trend ?? "—"
  const TrendIcon = trend === "increasing" ? TrendingUp : trend === "decreasing" ? TrendingDown : Minus
  const trendColor = trend === "increasing" ? "var(--red)" : trend === "decreasing" ? "#22c55e" : "var(--text-3)"

  return (
    <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between", marginBottom:"1.25rem", flexWrap:"wrap", gap:"1rem" }}>
        <div>
          <div style={{ display:"flex", alignItems:"center", gap:"0.55rem", marginBottom:"0.2rem" }}>
            <div style={{ width:"1.625rem", height:"1.625rem", borderRadius:"0.35rem",
              background:"rgba(59,130,246,0.1)", border:"1px solid rgba(59,130,246,0.2)",
              display:"flex", alignItems:"center", justifyContent:"center" }}>
              <Brain size={13} color="var(--blue)" />
            </div>
            <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.9rem" }}>
              Power Forecast
            </span>
          </div>
          <p style={{ fontSize:"0.68rem", color:"var(--text-3)" }}>Linear regression on last 14 days · auto-refreshes</p>
        </div>
        <div style={{ display:"flex", gap:"0.5rem", alignItems:"center", flexWrap:"wrap" }}>
          <Select value={meterId} onValueChange={setMeterId}>
            <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", width:"150px", fontSize:"0.78rem" }}>
              <SelectValue placeholder="Select meter" />
            </SelectTrigger>
            <SelectContent>
              {meters.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={days} onValueChange={setDays}>
            <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", width:"90px", fontSize:"0.78rem" }}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[["3","3 days"],["7","7 days"],["14","14 days"],["30","30 days"]].map(([v,l]) =>
                <SelectItem key={v} value={v}>{l}</SelectItem>)}
            </SelectContent>
          </Select>
          <button onClick={fetchForecast} disabled={loading} className="icon-btn" title="Refresh forecast">
            <RefreshCw size={13} style={{ animation: loading ? "spin 0.8s linear infinite" : "none" }} />
          </button>
        </div>
      </div>

      {/* Chart */}
      {loading ? (
        <div className="skeleton" style={{ height:"240px", borderRadius:"0.5rem" }} />
      ) : error ? (
        <div style={{ height:"240px", display:"flex", alignItems:"center", justifyContent:"center",
          flexDirection:"column", color:"var(--text-4)", gap:"0.5rem" }}>
          <p style={{ fontSize:"0.82rem" }}>Could not generate forecast</p>
          <p style={{ fontSize:"0.72rem", color:"var(--text-4)" }}>{error}</p>
        </div>
      ) : forecastData.length === 0 ? (
        <div style={{ height:"240px", display:"flex", alignItems:"center", justifyContent:"center", color:"var(--text-4)", fontSize:"0.82rem" }}>
          No forecast data available
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={forecastData} margin={{ top:4, right:4, left:-20, bottom:0 }}>
            <defs>
              <linearGradient id="fg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%"   stopColor="var(--blue)" stopOpacity={0.2} />
                <stop offset="100%" stopColor="var(--blue)" stopOpacity={0}   />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="var(--card-alt)" />
            <XAxis dataKey="date" stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
            <YAxis stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
            <Tooltip content={<DarkTooltip />} />
            <Area type="monotone" dataKey="predicted_power" name="kW" stroke="var(--blue)"
              strokeWidth={2.5} strokeDasharray="6 3" fill="url(#fg)" dot={{ fill:"var(--blue)", r:3, strokeWidth:0 }} />
          </AreaChart>
        </ResponsiveContainer>
      )}

      {/* Metrics */}
      {forecastData.length > 0 && (
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"0.625rem", marginTop:"1rem" }}>
          {[
            { label:"Trend",          value: trend,       color:trendColor, Icon:TrendIcon },
            { label:"Avg Confidence", value: `${avgConf}%`, color:"var(--text)",  Icon:null     },
            { label:"Peak Forecast",  value: `${peakKw} kW`, color:"var(--blue)", Icon:null  },
          ].map(m => (
            <div key={m.label} style={{ padding:"0.75rem 0.875rem", background:"var(--card-alt)",
              borderRadius:"0.5rem", border:"1px solid rgba(255,255,255,0.05)" }}>
              <div style={{ fontSize:"0.6rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:"0.3rem" }}>
                {m.label}
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:"0.35rem" }}>
                {m.Icon && <m.Icon size={13} color={m.color} />}
                <span style={{ fontFamily:"Inter,sans-serif", fontWeight:700, color:m.color,
                  fontSize:"0.875rem", textTransform:"capitalize" }}>{m.value}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
