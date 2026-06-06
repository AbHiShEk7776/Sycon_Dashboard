"use client"

import { useState, useEffect, useMemo } from "react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { BarChart3, Download, Filter, TrendingUp, Activity, DollarSign, Zap } from "lucide-react"
import {
  Line, LineChart, Bar, BarChart,
  CartesianGrid, XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart,
} from "recharts"
import DashboardLayout from "@/components/dashboard-layout"
import { useToast } from "@/hooks/use-toast"
import { useMeters } from "@/hooks/use-meter-data"
import { getAuthHeaders } from "@/hooks/use-auth-headers"

function DarkTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  return (
    <div style={{ background:"var(--card-bg)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"0.5rem", padding:"0.625rem 0.875rem", boxShadow:"0 8px 24px rgba(0,0,0,0.5)" }}>
      <p style={{ fontSize:"0.65rem", color:"var(--text-3)", marginBottom:"0.4rem" }}>{label}</p>
      {payload.map((p: any) => (
        <div key={p.dataKey} style={{ display:"flex", alignItems:"center", gap:"0.5rem", marginBottom:"0.2rem" }}>
          <div style={{ width:"7px", height:"7px", borderRadius:"50%", background:p.color }} />
          <span style={{ fontSize:"0.68rem", color:"var(--text-2)" }}>{p.name}:</span>
          <span style={{ fontSize:"0.68rem", fontWeight:600, color:"var(--text)", fontFamily:"DM Mono,monospace" }}>
            {typeof p.value === "number" ? p.value.toFixed(3) : p.value}
          </span>
        </div>
      ))}
    </div>
  )
}

export default function ReportsPage() {
  const [dateRange,       setDateRange]       = useState("30")
  const [selectedMeterId, setSelectedMeterId] = useState<string>("all")
  const [granularity,     setGranularity]     = useState("daily")
  const [consumptionData, setConsumptionData] = useState<any[]>([])
  const [comparisonData,  setComparisonData]  = useState<any[]>([])
  const [summaryData,     setSummaryData]     = useState<any>(null)
  const [loading,         setLoading]         = useState(true)
  const { toast } = useToast()
  const { meters } = useMeters()

  useEffect(() => { fetchAll() }, [selectedMeterId, granularity, dateRange])

  const fetchAll = async () => {
    setLoading(true)
    const mParam = selectedMeterId !== "all" ? `&meterId=${selectedMeterId}` : ""
    const hdrs   = { headers: getAuthHeaders() }
    try {
      const [c, comp, s] = await Promise.all([
        fetch(`/api/reports/consumption?period=${granularity}&days=${dateRange}${mParam}`, hdrs).then(r => r.json()),
        fetch(`/api/reports/comparison?period=${granularity}&days=${Math.min(14, parseInt(dateRange))}${mParam}`, hdrs).then(r => r.json()),
        fetch(`/api/reports/summary?days=${dateRange}${mParam}`, hdrs).then(r => r.json()),
      ])
      setConsumptionData(Array.isArray(c.data ?? c) ? (c.data ?? c) : [])
      setComparisonData(Array.isArray(comp.data ?? comp) ? (comp.data ?? comp) : [])
      setSummaryData(s.data ?? s)
    } catch {
      toast({ title:"Error", description:"Failed to load report data", variant:"destructive" })
    } finally { setLoading(false) }
  }

  const handleExportCSV = async () => {
    try {
      const mParam = selectedMeterId !== "all" ? selectedMeterId : (meters[0]?.id ?? "")
      if (!mParam) { toast({ title:"Select a meter first", variant:"destructive" }); return }
      const res  = await fetch(`/api/export/csv?meterId=${encodeURIComponent(mParam)}`, { headers: getAuthHeaders() })
      if (!res.ok) throw new Error("Export failed")
      const blob = await res.blob()
      const a    = document.createElement("a")
      a.href     = URL.createObjectURL(blob)
      a.download = `sycon_report_${new Date().toISOString().split("T")[0]}.csv`
      a.click(); URL.revokeObjectURL(a.href)
      toast({ title:"Export Complete", description:"CSV downloaded." })
    } catch { toast({ title:"Export Failed", variant:"destructive" }) }
  }

  const kpis = [
    { label:"Total Energy",    value: summaryData ? `${Number(summaryData.total_kwh ?? 0).toFixed(1)} kWh` : "—", icon:Activity,   color:"#3B82F6" },
    { label:"Total Cost",      value: summaryData ? `$${Number(summaryData.total_cost ?? 0).toFixed(2)}` : "—",    icon:DollarSign, color:"var(--green)" },
    { label:"Avg Power",       value: summaryData ? `${Number(summaryData.avg_power ?? 0).toFixed(2)} kW` : "—",   icon:TrendingUp, color:"var(--blue)" },
    { label:"Avg Power Factor",value: summaryData ? Number(summaryData.avg_power_factor ?? 0).toFixed(3) : "—",    icon:Zap,        color:"var(--purple)" },
    { label:"Peak Power",      value: summaryData ? `${Number(summaryData.peak_power ?? 0).toFixed(1)} kW` : "—",  icon:BarChart3,  color:"var(--red)" },
  ]

  const chartData = useMemo(() => [...consumptionData].reverse().map((r: any) => ({
    period: String(r.label ?? r.formatted_period ?? r.period ?? "").slice(0, 10),
    kw:     Number(r.avg_power  ?? 0),
    peak:   Number(r.peak_power ?? 0),
  })), [consumptionData])

  const compChart = useMemo(() => comparisonData.map((r: any) => ({
    period:   String(r.period ?? "").slice(0, 10),
    current:  Number(r.current_power  ?? 0),
    previous: Number(r.previous_power ?? 0),
  })), [comparisonData])

  if (loading) return (
    <DashboardLayout>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"center", height:"60vh" }}>
        <div className="loading-orb" />
      </div>
    </DashboardLayout>
  )

  return (
    <DashboardLayout>
      <div style={{ display:"flex", flexDirection:"column", gap:"1.75rem" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:"1rem" }}>
          <div>
            <p className="section-label" style={{ marginBottom:"0.3rem" }}>Analytics</p>
            <h1 style={{ fontFamily:"Inter,sans-serif", fontWeight:800, fontSize:"1.75rem", color:"var(--text)" }}>Reports & Analysis</h1>
          </div>
          <div style={{ display:"flex", gap:"0.75rem" }}>
            <button className="btn-ghost" onClick={handleExportCSV} style={{ fontSize:"0.8rem" }}>
              <Download size={14}/> CSV
            </button>
            <button className="btn-amber" onClick={() => toast({ title:"PDF generating…" })} style={{ fontSize:"0.8rem" }}>
              <Download size={14}/> PDF
            </button>
          </div>
        </div>

        {/* KPI cards */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"1rem" }}>
          {kpis.map(k => (
            <div key={k.label} className="kpi-card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.75rem" }}>
                <span style={{ fontSize:"0.62rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{k.label}</span>
                <div style={{ width:"1.75rem", height:"1.75rem", borderRadius:"0.4rem", background:`${k.color}12`, border:`1px solid ${k.color}22`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <k.icon size={12} color={k.color} />
                </div>
              </div>
              <div style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.4rem", color:"var(--text)" }}>{k.value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="sycon-card-i" style={{ padding:"1.25rem" }}>
          <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", marginBottom:"1rem" }}>
            <Filter size={14} color="#3B82F6" />
            <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>Report Filters</span>
          </div>
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(160px,1fr))", gap:"1rem" }}>
            {[
              { label:"Date Range",  value:dateRange,   set:setDateRange,   opts:[["7","Last 7 Days"],["30","Last 30 Days"],["90","Last 90 Days"]] },
              { label:"Granularity", value:granularity, set:setGranularity, opts:[["hourly","Hourly"],["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"]] },
            ].map(f => (
              <div key={f.label}>
                <label style={{ fontSize:"0.65rem", color:"var(--text-3)", display:"block", marginBottom:"0.35rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>{f.label}</label>
                <Select value={f.value} onValueChange={f.set}>
                  <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", fontSize:"0.82rem" }}><SelectValue /></SelectTrigger>
                  <SelectContent>{f.opts.map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            ))}
            <div>
              <label style={{ fontSize:"0.65rem", color:"var(--text-3)", display:"block", marginBottom:"0.35rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>Meter</label>
              <Select value={selectedMeterId} onValueChange={setSelectedMeterId}>
                <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", fontSize:"0.82rem" }}><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Meters</SelectItem>
                  {meters.map(m => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {/* Consumption chart */}
        <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
          <div style={{ marginBottom:"1.25rem" }}>
            <p style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)" }}>Power Consumption Trend</p>
            <p style={{ color:"var(--text-3)", fontSize:"0.7rem" }}>Average and peak active power over selected period</p>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <AreaChart data={chartData} margin={{ top:4, right:4, left:-20, bottom:0 }}>
              <defs>
                <linearGradient id="gAvg" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor="#3B82F6" stopOpacity={0.18} />
                  <stop offset="100%" stopColor="#3B82F6" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--card-alt)" />
              <XAxis dataKey="period" stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
              <YAxis stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
              <Tooltip content={<DarkTooltip />} />
              <Area type="monotone" dataKey="kw"   name="Avg kW"  stroke="#3B82F6" strokeWidth={2.5} fill="url(#gAvg)" dot={false} />
              <Line type="monotone" dataKey="peak" name="Peak kW" stroke="var(--red)" strokeWidth={1.5} dot={false} strokeDasharray="4 2" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Comparison chart */}
        <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
          <div style={{ marginBottom:"1.25rem" }}>
            <p style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)" }}>Period Comparison</p>
            <p style={{ color:"var(--text-3)", fontSize:"0.7rem" }}>Current vs previous period active power (kW)</p>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={compChart} margin={{ top:4, right:4, left:-20, bottom:0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--card-alt)" />
              <XAxis dataKey="period"   stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
              <YAxis stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:10 }} tickLine={false} />
              <Tooltip content={<DarkTooltip />} />
              <Bar dataKey="current"  name="Current Period"  fill="#3B82F6" radius={[3,3,0,0]} />
              <Bar dataKey="previous" name="Previous Period" fill="var(--blue)" radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Summary cards */}
        {summaryData && (
          <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(200px,1fr))", gap:"1rem" }}>
            {[
              { label:"Avg Voltage",    value:`${Number(summaryData.avg_voltage ?? 0).toFixed(1)} V`,       note: summaryData.voltage_stability },
              { label:"Avg Current",    value:`${Number(summaryData.avg_current ?? 0).toFixed(3)} A`,       note: "" },
              { label:"Avg THD",        value:`${Number(summaryData.avg_thd ?? 0).toFixed(2)} %`,           note: Number(summaryData.avg_thd) > 8 ? "High — check harmonics" : "Normal" },
              { label:"Efficiency",     value:`${Number(summaryData.power_factor_efficiency ?? 0).toFixed(1)} %`, note: summaryData.efficiency_rating },
              { label:"Total Bill Est.",value:`$${Number(summaryData.total_bill ?? 0).toFixed(2)}`,         note: `Energy + demand charge` },
            ].map(s => (
              <div key={s.label} className="sycon-card-i" style={{ padding:"1rem 1.125rem" }}>
                <div style={{ fontSize:"0.62rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em", marginBottom:"0.35rem" }}>{s.label}</div>
                <div style={{ fontFamily:"DM Mono,monospace", fontWeight:600, fontSize:"1.1rem", color:"var(--text)" }}>{s.value}</div>
                {s.note && <div style={{ fontSize:"0.68rem", color:"var(--text-3)", marginTop:"0.2rem" }}>{s.note}</div>}
              </div>
            ))}
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}
