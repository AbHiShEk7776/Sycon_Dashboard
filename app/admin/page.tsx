"use client"

import { useState, useEffect, useCallback } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Users, Activity, Plus, Shield, Building2, Zap, Clock, LogOut } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import { useToast } from "@/hooks/use-toast"
import { useMeters, useAlerts } from "@/hooks/use-meter-data"
import { useAuth } from "@/lib/auth-context"

const TABS = ["users", "meters", "alerts", "audit"] as const
type Tab = typeof TABS[number]

const ROLE_COLOR: Record<string,string> = {
  Admin:"#3B82F6", Manager:"var(--blue)",
  Viewer:"var(--text-3)",
}

export default function AdminPage() {
  const [activeTab,    setActiveTab]    = useState<Tab>("users")
  const [showUserForm, setShowUserForm] = useState(false)
  const [filterOrg,    setFilterOrg]    = useState("all")
  const { toast } = useToast()
  const { user: currentUser } = useAuth()

  // Real data from API
  const { meters, loading: metersLoading } = useMeters()
  const { alerts, loading: alertsLoading, acknowledge, resolve, summary } = useAlerts({ limit: 50 })

  // Users from API
  const [users, setUsers] = useState<any[]>([])
  const [usersLoading, setUsersLoading] = useState(true)

  // Audit logs from API
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [auditLoading, setAuditLoading] = useState(true)

  // New user form state
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "Viewer", organizationId: "" })

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true)
    try {
      const res = await fetch("/api/v1/users")
      const json = await res.json()
      if (json.success) setUsers(json.data ?? [])
    } catch (e) { console.error("Failed to fetch users:", e) }
    finally { setUsersLoading(false) }
  }, [])

  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true)
    try {
      const res = await fetch("/api/v1/audit?limit=30")
      const json = await res.json()
      if (json.success) setAuditLogs(json.data ?? [])
    } catch (e) { console.error("Failed to fetch audit logs:", e) }
    finally { setAuditLoading(false) }
  }, [])

  useEffect(() => { fetchUsers() }, [fetchUsers])
  useEffect(() => { if (activeTab === "audit") fetchAuditLogs() }, [activeTab, fetchAuditLogs])

  const handleCreateUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      toast({ title: "Error", description: "All fields are required" })
      return
    }
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUser.name,
          email: newUser.email,
          password: newUser.password,
          role: newUser.role,
          organizationId: newUser.organizationId ? Number(newUser.organizationId) : undefined,
        }),
      })
      const json = await res.json()
      if (json.success) {
        toast({ title: "User Created", description: `${newUser.email} has been added.` })
        setShowUserForm(false)
        setNewUser({ name: "", email: "", password: "", role: "Viewer", organizationId: "" })
        fetchUsers()
      } else {
        toast({ title: "Error", description: json.error })
      }
    } catch (e: any) {
      toast({ title: "Error", description: e.message })
    }
  }

  const filteredMeters = filterOrg === "all" ? meters : meters.filter(m => m.org_name === filterOrg)
  const orgs = Array.from(new Set(meters.map(m => m.org_name).filter(Boolean)))

  const cell  = { padding:"0.75rem 1rem", fontSize:"0.8rem",  color:"var(--text)", borderBottom:"1px solid rgba(255,255,255,0.04)" }
  const hcell = { ...cell, fontSize:"0.62rem", color:"var(--text-4)", fontWeight:700, textTransform:"uppercase" as const, letterSpacing:"0.08em", background:"var(--card-alt)", padding:"0.6rem 1rem" }

  const statCards = [
    { label:"Users",         value:users.length,                   color:"#3B82F6", icon:Users     },
    { label:"Active Users",  value:users.filter(u=>u.status==="active").length, color:"var(--green)", icon:Activity  },
    { label:"Meters",        value:meters.length,                  color:"var(--blue)", icon:Zap       },
    { label:"Organisations", value:orgs.length,                    color:"var(--purple)", icon:Building2 },
    { label:"Open Alarms",   value:summary.total ?? 0,             color:"var(--red)", icon:Shield },
  ]

  return (
    <DashboardLayout>
      <div style={{ display:"flex", flexDirection:"column", gap:"1.75rem" }}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:"1rem" }}>
          <div>
            <p className="section-label" style={{ marginBottom:"0.3rem" }}>Administration</p>
            <h1 style={{ fontFamily:"Inter,sans-serif", fontWeight:800, fontSize:"1.75rem", color:"var(--text)" }}>Admin Panel</h1>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"0.75rem" }}>
            {currentUser && (
              <span style={{ fontSize:"0.72rem", color:"var(--text-3)" }}>
                {currentUser.name} · <span style={{ color:"#3B82F6", fontWeight:600 }}>{currentUser.role}</span>
              </span>
            )}
            <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", padding:"0.45rem 1rem",
              background:"rgba(59,130,246,0.07)", borderRadius:"999px", border:"1px solid rgba(59,130,246,0.18)" }}>
              <Shield size={13} color="#3B82F6" />
              <span style={{ fontSize:"0.75rem", color:"#3B82F6", fontWeight:600 }}>Administrator Access</span>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(150px,1fr))", gap:"1rem" }}>
          {statCards.map(s => (
            <div key={s.label} className="kpi-card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"0.75rem" }}>
                <span style={{ fontSize:"0.62rem", color:"var(--text-3)", textTransform:"uppercase", letterSpacing:"0.07em" }}>{s.label}</span>
                <div style={{ width:"1.75rem", height:"1.75rem", borderRadius:"0.4rem",
                  background:`${s.color}12`, border:`1px solid ${s.color}22`,
                  display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <s.icon size={12} color={s.color} />
                </div>
              </div>
              <div style={{ fontFamily:"Inter,sans-serif", fontWeight:700, fontSize:"1.75rem", color:"var(--text)" }}>
                {s.value}
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", gap:"0.35rem", flexWrap:"wrap" }}>
          {(["users","meters","alerts","audit"] as const).map(tab => (
            <button key={tab} onClick={() => setActiveTab(tab)} style={{
              padding:"0.375rem 0.875rem", borderRadius:"999px",
              fontSize:"0.75rem", fontWeight:500, cursor:"pointer", transition:"all .15s",
              textTransform:"capitalize",
              background: activeTab === tab ? "#3B82F6" : "var(--card-alt)",
              color:      activeTab === tab ? "var(--text)"  : "var(--text-3)",
              border:     `1px solid ${activeTab === tab ? "#3B82F6" : "var(--border-c)"}`,
            }}>{tab === "alerts" ? `Alarms (${summary.total ?? 0})` : tab}</button>
          ))}
        </div>

        {/* ── USERS ── */}
        {activeTab === "users" && (
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"1.25rem" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"0.6rem" }}>
                <Users size={15} color="#3B82F6" />
                <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>User Management</span>
                <span style={{ fontSize:"0.65rem", color:"var(--text-4)" }}>· {users.length} users</span>
              </div>
              <button className="btn-amber" onClick={() => setShowUserForm(!showUserForm)} style={{ fontSize:"0.75rem" }}>
                <Plus size={13} /> Add User
              </button>
            </div>

            {showUserForm && (
              <div style={{ padding:"1.25rem", background:"rgba(59,130,246,0.04)", borderRadius:"0.75rem",
                border:"1px solid rgba(59,130,246,0.14)", marginBottom:"1.25rem" }}>
                <p style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", marginBottom:"1rem", fontSize:"0.875rem" }}>New User</p>
                <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:"0.875rem" }}>
                  <div>
                    <Label style={{ color:"var(--text-3)", fontSize:"0.68rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>Full Name</Label>
                    <Input value={newUser.name} onChange={e => setNewUser({...newUser, name: e.target.value})} placeholder="Enter full name"
                      style={{ marginTop:"0.35rem", background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", color:"var(--text)", fontSize:"0.82rem" }} />
                  </div>
                  <div>
                    <Label style={{ color:"var(--text-3)", fontSize:"0.68rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>Email</Label>
                    <Input type="email" value={newUser.email} onChange={e => setNewUser({...newUser, email: e.target.value})} placeholder="Enter email"
                      style={{ marginTop:"0.35rem", background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", color:"var(--text)", fontSize:"0.82rem" }} />
                  </div>
                  <div>
                    <Label style={{ color:"var(--text-3)", fontSize:"0.68rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>Password</Label>
                    <Input type="password" value={newUser.password} onChange={e => setNewUser({...newUser, password: e.target.value})} placeholder="Min 8 characters"
                      style={{ marginTop:"0.35rem", background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", color:"var(--text)", fontSize:"0.82rem" }} />
                  </div>
                  <div>
                    <Label style={{ color:"var(--text-3)", fontSize:"0.68rem", textTransform:"uppercase", letterSpacing:"0.07em" }}>Role</Label>
                    <Select value={newUser.role} onValueChange={v => setNewUser({...newUser, role: v})}>
                      <SelectTrigger style={{ marginTop:"0.35rem", background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", fontSize:"0.82rem" }}>
                        <SelectValue placeholder="Select role" />
                      </SelectTrigger>
                      <SelectContent>
                        {["Admin","Manager","Viewer"].map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div style={{ display:"flex", gap:"0.625rem", marginTop:"1rem" }}>
                  <button className="btn-amber" onClick={handleCreateUser} style={{ fontSize:"0.78rem" }}>Create</button>
                  <button className="btn-ghost" onClick={() => setShowUserForm(false)} style={{ fontSize:"0.78rem" }}>Cancel</button>
                </div>
              </div>
            )}

            {usersLoading ? (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem" }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:"52px", borderRadius:"0.5rem" }} />)}
              </div>
            ) : (
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr>{["Name","Email","Organisation","Role","Status","Created"].map(h => <th key={h} style={hcell}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {users.map((u, i) => (
                      <tr key={i}>
                        <td style={cell}><span style={{ fontWeight:600, color:"var(--text)" }}>{u.name}</span></td>
                        <td style={{ ...cell, fontFamily:"DM Mono,monospace", fontSize:"0.75rem" }}>{u.email}</td>
                        <td style={cell}>{u.org_name ?? "—"}</td>
                        <td style={cell}>
                          <span style={{ fontSize:"0.68rem", fontWeight:600, color:ROLE_COLOR[u.role_name] ?? "var(--text-3)",
                            padding:"0.15rem 0.5rem", background:`${ROLE_COLOR[u.role_name] ?? "var(--text-3)"}12`,
                            borderRadius:"999px", border:`1px solid ${ROLE_COLOR[u.role_name] ?? "var(--text-3)"}22` }}>{u.role_name ?? "—"}</span>
                        </td>
                        <td style={cell}>
                          <span className={u.status === "active" ? "badge-active" : "badge-error"}>{u.status}</span>
                        </td>
                        <td style={{ ...cell, fontFamily:"DM Mono,monospace", fontSize:"0.72rem", color:"var(--text-3)" }}>
                          {u.created_at ? new Date(u.created_at).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── METERS ── */}
        {activeTab === "meters" && (
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:"1.25rem", flexWrap:"wrap", gap:"0.75rem" }}>
              <div style={{ display:"flex", alignItems:"center", gap:"0.6rem" }}>
                <Zap size={15} color="#3B82F6" />
                <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>
                  Meter Registry ({filteredMeters.length})
                </span>
              </div>
              <div style={{ display:"flex", gap:"0.5rem", alignItems:"center" }}>
                <Select value={filterOrg} onValueChange={setFilterOrg}>
                  <SelectTrigger style={{ background:"var(--card-alt)", border:"1px solid rgba(255,255,255,0.08)", width:"200px", fontSize:"0.78rem" }}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Organisations</SelectItem>
                    {orgs.map(o => <SelectItem key={o} value={o!}>{o}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {metersLoading ? (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem" }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:"52px", borderRadius:"0.5rem" }} />)}
              </div>
            ) : (
              <div style={{ overflowX:"auto" }}>
                <table style={{ width:"100%", borderCollapse:"collapse" }}>
                  <thead>
                    <tr>{["Name","Location","Modbus Addr","Status","Health","Org"].map(h => <th key={h} style={hcell}>{h}</th>)}</tr>
                  </thead>
                  <tbody>
                    {filteredMeters.map((m, i) => {
                      const h = m.health_status ?? "healthy"
                      const hc = h === "healthy" ? "var(--green)" : h === "degraded" ? "#3B82F6" : "var(--red)"
                      return (
                        <tr key={i}>
                          <td style={cell}><span style={{ fontWeight:600, color:"var(--text)" }}>{m.name}</span></td>
                          <td style={cell}>{m.location ?? "—"}</td>
                          <td style={{ ...cell, fontFamily:"DM Mono,monospace", fontSize:"0.75rem" }}>{m.modbus_address ?? "—"}</td>
                          <td style={cell}><span className={m.status === "active" ? "badge-active" : "badge-warning"}>{m.status}</span></td>
                          <td style={cell}>
                            <span style={{ fontSize:"0.68rem", fontWeight:600, color:hc,
                              padding:"0.15rem 0.5rem", background:`${hc}10`, borderRadius:"999px", border:`1px solid ${hc}22`,
                              textTransform:"capitalize" }}>{h}</span>
                          </td>
                          <td style={{ ...cell, fontSize:"0.72rem", color:"var(--text-3)" }}>{m.org_name ?? "—"}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ── ALARMS ── */}
        {activeTab === "alerts" && (
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", marginBottom:"1.25rem" }}>
              <Shield size={15} color="#3B82F6" />
              <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>
                Alarm Management
              </span>
              <span style={{ marginLeft:"auto", fontSize:"0.65rem", color:"var(--text-4)" }}>
                {summary.total ?? 0} active alarms
              </span>
            </div>

            {alertsLoading ? (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem" }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:"60px", borderRadius:"0.5rem" }} />)}
              </div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.5rem" }}>
                {alerts.slice(0,30).map((a: any) => {
                  const sc = a.status === "active" ? "var(--red)" : a.status === "acknowledged" ? "#3B82F6" : "var(--green)"
                  return (
                    <div key={a.id} style={{ display:"flex", alignItems:"center", gap:"0.875rem",
                      padding:"0.75rem 1rem", borderRadius:"0.625rem",
                      background:`${sc}06`, border:`1px solid ${sc}18`, borderLeft:`3px solid ${sc}`,
                      flexWrap:"wrap" }}>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:"0.5rem", flexWrap:"wrap", marginBottom:"0.2rem" }}>
                          <span style={{ fontSize:"0.78rem", fontWeight:600, color:"var(--text)" }}>
                            {(a.alarm_type ?? "").replace(/_/g," ").replace(/\b\w/g,(c:string)=>c.toUpperCase())}
                          </span>
                          <span style={{ fontSize:"0.62rem", fontWeight:600, color:sc,
                            padding:"0.1rem 0.4rem", background:`${sc}12`, borderRadius:"999px" }}>{a.status}</span>
                        </div>
                        <div style={{ display:"flex", gap:"1rem", marginTop:"0.25rem" }}>
                          <span style={{ fontSize:"0.65rem", color:"var(--text-4)" }}>{a.meter_name ?? `Meter ${a.meter_id}`}</span>
                          <span style={{ fontSize:"0.65rem", color:"var(--text-4)", fontFamily:"DM Mono,monospace" }}>
                            {a.ts ? new Date(a.ts).toLocaleString() : ""}
                          </span>
                          {a.value && <span style={{ fontSize:"0.65rem", color:"var(--text-4)" }}>Value: {a.value}</span>}
                        </div>
                      </div>
                      {a.status === "active" && (
                        <div style={{ display:"flex", gap:"0.4rem", flexShrink:0 }}>
                          <button onClick={() => acknowledge(a.id)} className="btn-ghost" style={{ fontSize:"0.68rem", padding:"0.3rem 0.7rem" }}>
                            Acknowledge
                          </button>
                          <button onClick={() => resolve(a.id)} className="btn-amber" style={{ fontSize:"0.68rem", padding:"0.3rem 0.7rem" }}>
                            Resolve
                          </button>
                        </div>
                      )}
                      {a.status === "acknowledged" && (
                        <button onClick={() => resolve(a.id)} className="btn-amber" style={{ fontSize:"0.68rem", padding:"0.3rem 0.7rem" }}>
                          Resolve
                        </button>
                      )}
                    </div>
                  )
                })}
                {alerts.length === 0 && (
                  <div style={{ textAlign:"center", padding:"2.5rem", color:"var(--text-4)", fontSize:"0.85rem" }}>No alarms found</div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── AUDIT ── */}
        {activeTab === "audit" && (
          <div className="sycon-card-i" style={{ padding:"1.375rem" }}>
            <div style={{ display:"flex", alignItems:"center", gap:"0.6rem", marginBottom:"1.375rem" }}>
              <Clock size={15} color="#3B82F6" />
              <span style={{ fontFamily:"Inter,sans-serif", fontWeight:600, color:"var(--text)", fontSize:"0.875rem" }}>Audit Log</span>
              <span style={{ fontSize:"0.65rem", color:"var(--text-4)" }}>· Live from database</span>
            </div>
            {auditLoading ? (
              <div style={{ display:"flex", flexDirection:"column", gap:"0.4rem" }}>
                {[1,2,3].map(i => <div key={i} className="skeleton" style={{ height:"52px", borderRadius:"0.5rem" }} />)}
              </div>
            ) : auditLogs.length === 0 ? (
              <div style={{ textAlign:"center", padding:"2.5rem", color:"var(--text-4)", fontSize:"0.85rem" }}>No audit logs yet. Actions will appear here after users log in.</div>
            ) : (
              <div style={{ display:"flex", flexDirection:"column" }}>
                {auditLogs.map((log: any, i: number) => (
                  <div key={log.id} style={{ display:"flex", gap:"1rem", padding:"0.875rem 0",
                    borderBottom: i < auditLogs.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none" }}>
                    <div style={{ display:"flex", flexDirection:"column", alignItems:"center", paddingTop:"0.3rem" }}>
                      <div style={{ width:"7px", height:"7px", borderRadius:"50%", background:"#3B82F6", flexShrink:0 }} />
                      {i < auditLogs.length - 1 && <div style={{ width:"1px", flex:1, background:"var(--card-alt)", marginTop:"0.35rem" }} />}
                    </div>
                    <div style={{ flex:1 }}>
                      <div style={{ display:"flex", justifyContent:"space-between", flexWrap:"wrap", gap:"0.5rem", marginBottom:"0.2rem" }}>
                        <span style={{ fontSize:"0.82rem", fontWeight:600, color:"var(--text)" }}>{log.action}</span>
                        <span style={{ fontSize:"0.65rem", color:"var(--text-4)", fontFamily:"DM Mono,monospace" }}>
                          {log.created_at ? new Date(log.created_at).toLocaleString() : ""}
                        </span>
                      </div>
                      <p style={{ fontSize:"0.72rem", color:"var(--text-3)" }}>{log.detail ?? "—"}</p>
                      <p style={{ fontSize:"0.65rem", color:"#3B82F6", marginTop:"0.2rem" }}>{log.user_email ?? log.user_name ?? "—"}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </DashboardLayout>
  )
}
