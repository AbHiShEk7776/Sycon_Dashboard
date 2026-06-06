"use client"
import { fmt } from "@/lib/format"

import { useState, useMemo } from "react"
import { Input } from "@/components/ui/input"
import { Zap, Search, Activity, Gauge, RefreshCw, Wifi, Shield, Clock } from "lucide-react"
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts"
import DashboardLayout from "@/components/dashboard-layout"
import { useMeters, useLatestReading, useMeterReadings, avgVoltage, avgCurrent, pfColor, pfStatus } from "@/hooks/use-meter-data"
import { motion, AnimatePresence } from "framer-motion"

/* ── Sparkline ─────────────────────────────────────────────── */
function Spark({ data }: { data: { v: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top:1, right:0, left:0, bottom:1 }}>
        <defs>
          <linearGradient id="sg" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%"   stopColor="var(--blue)" stopOpacity={0.2} />
            <stop offset="100%" stopColor="var(--blue)" stopOpacity={0}   />
          </linearGradient>
        </defs>
        <Area type="monotone" dataKey="v" stroke="var(--blue)" strokeWidth={1.5} dot={false} fill="url(#sg)" />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/* ── Meter list row ─────────────────────────────────────────── */
function MeterRow({ meter, isSelected, onClick }: { meter: any; isSelected: boolean; onClick: () => void }) {
  const health = meter.health_status ?? "healthy"
  const healthColor = health === "healthy" ? "var(--green)" : health === "degraded" ? "var(--blue)" : "var(--red)"
  const statusOk    = meter.status === "active"

  const spark = useMemo(() =>
    Array.from({ length: 20 }, (_, i) => ({ v: Math.sin(i / 3) * 15 + 55 + Math.random() * 8 })), [])

  return (
    <div
      onClick={onClick}
      style={{
        display:"flex", alignItems:"center", gap:"0.875rem", padding:"0.75rem 1rem",
        borderRadius:"0.625rem", cursor:"pointer", marginBottom:"0.3rem",
        background: isSelected ? "rgba(59,130,246,0.07)" : "var(--card-alt)",
        border:`1px solid ${isSelected ? "rgba(59,130,246,0.3)" : "var(--border-c)"}`,
        transition:"all 0.15s ease",
      }}
    >
      {/* Status dot */}
      <div style={{ width:"6px", height:"6px", borderRadius:"50%", flexShrink:0, background: statusOk ? "var(--green)" : "var(--text-3)" }}
        className={statusOk ? "pulse-dot" : ""} />

      {/* Icon */}
      <div style={{ width:"2rem", height:"2rem", borderRadius:"0.4rem", flexShrink:0,
        background: isSelected ? "rgba(59,130,246,0.15)" : "rgba(59,130,246,0.07)",
        border:`1px solid rgba(59,130,246,${isSelected ? "0.3" : "0.15"})`,
        display:"flex", alignItems:"center", justifyContent:"center" }}>
        <Zap size={13} color="var(--blue)" />
      </div>

      {/* Name + location */}
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ fontSize:"0.82rem", fontWeight:600, color: isSelected ? "var(--blue)" : "var(--text)",
          overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{meter.name}</div>
        <div style={{ fontSize:"0.65rem", color:"var(--text-4)", marginTop:"1px",
          overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
          {meter.location ?? "—"} {meter.panel ? `· ${meter.panel}` : ""}
        </div>
      </div>

      {/* Mini sparkline */}
      <div style={{ width:"56px", height:"28px", flexShrink:0 }}>
        <Spark data={spark} />
      </div>

      {/* Health badge */}
      <div style={{ display:"flex", alignItems:"center", gap:"0.25rem", padding:"0.15rem 0.5rem",
        borderRadius:"999px", background:`${healthColor}10`, border:`1px solid ${healthColor}25`, flexShrink:0 }}>
        <div style={{ width:"4px", height:"4px", borderRadius:"50%", background:healthColor }} />
        <span style={{ fontSize:"0.6rem", fontWeight:600, color:healthColor, textTransform:"capitalize" }}>
          {health}
        </span>
      </div>
    </div>
  )
}

/* ── Detail metric box ──────────────────────────────────────── */
function MetricBox({ label, value, color = "var(--text)", mono = true }: { label:string; value:string; color?:string; mono?:boolean }) {
  return (
    <div style={{ padding:"0.75rem 0.875rem", background:"var(--card-alt)",
      borderRadius:"0.5rem", border:"1px solid rgba(255,255,255,0.05)" }}>
      <div style={{ fontSize:"0.6rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.08em", marginBottom:"0.3rem" }}>{label}</div>
      <div style={{ fontFamily: mono ? "DM Mono,monospace" : "Inter,sans-serif",
        fontSize:"0.85rem", fontWeight:600, color }}>{value}</div>
    </div>
  )
}

/* ── Historical reading row ─────────────────────────────────── */
function ReadingRow({ r, i }: { r:any; i:number }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
      padding:"0.5rem 0.75rem", borderRadius:"0.4rem",
      background: i % 2 === 0 ? "var(--card-alt)" : "transparent" }}>
      <span style={{ fontSize:"0.68rem", color:"var(--text-3)", fontFamily:"DM Mono,monospace" }}>
        {r.ts ? new Date(r.ts).toLocaleString() : "—"}
      </span>
      <div style={{ display:"flex", gap:"1.25rem" }}>
        <span style={{ fontSize:"0.68rem", color:"var(--blue)", fontFamily:"DM Mono,monospace" }}>
          {fmt(r.kw_total, 2)} kW
        </span>
        <span style={{ fontSize:"0.68rem", color:"var(--text-3)", fontFamily:"DM Mono,monospace" }}>
          PF {fmt(r.pf_total, 3)}
        </span>
        <span style={{ fontSize:"0.68rem", color:"var(--text-4)", fontFamily:"DM Mono,monospace" }}>
          {fmt(r.v_rn, 0)}V
        </span>
      </div>
    </div>
  )
}

/* ── Main page ──────────────────────────────────────────────── */
export default function MetersPage() {
  const [selectedMeter, setSelectedMeter] = useState<any>(null)
  const [searchTerm,    setSearchTerm]    = useState("")
  const [activeTab,     setActiveTab]     = useState<"live"|"history"|"health">("live")

  const { meters, loading: metersLoading, refetch } = useMeters()
  const { reading: lr, loading: lrLoading }          = useLatestReading(selectedMeter?.id ?? null)
  const { readings: history, loading: histLoading }  = useMeterReadings(selectedMeter?.id ?? null, { limit: 30, period: "raw" })

  const filtered = useMemo(() =>
    meters.filter(m =>
      (m.name ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.id   ?? "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (m.location ?? "").toLowerCase().includes(searchTerm.toLowerCase())
    ), [meters, searchTerm])

  /* Org groups */
  const groups = useMemo(() => {
    const map = new Map<string, any[]>()
    filtered.forEach(m => {
      const k = m.org_name ?? m.organization_id ?? "Unknown"
      if (!map.has(k)) map.set(k, [])
      map.get(k)!.push(m)
    })
    return map
  }, [filtered])

  /* Chart data from historical readings */
  const histChart = useMemo(() =>
    [...history].reverse().map((r: any) => ({
      t:  r.ts ? new Date(r.ts).toLocaleTimeString("en-GB", { hour:"2-digit", minute:"2-digit" }) : "",
      kw: Number(r.kw_total ?? 0),
      pf: Number(r.pf_total ?? 0),
    })), [history])

  const lrAvgV  = lr ? avgVoltage(lr) : 0
  const lrAvgI  = lr ? avgCurrent(lr) : 0
  const lrPF    = lr?.pf_total ?? 0
  const lrPFCol = pfColor(lrPF)

  return (
    <DashboardLayout>
      <div style={{ display:"flex", flexDirection:"column", gap:"1.75rem" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:"1rem" }}>
          <motion.div initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
            <p className="section-label" style={{ marginBottom:"0.3rem" }}>Infrastructure</p>
            <h1 style={{ fontFamily:"Inter,sans-serif", fontWeight:800, fontSize:"1.75rem", color:"var(--text)" }}>Meter Management</h1>
            <p style={{ color:"var(--text-3)", fontSize:"0.75rem", marginTop:"0.3rem" }}>
              {meters.length} meters across {groups.size} organisation{groups.size !== 1 ? "s" : ""}
            </p>
          </motion.div>
          <button className="btn-ghost" onClick={refetch} style={{ fontSize:"0.75rem" }}>
            <RefreshCw size={13} /> Refresh
          </button>
        </div>

        {/* ── Two-column layout ── */}
        <div style={{ display:"grid", gridTemplateColumns:"380px 1fr", gap:"1.25rem", alignItems:"start" }}>

          {/* ── LEFT: Meter list ── */}
          <div className="sycon-card-i" style={{ padding:"1.25rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", marginBottom:"1rem" }}>
              <Activity size={15} color="var(--blue)" />
              <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>
                Available Meters
              </span>
              {!metersLoading && (
                <span style={{ marginLeft:"auto", fontSize:"0.65rem", color:"var(--text-4)" }}>
                  {filtered.length} shown
                </span>
              )}
            </div>

            {/* Search */}
            <div style={{ position:"relative", marginBottom:"1rem" }}>
              <Search size={13} style={{ position:"absolute", left:"0.75rem", top:"50%", transform:"translateY(-50%)", color:"var(--text-4)", pointerEvents:"none" }} />
              <input className="search-input" style={{ width:"100%", paddingLeft:"2.1rem" }}
                placeholder="Search by name, ID, location…"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
            </div>

            {/* List */}
            <div style={{ maxHeight:"600px", overflowY:"auto", paddingRight:"2px", overflowX:"hidden" }}>
              {metersLoading ? (
                <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem" }}>
                  {[1,2,3,4,5,6].map(i => (
                    <div key={i} className="skeleton" style={{ height:"58px", borderRadius:"0.625rem" }} />
                  ))}
                </div>
              ) : filtered.length === 0 ? (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ textAlign:"center", padding:"3rem", color:"var(--text-4)" }}>
                  <Zap size={28} style={{ margin:"0 auto 0.75rem", opacity:0.2 }} />
                  <p style={{ fontSize:"0.825rem" }}>{searchTerm ? "No meters match your search" : "No meters found"}</p>
                </motion.div>
              ) : (
                <motion.div layout>
                  <AnimatePresence>
                    {Array.from(groups.entries()).map(([orgName, orgMeters]) => (
                      <motion.div layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} key={orgName} style={{ marginBottom:"0.75rem" }}>
                        <div style={{ fontSize:"0.6rem", fontWeight:600, color:"var(--text-4)", textTransform:"uppercase",
                          letterSpacing:"0.12em", padding:"0 0.25rem", marginBottom:"0.4rem" }}>
                          {orgName}
                        </div>
                        {orgMeters.map(m => (
                          <motion.div layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} key={m.id}>
                            <MeterRow meter={m}
                              isSelected={selectedMeter?.id === m.id}
                              onClick={() => { setSelectedMeter(m); setActiveTab("live") }} />
                          </motion.div>
                        ))}
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </div>

          {/* ── RIGHT: Detail panel ── */}
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            {!selectedMeter ? (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} style={{ display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center",
                minHeight:"400px", color:"var(--text-4)" }}>
                <div style={{ width:"3.5rem", height:"3.5rem", borderRadius:"50%", background:"rgba(59,130,246,0.06)",
                  border:"1px solid rgba(59,130,246,0.12)", display:"flex", alignItems:"center", justifyContent:"center", marginBottom:"1rem" }}>
                  <Gauge size={22} color="rgba(59,130,246,0.3)" />
                </div>
                <p style={{ fontSize:"0.875rem", fontWeight:500 }}>Select a meter to view details</p>
                <p style={{ fontSize:"0.72rem", color:"var(--text-4)", marginTop:"0.35rem" }}>
                  Click any meter from the list
                </p>
              </motion.div>
            ) : (
              <>
                {/* Detail header */}
                <div style={{ display:"flex", alignItems:"flex-start", justifyContent:"space-between",
                  marginBottom:"1.375rem", flexWrap:"wrap", gap:"0.75rem" }}>
                  <div>
                    <div style={{ display:"flex", alignItems:"center", gap:"0.6rem" }}>
                      <div style={{ width:"2rem", height:"2rem", borderRadius:"0.45rem",
                        background:"rgba(59,130,246,0.12)", border:"1px solid rgba(59,130,246,0.25)",
                        display:"flex", alignItems:"center", justifyContent:"center" }}>
                        <Zap size={14} color="var(--blue)" />
                      </div>
                      <div>
                        <p style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.05rem", color:"var(--text)" }}>
                          {selectedMeter.name}
                        </p>
                        <p style={{ fontSize:"0.68rem", color:"var(--text-4)", marginTop:"1px" }}>
                          {selectedMeter.location ?? "—"} · {selectedMeter.panel ?? "—"} · {selectedMeter.phases ?? 3}φ
                        </p>
                      </div>
                    </div>
                  </div>
                  <div style={{ display:"flex", gap:"0.5rem", flexWrap:"wrap" }}>
                    <span className={selectedMeter.status === "active" ? "badge-active" : "badge-warning"} style={{ textTransform:"capitalize" }}>
                      {selectedMeter.status ?? "active"}
                    </span>
                    <span style={{ fontSize:"0.65rem", color:"var(--text-3)", fontFamily:"DM Mono,monospace",
                      padding:"0.15rem 0.5rem", background:"var(--card-alt)", borderRadius:"999px",
                      border:"1px solid rgba(255,255,255,0.07)" }}>
                      {selectedMeter.id}
                    </span>
                  </div>
                </div>

                {/* Tab buttons */}
                <div style={{ display:"flex", gap:"0.35rem", marginBottom:"1.375rem" }}>
                  {(["live","history","health"] as const).map(tab => (
                    <button key={tab} onClick={() => setActiveTab(tab)} style={{
                      padding:"0.375rem 0.875rem", borderRadius:"999px",
                      fontSize:"0.75rem", fontWeight:500, cursor:"pointer", transition:"all .15s",
                      background: activeTab === tab ? "var(--blue)" : "var(--card-alt)",
                      color:      activeTab === tab ? "var(--text)"  : "var(--text-3)",
                      border:     `1px solid ${activeTab === tab ? "var(--blue)" : "var(--border-c)"}`,
                      textTransform:"capitalize",
                    }}>
                      {tab === "live" ? "Live Reading" : tab === "history" ? "Historical" : "Health"}
                    </button>
                  ))}
                </div>

                {/* ── LIVE tab ── */}
                {activeTab === "live" && (
                  lrLoading ? (
                    <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:"0.75rem" }}>
                      {[1,2,3,4,5,6,7,8].map(i => <div key={i} className="skeleton" style={{ height:"64px", borderRadius:"0.5rem" }} />)}
                    </div>
                  ) : lr ? (
                    <>
                      <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", marginBottom:"1rem" }}>
                        <div style={{ width:"5px", height:"5px", borderRadius:"50%", background:"var(--green)" }} className="pulse-dot" />
                        <span style={{ fontSize:"0.68rem", color:"var(--green)", fontWeight:600 }}>Live</span>
                        <span style={{ fontSize:"0.65rem", color:"var(--text-4)", marginLeft:"auto", fontFamily:"DM Mono,monospace" }}>
                          {lr.ts ? new Date(lr.ts).toLocaleString() : "—"}
                        </span>
                      </div>
                      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(130px,1fr))", gap:"0.75rem" }}>
                        <MetricBox label="Active Power"   value={`${fmt(lr.kw_total, 3)} kW`}   color="var(--blue)" />
                        <MetricBox label="Apparent Power" value={`${fmt(lr.kva_total, 3)} kVA`} />
                        <MetricBox label="Reactive Power" value={`${fmt(lr.kvar_total, 3)} kVAR`} />
                        <MetricBox label="Power Factor"   value={fmt(lrPF, 4)} color={lrPFCol} />
                        <MetricBox label="Voltage R-N"    value={`${fmt(lr.v_rn, 2)} V`} />
                        <MetricBox label="Voltage Y-N"    value={`${fmt(lr.v_yn, 2)} V`} />
                        <MetricBox label="Voltage B-N"    value={`${fmt(lr.v_bn, 2)} V`} />
                        <MetricBox label="Current R"      value={`${fmt(lr.i_r, 4)} A`} />
                        <MetricBox label="Current Y"      value={`${fmt(lr.i_y, 4)} A`} />
                        <MetricBox label="Current B"      value={`${fmt(lr.i_b, 4)} A`} />
                        <MetricBox label="Voltage R-Y"    value={`${fmt(lr.v_ry, 2)} V`} />
                        <MetricBox label="Voltage Y-B"    value={`${fmt(lr.v_yb, 2)} V`} />
                      </div>
                      <div style={{ marginTop:"1rem", padding:"0.875rem", background:"var(--card-alt)",
                        borderRadius:"0.625rem", border:"1px solid rgba(255,255,255,0.05)",
                        display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:"0.75rem", textAlign:"center" }}>
                        <div>
                          <div style={{ fontSize:"0.6rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.08em" }}>Avg Voltage</div>
                          <div style={{ fontFamily:"DM Mono,monospace", fontWeight:600, color:"var(--text)", marginTop:"0.2rem" }}>{fmt(lrAvgV, 2)} V</div>
                        </div>
                        <div>
                          <div style={{ fontSize:"0.6rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.08em" }}>Avg Current</div>
                          <div style={{ fontFamily:"DM Mono,monospace", fontWeight:600, color:"var(--text)", marginTop:"0.2rem" }}>{fmt(lrAvgI, 3)} A</div>
                        </div>
                        <div>
                          <div style={{ fontSize:"0.6rem", color:"var(--text-4)", textTransform:"uppercase", letterSpacing:"0.08em" }}>PF Status</div>
                          <div style={{ fontFamily:"Inter,sans-serif", fontWeight:700, color:lrPFCol, marginTop:"0.2rem" }}>{pfStatus(lrPF)}</div>
                        </div>
                      </div>
                    </>
                  ) : (
                    <div style={{ textAlign:"center", padding:"2rem", color:"var(--text-4)", fontSize:"0.85rem" }}>No reading found for this meter</div>
                  )
                )}

                {/* ── HISTORY tab ── */}
                {activeTab === "history" && (
                  histLoading ? (
                    <div className="skeleton" style={{ height:"260px", borderRadius:"0.625rem" }} />
                  ) : histChart.length > 0 ? (
                    <>
                      <div style={{ marginBottom:"0.875rem" }}>
                        <p style={{ fontSize:"0.78rem", fontWeight:500, color:"var(--text)" }}>Active Power — Last 30 readings</p>
                      </div>
                      <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={histChart} margin={{ top:4, right:4, left:-24, bottom:0 }}>
                          <defs>
                            <linearGradient id="hg" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%"   stopColor="var(--blue)" stopOpacity={0.2} />
                              <stop offset="100%" stopColor="var(--blue)" stopOpacity={0}   />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="t" stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:9 }} tickLine={false} interval={4} />
                          <YAxis stroke="transparent" tick={{ fill:"var(--text-4)", fontSize:9 }} tickLine={false} />
                          <Tooltip
                            contentStyle={{ background:"var(--card-bg)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:"0.5rem" }}
                            labelStyle={{ color:"var(--text-3)", fontSize:"0.65rem" }}
                            itemStyle={{ color:"var(--blue)", fontSize:"0.7rem" }}
                          />
                          <Area type="monotone" dataKey="kw" name="kW" stroke="var(--blue)" strokeWidth={2} fill="url(#hg)" dot={false} />
                        </AreaChart>
                      </ResponsiveContainer>
                      <div style={{ marginTop:"1rem", maxHeight:"200px", overflowY:"auto" }}>
                        {history.map((r: any, i: number) => <ReadingRow key={i} r={r} i={i} />)}
                      </div>
                    </>
                  ) : (
                    <div style={{ textAlign:"center", padding:"2rem", color:"var(--text-4)", fontSize:"0.85rem" }}>No historical readings</div>
                  )
                )}

                {/* ── HEALTH tab ── */}
                {activeTab === "health" && (
                  <div style={{ display:"flex", flexDirection:"column", gap:"0.75rem" }}>
                    {[
                      { label:"Health Status",          value: selectedMeter.health_status ?? "—",            color: selectedMeter.health_status === "healthy" ? "var(--green)" : selectedMeter.health_status === "degraded" ? "var(--blue)" : "var(--red)", icon:Shield },
                      { label:"Data Quality Score",     value: selectedMeter.data_quality_score != null ? `${selectedMeter.data_quality_score}%` : "—", icon:Activity },
                      { label:"Uptime (30d)",           value: selectedMeter.uptime_percent != null ? `${fmt(selectedMeter.uptime_percent, 2)}%` : "—", icon:Wifi },
                      { label:"Signal Strength",        value: selectedMeter.signal_strength_dbm != null ? `${selectedMeter.signal_strength_dbm} dBm` : "—", icon:Wifi },
                      { label:"Last Communication",     value: selectedMeter.last_communication ? new Date(selectedMeter.last_communication).toLocaleString() : "—", icon:Clock },
                      { label:"Rated Current",          value: selectedMeter.rated_current ? `${selectedMeter.rated_current} A` : "—", icon:Zap },
                      { label:"Rated Voltage",          value: selectedMeter.rated_voltage ? `${selectedMeter.rated_voltage} V` : "—", icon:Zap },
                      { label:"CT Ratio",               value: selectedMeter.ct_ratio ?? "—", icon:Activity },
                      { label:"Org",                    value: selectedMeter.org_name ?? selectedMeter.organization_id ?? "—", icon:Shield },
                      { label:"Installed",              value: selectedMeter.installation_date ? new Date(selectedMeter.installation_date).toLocaleDateString() : "—", icon:Clock },
                    ].map(f => (
                      <div key={f.label} style={{ display:"flex", alignItems:"center", justifyContent:"space-between",
                        padding:"0.625rem 0.875rem", background:"var(--card-alt)",
                        borderRadius:"0.5rem", border:"1px solid rgba(255,255,255,0.05)" }}>
                        <div style={{ display:"flex", alignItems:"center", gap:"0.5rem" }}>
                          <f.icon size={13} color="var(--text-4)" />
                          <span style={{ fontSize:"0.75rem", color:"var(--text-3)" }}>{f.label}</span>
                        </div>
                        <span style={{ fontSize:"0.75rem", fontFamily:"DM Mono,monospace",
                          fontWeight:500, color: f.color ?? "var(--text-2)" }}>{f.value}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
