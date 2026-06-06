-- =====================================================================
-- SYCON EMS — Cloud VM Init Script
-- This script adds the missing RBAC, Organizations, and Health tables
-- to your existing `energy_monitoring` database.
-- =====================================================================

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

INSERT INTO roles (id, name, description) VALUES
(1, 'Admin', 'Full access — super admin level'),
(2, 'Manager', 'Organization level access — energy manager'),
(3, 'Viewer', 'Read only access')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name;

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
-- 5. PATCH EXISTING METERS TABLE
-- =========================================
-- Your dump has `meter_name`, we use `name`. Let's rename it to match our codebase.
DO $$ 
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='meters' AND column_name='meter_name') THEN
        ALTER TABLE meters RENAME COLUMN meter_name TO name;
    END IF;
END $$;

-- Add organization_id for RBAC multi-tenancy
ALTER TABLE meters ADD COLUMN IF NOT EXISTS organization_id INT REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE meters ADD COLUMN IF NOT EXISTS status VARCHAR(50) DEFAULT 'active';

-- =========================================
-- 6. ADDITIONAL TABLES (ALARMS, AUDIT LOGS, HEALTH)
-- =========================================
CREATE TABLE IF NOT EXISTS alarms (
    id BIGSERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    ts TIMESTAMPTZ NOT NULL,
    alarm_type VARCHAR(100),
    value DOUBLE PRECISION,
    severity VARCHAR(50),
    status VARCHAR(50) DEFAULT 'active'
);

CREATE TABLE IF NOT EXISTS meter_health (
    id SERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    last_seen TIMESTAMPTZ,
    status VARCHAR(50)
);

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
-- 7. DEFAULT SEED DATA
-- =========================================
INSERT INTO organizations (id, name, industry) VALUES 
(1, 'Apex Manufacturing Ltd.', 'Manufacturing'),
(2, 'Vertex Commercial Parks', 'Real Estate')
ON CONFLICT (id) DO NOTHING;

-- Assign all your existing meters to Org 1 so they show up for the admin
UPDATE meters SET organization_id = 1 WHERE organization_id IS NULL;

-- Create default Super Admin (Password: Admin@123)
INSERT INTO users (id, name, email, password_hash) VALUES 
(1, 'Super Admin', 'admin@sycon.io', '$2a$10$j96hw3bgKdWiHyl5IgyjTOyTFzyudgUyrRheALnz4aZy6EhIuZEGu')
ON CONFLICT (id) DO NOTHING;

INSERT INTO user_organization_roles (user_id, organization_id, role_id) VALUES 
(1, 1, 1),
(1, 2, 1)
ON CONFLICT DO NOTHING;

-- Fix auto-increment sequences just in case
SELECT setval('organizations_id_seq', (SELECT MAX(id) FROM organizations));
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('roles_id_seq', (SELECT MAX(id) FROM roles));

-- =========================================
-- 8. ENERGY READINGS (MISSING IN DUMP)
-- =========================================
CREATE TABLE IF NOT EXISTS energy_readings (
    id BIGSERIAL PRIMARY KEY,
    meter_id INT REFERENCES meters(id) ON DELETE CASCADE,
    ts TIMESTAMPTZ NOT NULL,
    kwh_import DOUBLE PRECISION,
    kwh_export DOUBLE PRECISION,
    kvah DOUBLE PRECISION
);

-- Note: You might want to run an INSERT ... SELECT to compute basic energy
-- from meter_readings if you don't have a dedicated energy stream.
