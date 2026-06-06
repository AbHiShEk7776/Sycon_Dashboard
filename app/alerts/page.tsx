"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AlertTriangle, Bell, CheckCircle, X } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import { useToast } from "@/hooks/use-toast"
import { useAlerts } from "@/hooks/use-meter-data"
import { AlertsPanel } from "@/components/alerts-panel"

export default function AlertsPage() {
  const [showForm, setShowForm] = useState(false)
  const [severityFilter, setSeverityFilter] = useState<"all"|"info"|"warning"|"critical">("all")
  const [resolvedFilter, setResolvedFilter] = useState<"unresolved"|"resolved"|"all">("unresolved")
  const { toast } = useToast()

  const { alerts, loading, summary, acknowledge, resolve } = useAlerts({
    severity: severityFilter === "all" ? undefined : severityFilter,
    resolved: resolvedFilter === "all" ? undefined : resolvedFilter === "resolved",
    limit: 100,
  })

  const mappedAlerts = alerts.map((a: any) => ({
    id:        a.id,
    type:      a.severity as any,
    title:     (a.alarm_type ?? "").replace(/_/g, " ").replace(/\b\w/g, (c: string) => c.toUpperCase()),
    message:   a.description,
    meter:     a.meter_name ?? a.meter_id,
    value:     a.value != null ? `${Number(a.value).toFixed(3)} (threshold: ${a.threshold})` : undefined,
    timestamp: a.ts ? new Date(a.ts).toLocaleString() : "",
    status:    a.resolved ? "resolved" : a.acknowledged ? "acknowledged" : "active",
  }))

  const statCards = [
    { label:"Critical",    value:summary.critical, color:"var(--red)", icon:AlertTriangle },
    { label:"Warnings",    value:summary.warning,  color:"#3B82F6", icon:Bell },
    { label:"Informational",value:summary.info,    color:"var(--blue)", icon:Bell },
    { label:"Total Active",value:(summary.critical??0)+(summary.warning??0)+(summary.info??0), color:"var(--text)", icon:CheckCircle },
  ]

  return (
    <DashboardLayout>
      <div style={{ display:"flex", flexDirection:"column", gap:"1.75rem" }}>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:"1rem" }}>
          <div>
            <p className="section-label" style={{ marginBottom:"0.3rem" }}>Monitoring</p>
            <h1 style={{ fontFamily:"Inter,sans-serif", fontWeight:800, fontSize:"1.75rem", color:"var(--text)" }}>Notification Center</h1>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:"1rem" }}>
          {statCards.map(s => (
            <div key={s.label} className="kpi-card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.75rem" }}>
                <span style={{ fontSize:"0.65rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{s.label}</span>
                <s.icon size={14} color={s.color} />
              </div>
              <div style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.75rem", color:s.color }}>{s.value}</div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="sycon-card-i" style={{ padding:"1.125rem", display:"flex", gap:"1rem", alignItems:"flex-end", flexWrap:"wrap" }}>
          <div>
            <label style={{ fontSize:"0.65rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em", display:"block", marginBottom:"0.35rem" }}>Severity</label>
            <Select value={severityFilter} onValueChange={v => setSeverityFilter(v as any)}>
              <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", width:"140px", fontSize:"0.82rem" }}><SelectValue /></SelectTrigger>
              <SelectContent>
                {["all","critical","warning","info"].map(v => <SelectItem key={v} value={v} style={{ textTransform:"capitalize" }}>{v}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label style={{ fontSize:"0.65rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em", display:"block", marginBottom:"0.35rem" }}>Status</label>
            <Select value={resolvedFilter} onValueChange={v => setResolvedFilter(v as any)}>
              <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", width:"140px", fontSize:"0.82rem" }}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unresolved">Unresolved</SelectItem>
                <SelectItem value="resolved">Resolved</SelectItem>
                <SelectItem value="all">All</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Alert list */}
        <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
          <AlertsPanel alerts={mappedAlerts} loading={loading} />
        </div>

      </div>
    </DashboardLayout>
  )
}
