"use client"

import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Settings, Bell, Database, Shield, Save, ChevronRight } from "lucide-react"
import DashboardLayout from "@/components/dashboard-layout"
import { useToast } from "@/hooks/use-toast"

const TABS = [
  { id: "general",       label: "General",       icon: Settings },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "billing",       label: "Billing",       icon: Database },
  { id: "security",      label: "Security",      icon: Shield },
]

function SettingRow({ label, desc, children }: { label: string; desc?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.1rem 0", borderBottom: "1px solid rgba(255,255,255,0.05)", gap: "1rem", flexWrap: "wrap" }}>
      <div>
        <p style={{ fontSize: "0.875rem", fontWeight: 500, color: "var(--text)" }}>{label}</p>
        {desc && <p style={{ fontSize: "0.75rem", color: "var(--text-3)", marginTop: "0.15rem" }}>{desc}</p>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  )
}

export default function SettingsPage() {
  const [activeTab, setActiveTab]         = useState("general")
  const [notifications, setNotifications] = useState(true)
  const [autoRefresh, setAutoRefresh]     = useState(true)
  const [refreshInterval, setRefreshInterval] = useState("30")
  const [theme, setTheme]                 = useState("dark")
  const [currency, setCurrency]           = useState("USD")
  const [energyRate, setEnergyRate]       = useState("0.15")
  const [demandRate, setDemandRate]       = useState("12.50")
  const [pfAlerts, setPfAlerts]           = useState(true)
  const [demandAlerts, setDemandAlerts]   = useState(true)
  const [voltageAlerts, setVoltageAlerts] = useState(true)
  const [twoFA, setTwoFA]                 = useState(false)
  const { toast } = useToast()

  const handleSave = () => {
    localStorage.setItem("settings", JSON.stringify({ notifications, autoRefresh, refreshInterval, theme, currency, energyRate, demandRate }))
    toast({ title: "Settings Saved", description: "Your preferences have been updated." })
  }

  const inputStyle = { background: "var(--card-alt)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "0.5rem", color: "var(--text)" }
  const selectTriggerStyle = { background: "var(--card-alt)", border: "1px solid rgba(255,255,255,0.08)" }

  return (
    <DashboardLayout>
      <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>

        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <p className="section-label" style={{ marginBottom: "0.3rem" }}>Configuration</p>
            <h1 style={{ fontFamily: "Inter,sans-serif", fontWeight: 800, fontSize: "1.75rem", color: "var(--text)" }}>Settings</h1>
            <p style={{ color: "var(--text-3)", fontSize: "0.85rem", marginTop: "0.25rem" }}>Manage your account and application preferences</p>
          </div>
          <button className="btn-amber" onClick={handleSave} style={{ fontSize: "0.8rem" }}>
            <Save size={14} /> Save Changes
          </button>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: "1.5rem", alignItems: "start" }}>

          {/* Sidebar tabs */}
          <div className="dark-card" style={{ padding: "0.75rem" }}>
            {TABS.map(tab => {
              const Icon = tab.icon
              const active = activeTab === tab.id
              return (
                <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%",
                    padding: "0.7rem 0.875rem", borderRadius: "0.5rem", border: "none", cursor: "pointer",
                    background: active ? "rgba(59,130,246,0.1)" : "transparent",
                    marginBottom: "0.2rem", transition: "all .18s",
                  }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                    <Icon size={15} color={active ? "#3B82F6" : "var(--text-3)"} />
                    <span style={{ fontSize: "0.875rem", fontWeight: 500, color: active ? "#3B82F6" : "var(--text-3)" }}>{tab.label}</span>
                  </div>
                  {active && <ChevronRight size={13} color="#3B82F6" />}
                </button>
              )
            })}
          </div>

          {/* Content */}
          <div className="dark-card" style={{ padding: "2rem" }}>

            {/* GENERAL */}
            {activeTab === "general" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.75rem" }}>
                  <div className="feature-icon" style={{ width: "2rem", height: "2rem" }}><Settings size={14} /></div>
                  <div>
                    <p style={{ fontFamily: "Inter,sans-serif", fontWeight: 600, color: "var(--text)" }}>General Settings</p>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>Configure your application preferences</p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "0.5rem" }}>
                  <div>
                    <Label style={{ color: "var(--text-3)", fontSize: "0.75rem", display: "block", marginBottom: "0.4rem" }}>Theme</Label>
                    <Select value={theme} onValueChange={setTheme}>
                      <SelectTrigger style={selectTriggerStyle}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="dark">Dark</SelectItem>
                        <SelectItem value="light">Light</SelectItem>
                        <SelectItem value="system">System</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label style={{ color: "var(--text-3)", fontSize: "0.75rem", display: "block", marginBottom: "0.4rem" }}>Currency</Label>
                    <Select value={currency} onValueChange={setCurrency}>
                      <SelectTrigger style={selectTriggerStyle}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="USD">USD ($)</SelectItem>
                        <SelectItem value="EUR">EUR (€)</SelectItem>
                        <SelectItem value="GBP">GBP (£)</SelectItem>
                        <SelectItem value="INR">INR (₹)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <SettingRow label="Auto Refresh" desc="Automatically refresh dashboard data">
                  <Switch checked={autoRefresh} onCheckedChange={setAutoRefresh} />
                </SettingRow>

                {autoRefresh && (
                  <SettingRow label="Refresh Interval" desc="How often to pull new data">
                    <Select value={refreshInterval} onValueChange={setRefreshInterval}>
                      <SelectTrigger style={{ ...selectTriggerStyle, width: "160px" }}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 seconds</SelectItem>
                        <SelectItem value="30">30 seconds</SelectItem>
                        <SelectItem value="60">1 minute</SelectItem>
                        <SelectItem value="300">5 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                  </SettingRow>
                )}
              </div>
            )}

            {/* NOTIFICATIONS */}
            {activeTab === "notifications" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.75rem" }}>
                  <div className="feature-icon" style={{ width: "2rem", height: "2rem" }}><Bell size={14} /></div>
                  <div>
                    <p style={{ fontFamily: "Inter,sans-serif", fontWeight: 600, color: "var(--text)" }}>Notification Settings</p>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>Configure how you receive alerts</p>
                  </div>
                </div>

                <SettingRow label="Enable Notifications" desc="Receive alerts for system events">
                  <Switch checked={notifications} onCheckedChange={setNotifications} />
                </SettingRow>
                <SettingRow label="Power Factor Alerts" desc="Alert when power factor drops below 0.9">
                  <Switch checked={pfAlerts} onCheckedChange={setPfAlerts} />
                </SettingRow>
                <SettingRow label="High Demand Alerts" desc="Alert when power demand exceeds threshold">
                  <Switch checked={demandAlerts} onCheckedChange={setDemandAlerts} />
                </SettingRow>
                <SettingRow label="Voltage Alerts" desc="Alert for voltage imbalance or out-of-range conditions">
                  <Switch checked={voltageAlerts} onCheckedChange={setVoltageAlerts} />
                </SettingRow>

                {/* Summary card */}
                <div style={{ marginTop: "1.5rem", padding: "1.25rem", background: "rgba(59,130,246,0.05)", borderRadius: "0.75rem", border: "1px solid rgba(59,130,246,0.12)" }}>
                  <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "#3B82F6", marginBottom: "0.75rem" }}>Active Alert Rules</p>
                  {[
                    { label: "Global notifications", active: notifications },
                    { label: "Power factor monitoring", active: pfAlerts },
                    { label: "High demand detection",  active: demandAlerts },
                    { label: "Voltage range monitoring",active: voltageAlerts },
                  ].map(r => (
                    <div key={r.label} style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.4rem" }}>
                      <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: r.active ? "var(--green)" : "var(--text-4)", flexShrink: 0 }} />
                      <span style={{ fontSize: "0.78rem", color: r.active ? "var(--text)" : "var(--text-3)" }}>{r.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BILLING */}
            {activeTab === "billing" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.75rem" }}>
                  <div className="feature-icon" style={{ width: "2rem", height: "2rem" }}><Database size={14} /></div>
                  <div>
                    <p style={{ fontFamily: "Inter,sans-serif", fontWeight: 600, color: "var(--text)" }}>Billing Configuration</p>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>Configure energy rates and billing parameters</p>
                  </div>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1.25rem", marginBottom: "1.5rem" }}>
                  <div>
                    <Label style={{ color: "var(--text-3)", fontSize: "0.75rem", display: "block", marginBottom: "0.4rem" }}>Energy Rate ($/kWh)</Label>
                    <Input type="number" step="0.01" value={energyRate} onChange={e => setEnergyRate(e.target.value)} style={inputStyle} />
                  </div>
                  <div>
                    <Label style={{ color: "var(--text-3)", fontSize: "0.75rem", display: "block", marginBottom: "0.4rem" }}>Demand Rate ($/kW)</Label>
                    <Input type="number" step="0.01" value={demandRate} onChange={e => setDemandRate(e.target.value)} style={inputStyle} />
                  </div>
                </div>

                {/* Billing preview */}
                <div style={{ padding: "1.5rem", background: "var(--card-alt)", borderRadius: "0.75rem", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <p style={{ fontFamily: "Inter,sans-serif", fontWeight: 600, color: "var(--text)", marginBottom: "1rem", fontSize: "0.9rem" }}>Current Billing Structure</p>
                  {[
                    ["Energy Charge",          `$${energyRate} per kWh`],
                    ["Demand Charge",           `$${demandRate} per kW`],
                    ["Power Factor Penalty",    "Applied if PF < 0.9"],
                    ["Tax / Surcharge",         "Varies by region"],
                  ].map(([lbl, val]) => (
                    <div key={lbl} style={{ display: "flex", justifyContent: "space-between", padding: "0.6rem 0", borderBottom: "1px solid rgba(255,255,255,0.04)", fontSize: "0.82rem" }}>
                      <span style={{ color: "var(--text-3)" }}>{lbl}</span>
                      <span style={{ color: "#3B82F6", fontWeight: 600 }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* SECURITY */}
            {activeTab === "security" && (
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.75rem" }}>
                  <div className="feature-icon" style={{ width: "2rem", height: "2rem" }}><Shield size={14} /></div>
                  <div>
                    <p style={{ fontFamily: "Inter,sans-serif", fontWeight: 600, color: "var(--text)" }}>Security Settings</p>
                    <p style={{ fontSize: "0.75rem", color: "var(--text-3)" }}>Manage your account security and access</p>
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                  {[
                    { id: "currentPassword", label: "Current Password" },
                    { id: "newPassword",     label: "New Password" },
                    { id: "confirmPassword", label: "Confirm New Password" },
                  ].map(f => (
                    <div key={f.id}>
                      <Label htmlFor={f.id} style={{ color: "var(--text-3)", fontSize: "0.75rem", display: "block", marginBottom: "0.4rem" }}>{f.label}</Label>
                      <Input id={f.id} type="password" style={inputStyle} />
                    </div>
                  ))}
                  <button className="btn-outline-white" style={{ alignSelf: "flex-start", fontSize: "0.8rem" }}>
                    Update Password
                  </button>
                </div>

                <div style={{ height: "1px", background: "var(--border-c)", margin: "1.5rem 0" }} />

                <SettingRow label="Two-Factor Authentication" desc="Add an extra layer of security to your account">
                  <Switch checked={twoFA} onCheckedChange={setTwoFA} />
                </SettingRow>

                <SettingRow label="Session Timeout" desc="Automatically log out after inactivity">
                  <Select defaultValue="60">
                    <SelectTrigger style={{ ...selectTriggerStyle, width: "160px" }}><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="240">4 hours</SelectItem>
                      <SelectItem value="0">Never</SelectItem>
                    </SelectContent>
                  </Select>
                </SettingRow>

                {/* Security status */}
                <div style={{ marginTop: "1.5rem", padding: "1.25rem", background: "rgba(34,197,94,0.05)", borderRadius: "0.75rem", border: "1px solid rgba(34,197,94,0.12)" }}>
                  <p style={{ fontSize: "0.8rem", fontWeight: 600, color: "var(--green)", marginBottom: "0.75rem" }}>Security Checklist</p>
                  {[
                    { label: "Strong password set",           done: true },
                    { label: "Two-factor authentication",     done: twoFA },
                    { label: "Session timeout configured",    done: true },
                    { label: "Last login verified",           done: true },
                  ].map(r => (
                    <div key={r.label} style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.4rem" }}>
                      <div style={{ width: "6px", height: "6px", borderRadius: "50%", background: r.done ? "var(--green)" : "#3B82F6", flexShrink: 0 }} />
                      <span style={{ fontSize: "0.78rem", color: r.done ? "var(--text)" : "#3B82F6" }}>{r.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
