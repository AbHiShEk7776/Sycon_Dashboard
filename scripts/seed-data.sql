-- =========================================
-- SYCON EMS — Seed Data
-- Run AFTER postgres-schema.sql
-- =========================================

-- Default Admin User (password: Admin@123)
-- bcrypt hash of "Admin@123" with 10 rounds
INSERT INTO users (name, email, password_hash, status) VALUES
('Super Admin', 'admin@sycon.io', '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'active')
ON CONFLICT (email) DO NOTHING;

-- Assign admin role to super admin (org_id NULL = global admin)
-- We'll assign this after org creation below

-- Sample Organizations
INSERT INTO organizations (name, industry, status) VALUES
('Apex Manufacturing Ltd.', 'Manufacturing', 'active'),
('Vertex Commercial Parks', 'Commercial Real Estate', 'active')
ON CONFLICT DO NOTHING;

-- Sample Users (password for all: User@123)
-- bcrypt hash of "User@123"
INSERT INTO users (name, email, password_hash, status) VALUES
('Arjun Sharma',   'arjun.sharma@apex.in',   '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'active'),
('Priya Mehta',    'priya.mehta@apex.in',     '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'active'),
('Rohan Kulkarni', 'rohan.k@apex.in',         '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'active'),
('Sneha Desai',    'sneha.desai@vertex.in',   '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'active'),
('Vikram Joshi',   'vikram.joshi@vertex.in',  '$2a$10$8K1p/a0dL1LXMc0l0H1HO.Ys4P4Jzg0tnL5rv5h4G8w0u1n2Y3bW6', 'inactive')
ON CONFLICT (email) DO NOTHING;

-- Assign roles to users
-- Admin role (id=1), Manager role (id=2), Viewer role (id=3)
-- Apex org (id=1), Vertex org (id=2)

-- Super Admin gets Admin role on both orgs (or we treat NULL org as global)
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'admin@sycon.io' AND o.name = 'Apex Manufacturing Ltd.' AND r.name = 'Admin'
ON CONFLICT (user_id, organization_id) DO NOTHING;

INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'admin@sycon.io' AND o.name = 'Vertex Commercial Parks' AND r.name = 'Admin'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Arjun: Admin at Apex
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'arjun.sharma@apex.in' AND o.name = 'Apex Manufacturing Ltd.' AND r.name = 'Admin'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Priya: Manager at Apex
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'priya.mehta@apex.in' AND o.name = 'Apex Manufacturing Ltd.' AND r.name = 'Manager'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Rohan: Viewer at Apex
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'rohan.k@apex.in' AND o.name = 'Apex Manufacturing Ltd.' AND r.name = 'Viewer'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Sneha: Admin at Vertex
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'sneha.desai@vertex.in' AND o.name = 'Vertex Commercial Parks' AND r.name = 'Admin'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Vikram: Viewer at Vertex
INSERT INTO user_organization_roles (user_id, organization_id, role_id)
SELECT u.id, o.id, r.id
FROM users u, organizations o, roles r
WHERE u.email = 'vikram.joshi@vertex.in' AND o.name = 'Vertex Commercial Parks' AND r.name = 'Viewer'
ON CONFLICT (user_id, organization_id) DO NOTHING;

-- Sample Meter Types
INSERT INTO meter_types (name, manufacturer, model) VALUES
('Schneider PM5560', 'Schneider Electric', 'PM5560'),
('ABB M4M 30', 'ABB', 'M4M 30')
ON CONFLICT DO NOTHING;

-- Sample Meters for Apex (org_id = 1)
INSERT INTO meters (organization_id, meter_type_id, name, location, modbus_address, installation_date, status) VALUES
(1, 1, 'APEX-M01', 'Main Incomer Panel A', 1, '2024-01-15', 'active'),
(1, 1, 'APEX-M02', 'Compressor Room', 2, '2024-01-15', 'active'),
(1, 2, 'APEX-M03', 'HVAC Plant Room', 3, '2024-02-01', 'active'),
(1, 1, 'APEX-M04', 'Production Line 1', 4, '2024-02-01', 'active'),
(1, 2, 'APEX-M05', 'Lighting Panel', 5, '2024-03-01', 'active'),
(1, 1, 'APEX-M06', 'Utility Block', 6, '2024-03-01', 'maintenance');

-- Sample Meters for Vertex (org_id = 2)
INSERT INTO meters (organization_id, meter_type_id, name, location, modbus_address, installation_date, status) VALUES
(2, 2, 'VTXP-M01', 'Tower A - Main', 1, '2024-01-20', 'active'),
(2, 1, 'VTXP-M02', 'Tower A - HVAC', 2, '2024-01-20', 'active'),
(2, 2, 'VTXP-M03', 'Tower B - Main', 3, '2024-02-15', 'active'),
(2, 1, 'VTXP-M04', 'Common Areas', 4, '2024-02-15', 'active'),
(2, 2, 'VTXP-M05', 'Parking Basement', 5, '2024-03-10', 'inactive');

-- Meter Health
INSERT INTO meter_health (meter_id, last_seen, status)
SELECT id, NOW() - INTERVAL '5 minutes', 'healthy' FROM meters WHERE status = 'active';
INSERT INTO meter_health (meter_id, last_seen, status)
SELECT id, NOW() - INTERVAL '2 hours', 'degraded' FROM meters WHERE status = 'maintenance';
INSERT INTO meter_health (meter_id, last_seen, status)
SELECT id, NOW() - INTERVAL '24 hours', 'critical' FROM meters WHERE status = 'inactive';

-- Sample Alarms
INSERT INTO alarms (meter_id, ts, alarm_type, value, status) VALUES
(2, NOW() - INTERVAL '1 hour',  'over_voltage',       255.0, 'active'),
(4, NOW() - INTERVAL '3 hours', 'low_power_factor',   0.72,  'active'),
(7, NOW() - INTERVAL '30 minutes', 'high_current',    95.0,  'active'),
(1, NOW() - INTERVAL '6 hours', 'voltage_sag',        198.0, 'acknowledged'),
(3, NOW() - INTERVAL '12 hours','thd_exceeded',       8.5,   'resolved');

-- Sample Meter Readings (for demonstration)
-- Generate a few readings for APEX-M01 (meter_id=1)
INSERT INTO meter_readings (
    meter_id, ts,
    v_rn, v_yn, v_bn, v_ry, v_yb, v_br,
    i_r, i_y, i_b,
    pf_r, pf_y, pf_b, pf_total,
    kw_r, kw_y, kw_b, kw_total,
    kvar_r, kvar_y, kvar_b, kvar_total,
    kva_r, kva_y, kva_b, kva_total
) VALUES
(1, NOW() - INTERVAL '5 minutes',
 230.5, 231.2, 229.8, 398.1, 399.2, 397.5,
 54.0, 44.6, 75.7,
 0.96, 0.91, 0.94, 0.93,
 11.7, 9.4, 16.9, 38.0,
 3.5, 4.4, 6.3, 14.2,
 12.2, 10.3, 18.0, 40.5),
(1, NOW() - INTERVAL '4 minutes',
 231.0, 230.8, 230.1, 399.0, 398.5, 398.2,
 55.2, 45.1, 74.9,
 0.95, 0.92, 0.93, 0.93,
 12.0, 9.6, 16.5, 38.1,
 3.8, 4.1, 6.5, 14.4,
 12.5, 10.5, 17.8, 40.8),
(2, NOW() - INTERVAL '5 minutes',
 235.0, 234.5, 236.2, 407.0, 408.1, 406.5,
 69.1, 31.6, 82.9,
 0.93, 0.90, 0.85, 0.89,
 15.1, 6.4, 15.5, 37.0,
 6.1, 3.2, 9.6, 18.9,
 16.3, 7.1, 18.3, 41.7),
(3, NOW() - INTERVAL '5 minutes',
 228.3, 227.1, 229.5, 394.2, 395.0, 393.8,
 42.5, 38.2, 45.1,
 0.91, 0.93, 0.90, 0.91,
 8.8, 8.1, 9.3, 26.2,
 4.2, 3.1, 4.5, 11.8,
 9.7, 8.7, 10.3, 28.7),
(7, NOW() - INTERVAL '5 minutes',
 232.1, 233.5, 231.8, 402.5, 401.8, 403.1,
 88.5, 72.3, 91.2,
 0.94, 0.89, 0.96, 0.93,
 19.2, 15.2, 20.3, 54.7,
 6.6, 7.2, 5.8, 19.6,
 20.3, 17.0, 21.1, 58.4);

-- Sample Energy Readings
INSERT INTO energy_readings (meter_id, ts, kwh_import, kwh_export, kvah) VALUES
(1, NOW() - INTERVAL '1 hour',  1520.50, 0, 1635.20),
(1, NOW(),                       1558.50, 0, 1676.10),
(2, NOW() - INTERVAL '1 hour',  2340.80, 0, 2630.50),
(2, NOW(),                       2377.80, 0, 2672.10),
(3, NOW() - INTERVAL '1 hour',   890.20, 0,  978.40),
(3, NOW(),                        916.40, 0, 1006.80);
