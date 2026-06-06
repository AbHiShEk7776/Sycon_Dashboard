-- =========================================
-- SYCON EMS — Full PostgreSQL Schema
-- Includes RBAC + Audit Logs
-- =========================================

-- =========================================
-- 1. ORGANIZATIONS
-- =========================================
CREATE TABLE IF NOT EXISTS organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 2. USERS
-- =========================================
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 3. ROLES
-- =========================================
CREATE TABLE IF NOT EXISTS roles (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    description TEXT
);

-- Default roles
INSERT INTO roles (name, description) VALUES
('Admin', 'Full access — super admin level'),
('Manager', 'Organization level access — energy manager'),
('Viewer', 'Read only access')
ON CONFLICT (name) DO NOTHING;

-- =========================================
-- 4. USER-ORG ROLE MAPPING
-- =========================================
CREATE TABLE IF NOT EXISTS user_organization_roles (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    organization_id INT REFERENCES organizations(id) ON DELETE CASCADE,
    role_id INT REFERENCES roles(id),
    UNIQUE(user_id, organization_id)
);

-- =========================================
-- 5. METER TYPES
-- =========================================
CREATE TABLE IF NOT EXISTS meter_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255),
    manufacturer VARCHAR(255),
    model VARCHAR(255),
    modbus_map JSONB,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 6. METERS
-- =========================================
CREATE TABLE IF NOT EXISTS meters (
    id SERIAL PRIMARY KEY,
    organization_id INT REFERENCES organizations(id) ON DELETE CASCADE,
    meter_type_id INT REFERENCES meter_types(id),
    name VARCHAR(255),
    location VARCHAR(255),
    modbus_address INT,
    installation_date DATE,
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 7. DEVICES (MQTT GATEWAYS)
-- =========================================
CREATE TABLE IF NOT EXISTS devices (
    id SERIAL PRIMARY KEY,
    organization_id INT REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(255),
    mqtt_topic VARCHAR(255),
    status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- 8. METER READINGS (TIME-SERIES - WIDE TABLE)
-- =========================================
CREATE TABLE IF NOT EXISTS meter_readings (
    id BIGSERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    ts TIMESTAMPTZ NOT NULL,

    -- Voltages (Phase-Neutral)
    v_rn REAL,
    v_yn REAL,
    v_bn REAL,

    -- Voltages (Phase-Phase)
    v_ry REAL,
    v_yb REAL,
    v_br REAL,

    -- Currents
    i_r REAL,
    i_y REAL,
    i_b REAL,

    -- Power Factor
    pf_r REAL,
    pf_y REAL,
    pf_b REAL,
    pf_total REAL,

    -- Active Power (kW)
    kw_r REAL,
    kw_y REAL,
    kw_b REAL,
    kw_total REAL,

    -- Reactive Power (kVAR)
    kvar_r REAL,
    kvar_y REAL,
    kvar_b REAL,
    kvar_total REAL,

    -- Apparent Power (kVA)
    kva_r REAL,
    kva_y REAL,
    kva_b REAL,
    kva_total REAL
);

-- =========================================
-- 9. ENERGY DATA (CUMULATIVE)
-- =========================================
CREATE TABLE IF NOT EXISTS energy_readings (
    id BIGSERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    ts TIMESTAMPTZ NOT NULL,
    kwh_import DOUBLE PRECISION,
    kwh_export DOUBLE PRECISION,
    kvah DOUBLE PRECISION
);

-- =========================================
-- 10. ALARMS / EVENTS
-- =========================================
CREATE TABLE IF NOT EXISTS alarms (
    id BIGSERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    ts TIMESTAMPTZ NOT NULL,
    alarm_type VARCHAR(100),
    value DOUBLE PRECISION,
    status VARCHAR(50)
);

-- =========================================
-- 11. METER HEALTH
-- =========================================
CREATE TABLE IF NOT EXISTS meter_health (
    id SERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    last_seen TIMESTAMPTZ,
    status VARCHAR(50)
);

-- =========================================
-- 12. USER-METER ACCESS (OPTIONAL FINE CONTROL)
-- =========================================
CREATE TABLE IF NOT EXISTS user_meter_access (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    access_type VARCHAR(50) DEFAULT 'read',
    UNIQUE(user_id, meter_id)
);

-- =========================================
-- 13. AUDIT LOGS
-- =========================================
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(255),
    detail TEXT,
    ip_address VARCHAR(45),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =========================================
-- INDEXING (VERY IMPORTANT)
-- =========================================
CREATE INDEX IF NOT EXISTS idx_meter_readings_meter_time
ON meter_readings (meter_id, ts DESC);

CREATE INDEX IF NOT EXISTS idx_energy_meter_time
ON energy_readings (meter_id, ts DESC);

CREATE INDEX IF NOT EXISTS idx_alarms_meter_time
ON alarms (meter_id, ts DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user
ON audit_logs (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created
ON audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_users_email
ON users (email);

CREATE INDEX IF NOT EXISTS idx_user_org_roles_user
ON user_organization_roles (user_id);

CREATE INDEX IF NOT EXISTS idx_meters_org
ON meters (organization_id);

-- =========================================
-- TIMESCALEDB (OPTIONAL BUT HIGHLY RECOMMENDED)
-- =========================================
-- Run this only if TimescaleDB is installed
-- SELECT create_hypertable('meter_readings', 'ts');
-- SELECT create_hypertable('energy_readings', 'ts');
