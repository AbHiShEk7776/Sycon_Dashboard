# Sycon Energy Intelligence Platform — API Reference
**Base URL:** `/api/v1`  
**Format:** All responses: `{ success: bool, data: T, meta?: {...}, error?: string }`  
**Auth:** Send headers `x-user-id`, `x-org-id`, `x-user-role` (skipped when `NEXT_PUBLIC_AUTH_REQUIRED=false`)

---

## Role Hierarchy
| Role | Level | Can do |
|---|---|---|
| `viewer` | 0 | Read dashboard, meters, reports |
| `analyst` | 1 | Read all + energy summary |
| `energy_manager` | 2 | Read + acknowledge/resolve alarms |
| `org_admin` | 3 | Full org management |
| `super_admin` | 4 | All orgs, all operations |

---

## Endpoints

### GET /api/v1/dashboard/stats
Single-round-trip KPI endpoint. Returns latest readings, hourly trend, alarms, health.

**Min role:** viewer  
**Query params:**
- `orgId` — filter to one org (super_admin only)

**Response:**
```json
{
  "success": true,
  "data": {
    "totalActivePower": 847.23,
    "totalEnergy24h": 12453.4,
    "avgPowerFactor": 0.912,
    "meterCount": 14,
    "activeAlarms": 3,
    "alarmSeverity": { "critical": 1, "warning": 2, "info": 0 },
    "meterHealth": { "healthy": 11, "degraded": 2, "critical": 1 },
    "historicalData": [ { "hour": "2025-01-15 08:00:00", "avg_power": 62.4, "total_energy": 1.04, "avg_pf": 0.91, "reading_count": 840 } ],
    "latestReadings": [ { "meter_id": "...", "active_power_kw": 63.2, "power_factor": 0.914, ... } ],
    "topMeters": [ { "meter_id": "...", "name": "APEX-M01", "active_kw": 96.3 } ]
  }
}
```

---

### GET /api/v1/meters
All meters with health status and last reading timestamp.

**Min role:** viewer  
**Query params:**
- `orgId` — org filter (super_admin only)
- `status` — `active` | `inactive` | `maintenance`
- `search` — substring match on name / location / panel
- `page` — default 1
- `limit` — default 50, max 200

**Example:**
```
GET /api/v1/meters?status=active&search=APEX&limit=10
```

---

### GET /api/v1/meters/[meterId]/latest
Most-recent reading for one meter.

**Min role:** viewer  
**Example:**
```
GET /api/v1/meters/d4e8f1a2-3b6c-4f9d-8e2a-1c5d7f0b9e3a/latest
```

---

### GET /api/v1/meters/[meterId]/readings
Paginated raw or hourly-aggregated readings.

**Min role:** viewer  
**Query params:**
- `period` — `raw` (default) | `hourly`
- `startDate` — ISO date e.g. `2025-01-01`
- `endDate`   — ISO date e.g. `2025-01-31`
- `page`, `limit` (max 1000)

**Examples:**
```
GET /api/v1/meters/{id}/readings?period=hourly&startDate=2025-01-01&endDate=2025-01-07
GET /api/v1/meters/{id}/readings?period=raw&limit=500&page=2
```

---

### GET /api/v1/meters/[meterId]/energy
Energy readings (delta kWh) with period rollup.

**Min role:** viewer  
**Query params:**
- `period` — `15min` (default) | `hourly` | `daily`
- `startDate`, `endDate`, `limit` (max 1000)

**Example:**
```
GET /api/v1/meters/{id}/energy?period=daily&startDate=2025-01-01
```

---

### GET /api/v1/meters/[meterId]/health
Full health record + live 24h stats and open alarm count.

**Min role:** viewer  

### PATCH /api/v1/meters/[meterId]/health
Update health notes, calibration dates, firmware version.

**Min role:** energy_manager  
**Body:**
```json
{
  "notes": "Capacitor replaced",
  "last_calibration_date": "2025-01-15",
  "next_calibration_due": "2026-01-15",
  "firmware_version": "fw-2.5.0"
}
```

---

### GET /api/v1/alerts
Paginated alarm list with severity breakdown.

**Min role:** viewer  
**Query params:**
- `orgId`, `meterId`, `severity` (`info`|`warning`|`critical`), `resolved` (`0`|`1`)
- `page`, `limit` (max 200)

**Examples:**
```
GET /api/v1/alerts?resolved=0&severity=critical
GET /api/v1/alerts?meterId={id}&page=2&limit=20
```

**Response includes:**
```json
{
  "summary": { "critical": 2, "warning": 5, "info": 1 },
  "meta": { "page": 1, "limit": 50, "total": 8 }
}
```

### POST /api/v1/alerts
Acknowledge or resolve an alarm.

**Min role:** energy_manager  
**Body:**
```json
{ "id": "alarm-uuid", "action": "acknowledge" }
{ "id": "alarm-uuid", "action": "resolve" }
```

---

### GET /api/v1/energy/summary
Cross-meter energy rollup with cost estimate.

**Min role:** analyst  
**Query params:**
- `orgId` — super_admin only
- `days` — lookback window, default 30, max 365
- `groupBy` — `day` (default) | `meter` | `org`

**Examples:**
```
GET /api/v1/energy/summary?days=30&groupBy=meter
GET /api/v1/energy/summary?groupBy=org
GET /api/v1/energy/summary?days=7&groupBy=day
```

**Response:**
```json
{
  "data": {
    "total_kwh": 45234.8,
    "energy_cost": 6785.22,
    "peak_kw": 247.5,
    "demand_charge": 3093.75,
    "total_bill": 9878.97,
    "group_by": "day",
    "breakdown": [{ "label": "2025-01-15", "kwh": 1823.4, "cost_usd": 273.51, "active_meters": 14 }]
  }
}
```

---

### GET /api/v1/organizations
Org list with meter counts and alarm summary.

**Min role:** org_admin  
**Response:** Array of orgs with `meter_count`, `active_meters`, `open_alarms`, `critical_alarms`, `last_data_ts`

---

## Legacy Routes (backward compat)
These query the DB directly (no proxy) and return bare arrays/objects:

| Legacy | Maps to |
|---|---|
| `GET /api/meters` | `/api/v1/meters` |
| `GET /api/meters/[id]/latest` | `/api/v1/meters/[id]/latest` |
| `GET /api/meters/[id]/readings` | `/api/v1/meters/[id]/readings` |
| `GET /api/alerts` | `/api/v1/alerts` |
| `GET /api/dashboard/stats` | `/api/v1/dashboard/stats` |
| `GET /api/reports/summary` | — |
| `GET /api/reports/consumption` | — |
| `GET /api/reports/comparison` | — |
| `GET /api/analytics/forecast` | — |
| `GET /api/export/csv` | — |

---

## Error Responses
```json
{ "success": false, "error": "Meter not found" }              // 404
{ "success": false, "error": "Unauthorized — missing auth headers" } // 401
{ "success": false, "error": "Forbidden — requires energy_manager or higher" } // 403
{ "success": false, "error": "DB error message" }             // 500
```
