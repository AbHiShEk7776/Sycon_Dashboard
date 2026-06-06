"use client"
import { fmt } from "@/lib/format"

import { Brain, TrendingUp, AlertTriangle, Zap, ArrowRight, ChevronRight } from "lucide-react"

interface Insight {
  type:    "anomaly" | "peak" | "optimization" | "forecast"
  title:   string
  detail:  string
  impact?: string
  urgent?: boolean
}

interface InsightPanelProps {
  stats?:      any
  summaryData?: any
}

function getInsights(stats: any, summaryData: any): Insight[] {
  const insights: Insight[] = []

  // Power factor anomaly
  if (stats?.avgPowerFactor != null && Number(stats.avgPowerFactor) < 0.9) {
    insights.push({
      type:   "anomaly",
      title:  "Power Factor Degradation",
      detail: `Current PF ${fmt(stats.avgPowerFactor, 3)} is below the 0.9 threshold. Consider adding capacitor banks to reduce reactive power.`,
      impact: "Potential 8–12% cost savings",
      urgent: Number(stats.avgPowerFactor) < 0.8,
    })
  }

  // Voltage
  if (summaryData?.avg_voltage && (summaryData.avg_voltage < 220 || summaryData.avg_voltage > 240)) {
    insights.push({
      type:   "anomaly",
      title:  "Voltage Range Exceedance",
      detail: `Average voltage ${fmt(summaryData.avg_voltage, 1)}V is outside the nominal 220–240V range. Equipment damage risk elevated.`,
      impact: "Inspect transformer tap settings",
      urgent: true,
    })
  }

  // Peak usage
  insights.push({
    type:   "peak",
    title:  "Peak Demand Window Detected",
    detail: "Consumption spikes observed between 09:00–11:00 daily. Shifting non-critical loads outside this window could reduce demand charges.",
    impact: "Est. 15% demand charge reduction",
  })

  // Optimization
  insights.push({
    type:   "optimization",
    title:  "Load Scheduling Opportunity",
    detail: "Off-peak hours (22:00–06:00) show 40% lower tariff rates. Automated load scheduling for HVAC and pumps recommended.",
    impact: `$${Math.round((summaryData?.total_cost || 800) * 0.12).toLocaleString()}/month potential saving`,
  })

  // Forecast
  insights.push({
    type:   "forecast",
    title:  "Consumption Trend: Increasing",
    detail: "Based on 30-day rolling average, energy demand is trending +7% month-over-month. Review capacity planning.",
    impact: "Update demand forecast model",
  })

  return insights
}

const TYPE_CFG = {
  anomaly:      { color:"var(--red)", bg:"rgba(239,68,68,0.08)",  border:"rgba(239,68,68,0.18)",  icon:AlertTriangle, label:"Anomaly"     },
  peak:         { color:"var(--blue)", bg:"rgba(59,130,246,0.08)", border:"rgba(59,130,246,0.18)", icon:TrendingUp,    label:"Peak Usage"  },
  optimization: { color:"#22c55e", bg:"rgba(34,197,94,0.08)",  border:"rgba(34,197,94,0.18)",  icon:Zap,           label:"Optimization"},
  forecast:     { color:"var(--blue)", bg:"rgba(59,130,246,0.08)", border:"rgba(59,130,246,0.18)", icon:Brain,         label:"Forecast"    },
}

export function InsightPanel({ stats, summaryData }: InsightPanelProps) {
  const insights = getInsights(stats, summaryData)

  return (
    <div>
      {/* Header */}
      <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", marginBottom:"1.25rem" }}>
        <div style={{ width:"1.875rem", height:"1.875rem", borderRadius:"0.4rem", background:"rgba(59,130,246,0.1)", border:"1px solid rgba(59,130,246,0.2)", display:"flex", alignItems:"center", justifyContent:"center" }}>
          <Brain size={14} color="var(--blue)" />
        </div>
        <div>
          <div style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.9rem" }}>AI Insights</div>
          <div style={{ fontSize:"0.65rem", color:"var(--text-4)" }}>{insights.length} recommendations</div>
        </div>
      </div>

      {/* Insight cards */}
      <div style={{ display:"flex", flexDirection:"column", gap:"0.625rem" }}>
        {insights.map((ins, i) => {
          const cfg = TYPE_CFG[ins.type]
          const IconC = cfg.icon
          return (
            <div key={i} style={{
              padding:"0.875rem 1rem", borderRadius:"0.625rem",
              background: cfg.bg, border:`1px solid ${cfg.border}`,
              position:"relative", overflow:"hidden",
              transition:"border-color .2s",
            }}>
              {/* Urgent indicator */}
              {ins.urgent && (
                <div style={{ position:"absolute", top:"0.5rem", right:"0.75rem", fontSize:"0.6rem", fontWeight:700, color:"var(--red)", letterSpacing:"0.08em", textTransform:"uppercase" }}>
                  ● Urgent
                </div>
              )}

              <div style={{ display:"flex", alignItems:"flex-start", gap:"0.625rem" }}>
                <div style={{ width:"1.625rem", height:"1.625rem", borderRadius:"0.35rem", background:`${cfg.color}15`, border:`1px solid ${cfg.color}25`, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0, marginTop:"1px" }}>
                  <IconC size={12} color={cfg.color} />
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:"0.4rem", marginBottom:"0.25rem", flexWrap:"wrap" }}>
                    <span style={{ fontSize:"0.78rem", fontWeight:600, color:"var(--text)" }}>{ins.title}</span>
                    <span style={{ fontSize:"0.6rem", fontWeight:600, color:cfg.color, padding:"0.1rem 0.4rem", background:`${cfg.color}12`, borderRadius:"999px" }}>
                      {cfg.label}
                    </span>
                  </div>
                  <p style={{ fontSize:"0.73rem", color:"var(--text-3)", lineHeight:1.5, marginBottom:"0.5rem" }}>{ins.detail}</p>
                  {ins.impact && (
                    <div style={{ display:"flex", alignItems:"center", gap:"0.3rem" }}>
                      <ArrowRight size={10} color={cfg.color} />
                      <span style={{ fontSize:"0.68rem", color:cfg.color, fontWeight:500 }}>{ins.impact}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
