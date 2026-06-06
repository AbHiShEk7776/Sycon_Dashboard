"use client"

import { useEffect, useState, useMemo } from "react"
import { fmt } from "@/lib/format"
import { Zap, Activity, Gauge, TrendingUp, Bell, RefreshCw, AlertTriangle, CheckCircle, Clock } from "lucide-react"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip } from "recharts"
import DashboardLayout from "@/components/dashboard-layout"
import { KpiCard }         from "@/components/kpi-card"
import { RealTimeMonitor } from "@/components/real-time-monitor"
import { getAuthHeaders }  from "@/hooks/use-auth-headers"
import { useDashboardStats, useAlerts, pfColor, pfStatus } from "@/hooks/use-meter-data"
import { motion } from "framer-motion"
import Spline from "@splinetool/react-spline"

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:"var(--card-bg)", border:"1px solid var(--border-c)", borderRadius:"0.5rem", padding:"0.625rem 0.875rem", boxShadow:"0 4px 16px rgba(0,0,0,0.1)" }}>
      <p style={{ fontSize:"0.68rem", color:"var(--text-4)", marginBottom:"0.375rem" }}>{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display:"flex", alignItems:"center", gap:"0.4rem" }}>
          <div style={{ width:"6px", height:"6px", borderRadius:"50%", background:p.color }} />
          <span style={{ fontSize:"0.72rem", color:"var(--text-2)" }}>{p.name}:</span>
          <span style={{ fontSize:"0.72rem", fontWeight:600, color:"var(--text)", fontFamily:"DM Mono,monospace" }}>
            {typeof p.value === "number" ? p.value.toFixed(2) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

function SectionHead({ label, title, sub, right }: { label: string; title: string; sub?: string; right?: React.ReactNode }) {
  return (
    <div style={{ display:"flex", alignItems:"flex-end", justifyContent:"space-between", marginBottom:"1.125rem" }}>
      <div>
        <p className="section-label" style={{ marginBottom:"0.2rem" }}>{label}</p>
        <h2 style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.05rem", color:"var(--text)", letterSpacing:"-0.01em" }}>{title}</h2>
        {sub && <p style={{ fontSize:"0.72rem", color:"var(--text-4)", marginTop:"0.125rem" }}>{sub}</p>}
      </div>
      {right}
    </div>
  )
}

export default function DashboardPage() {
  const { stats, loading, refetch } = useDashboardStats()
  const { alerts, summary }         = useAlerts({ limit: 6 })
  const [summaryData, setSummaryData] = useState<any>(null)

  useEffect(() => {
    fetch("/api/reports/summary?days=30", { headers: getAuthHeaders() })
      .then(r => r.json()).then(d => setSummaryData(d.data ?? d)).catch(() => {})
  }, [])

  /* Chart data */
  const chartData = useMemo(() =>
    (stats?.historicalData ?? []).map((h: any) => ({
      hour:    String(h.hour ?? "").slice(11, 16),
      kw:      Number(h.avg_power  ?? 0),
      energy:  Number(h.total_energy ?? 0),
      pf:      Number(h.avg_pf ?? 0),
    })), [stats])

  const totalKw    = fmt(stats?.totalActivePower, 1)
  const totalKwh   = fmt(stats?.totalEnergy24h,   1)
  const avgPF      = fmt(stats?.avgPowerFactor,    3)
  const meterCnt   = stats?.meterCount ?? 0
  const alarmCnt   = stats?.activeAlarms ?? 0

  const kpis = [
    { label:"Active Power",   value:totalKw,  unit:"kW",  icon:Zap,       iconColor:"var(--blue)",  iconBg:"var(--blue-pale)" },
    { label:"Energy (24 h)",  value:totalKwh, unit:"kWh", icon:Activity,  iconColor:"#0D9488", iconBg:"#F0FDFA" },
    { label:"Avg Power Factor",value:avgPF,              icon:Gauge,     iconColor:"#7C3AED", iconBg:"#EDE9FE" },
    { label:"Active Meters",  value:meterCnt,            icon:TrendingUp,iconColor:"#D97706", iconBg:"#FEF3C7" },
    { label:"Open Alarms",    value:alarmCnt,            icon:Bell,      iconColor: alarmCnt>0?"var(--red)":"var(--green)", iconBg: alarmCnt>0?"#FEE2E2":"#DCFCE7" },
  ]

  return (
    <DashboardLayout>
      <motion.div 
        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
        style={{ display:"flex", flexDirection:"column", gap:"1.75rem" }}
      >

        {/* Page header with 3D Spline */}
        <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", flexWrap:"wrap", gap:"0.75rem", background:"var(--card-bg)", padding:"1.5rem", borderRadius:"1rem", border:"1px solid var(--border-c)", boxShadow:"0 4px 20px rgba(0,0,0,0.03)", position:"relative", overflow:"hidden" }}>
          
          {/* Spline Background */}
          <div style={{ position:"absolute", right:"-100px", top:"-100px", width:"400px", height:"400px", opacity:0.6, pointerEvents:"none" }}>
            <Spline scene="https://prod.spline.design/6Wq1Q7YGyM-iab9i/scene.splinecode" />
          </div>

          <div style={{ position:"relative", zIndex:1 }}>
            <motion.p initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} className="section-label" style={{ marginBottom:"0.2rem" }}>Overview</motion.p>
            <motion.h1 initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }} transition={{ delay: 0.1 }} style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.75rem", color:"var(--text)", letterSpacing:"-0.02em" }}>Energy Dashboard</motion.h1>
          </div>
          <motion.button initial={{ opacity:0, scale:0.9 }} animate={{ opacity:1, scale:1 }} transition={{ delay: 0.2 }} className="btn-ghost" onClick={refetch} style={{ fontSize:"0.78rem", position:"relative", zIndex:1, background:"var(--bg)", border:"1px solid var(--border-c)" }}>
            <RefreshCw size={13} /> Refresh
          </motion.button>
        </div>

        {/* KPI row */}
        <motion.div 
          initial="hidden" animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: { opacity: 1, transition: { staggerChildren: 0.08 } }
          }}
          style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"1rem" }}
        >
          {kpis.map(k => (
            <motion.div key={k.label} variants={{ hidden: { opacity: 0, y: 15 }, visible: { opacity: 1, y: 0 } }} whileHover={{ y: -3, scale: 1.01, boxShadow: "0 8px 30px rgba(0,0,0,0.06)" }} style={{ transition: "box-shadow 0.2s" }}>
              <KpiCard loading={loading}
                label={k.label} value={k.value} unit={k.unit}
                icon={k.icon} iconColor={k.iconColor} iconBg={k.iconBg} />
            </motion.div>
          ))}
        </motion.div>

        {/* Two-column: chart + alerts */}
        <div style={{ display:"grid", gridTemplateColumns:"1fr 340px", gap:"1.25rem", alignItems:"start" }}>

          {/* Area chart */}
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <SectionHead label="Trend" title="24-hour Power Profile" sub="Average active power by hour" />
            {loading ? (
              <div className="skeleton" style={{ height:"220px", borderRadius:"0.375rem" }} />
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <AreaChart data={chartData} margin={{ top:4, right:4, left:-20, bottom:0 }}>
                  <defs>
                    <linearGradient id="gkw" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%"   stopColor="var(--blue)" stopOpacity={0.15} />
                      <stop offset="100%" stopColor="var(--blue)" stopOpacity={0}    />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--divider)" />
                  <XAxis dataKey="hour" tick={{ fontSize:10, fill:"var(--text-4)" }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize:10, fill:"var(--text-4)" }} tickLine={false} axisLine={false} />
                  <Tooltip content={<ChartTooltip />} />
                  <Area type="monotone" dataKey="kw" name="kW" stroke="var(--blue)" strokeWidth={2} fill="url(#gkw)" dot={false} />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ height:220, display:"flex", alignItems:"center", justifyContent:"center", color:"var(--text-4)", fontSize:"0.825rem" }}>No data yet</div>
            )}
          </div>

          {/* Alerts summary */}
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <SectionHead label="Monitoring" title="Active Alarms" />

            {/* Severity pills */}
            <div style={{ display:"flex", gap:"0.5rem", marginBottom:"1.125rem", flexWrap:"wrap" }}>
              {[
                { l:"Critical", v:summary.critical, bg:"#FEE2E2", color:"#B91C1C", border:"#FECACA" },
                { l:"Warning",  v:summary.warning,  bg:"#FEF3C7", color:"#B45309", border:"#FDE68A" },
                { l:"Info",     v:summary.info,      bg:"#DBEAFE", color:"#1D4ED8", border:"#BFDBFE" },
              ].map(s => (
                <span key={s.l} style={{ display:"inline-flex", alignItems:"center", gap:"0.3rem", padding:"0.25rem 0.625rem", borderRadius:"0.375rem", fontSize:"0.7rem", fontWeight:600, background:s.bg, color:s.color, border:`1px solid ${s.border}` }}>
                  {s.v} {s.l}
                </span>
              ))}
            </div>

            <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem" }}>
              {alerts.slice(0,5).map((a: any) => {
                const critical = a.severity === "critical"
                const warning  = a.severity === "warning"
                const icoColor = critical ? "#DC2626" : warning ? "#D97706" : "var(--blue)"
                return (
                  <div key={a.id} style={{ display:"flex", gap:"0.625rem", alignItems:"flex-start", padding:"0.625rem 0.75rem", borderRadius:"0.375rem", background:"var(--card-alt)", border:"1px solid var(--border-c)" }}>
                    <AlertTriangle size={13} color={icoColor} style={{ flexShrink:0, marginTop:"1px" }} />
                    <div style={{ flex:1, minWidth:0 }}>
                      <div style={{ fontSize:"0.75rem", fontWeight:600, color:"var(--text)", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                        {(a.alarm_type ?? "").replace(/_/g," ").replace(/\b\w/g,(c:string)=>c.toUpperCase())}
                      </div>
                      <div style={{ fontSize:"0.65rem", color:"var(--text-4)", marginTop:"1px" }}>{a.meter_name ?? a.meter_id}</div>
                    </div>
                    <span style={{ fontSize:"0.6rem", color:"var(--text-4)", flexShrink:0 }}>
                      {a.ts ? new Date(a.ts).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}) : ""}
                    </span>
                  </div>
                )
              })}
              {alerts.length === 0 && !loading && (
                <div style={{ textAlign:"center", padding:"1.5rem", color:"var(--text-4)" }}>
                  <CheckCircle size={22} style={{ margin:"0 auto 0.5rem", opacity:0.3 }} />
                  <p style={{ fontSize:"0.78rem" }}>No active alarms</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Meter grid */}
        <div>
          <SectionHead label="Infrastructure" title="Live Meter Readings" sub="Updates every 60 seconds"
            right={<span style={{ fontSize:"0.68rem", color:"var(--text-4)" }}>{meterCnt} meters</span>} />
          <RealTimeMonitor />
        </div>

        {/* 30-day summary strip */}
        {summaryData && (
          <motion.div initial={{ opacity:0, y:20 }} animate={{ opacity:1, y:0 }} transition={{ delay: 0.3 }} className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <SectionHead label="Period" title="30-day Summary" />
            <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(140px,1fr))", gap:"0.875rem" }}>
              {[
                { l:"Total kWh",    v:fmt(summaryData.total_kwh, 1, " kWh") },
                { l:"Est. Cost",    v:`$${fmt(summaryData.total_cost, 2)}`   },
                { l:"Peak Power",   v:fmt(summaryData.peak_power, 1, " kW")  },
                { l:"Avg PF",       v:fmt(summaryData.avg_power_factor, 3)   },
                { l:"Avg Voltage",  v:fmt(summaryData.avg_voltage, 1, " V")  },
                { l:"Avg THD",      v:fmt(summaryData.avg_thd, 2, " %")      },
              ].map((s, i) => (
                <motion.div key={s.l} initial={{ opacity:0, scale:0.95 }} animate={{ opacity:1, scale:1 }} transition={{ delay: 0.4 + (i * 0.05) }} whileHover={{ scale: 1.02 }} style={{ padding:"0.75rem", background:"var(--card-alt)", borderRadius:"0.5rem", border:"1px solid var(--border-c)" }}>
                  <div style={{ fontSize:"0.62rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:"0.3rem" }}>{s.l}</div>
                  <div style={{ fontFamily:"DM Mono,monospace", fontWeight:500, fontSize:"0.9rem", color:"var(--text)" }}>{s.v}</div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

      </motion.div>
    </DashboardLayout>
  )
}
