-- Migration: 001_initial_schema.sql
-- KambiCare Core Relational Schema

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(64) NOT NULL,
  facility_id VARCHAR(64),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
  id VARCHAR(64) PRIMARY KEY,
  patient_number VARCHAR(64) UNIQUE NOT NULL,
  first_name VARCHAR(128) NOT NULL,
  last_name VARCHAR(128) NOT NULL,
  phone_number VARCHAR(32) NOT NULL,
  alternative_phone VARCHAR(32),
  gender VARCHAR(16),
  age INT,
  date_of_birth VARCHAR(32),
  preferred_language VARCHAR(8) NOT NULL DEFAULT 'en',
  consent_to_contact BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_patients_search ON patients(patient_number, phone_number, first_name, last_name);

CREATE TABLE IF NOT EXISTS camps (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  location VARCHAR(255) NOT NULL,
  service_lines JSONB NOT NULL DEFAULT '[]'::jsonb,
  start_date TIMESTAMPTZ NOT NULL,
  end_date TIMESTAMPTZ NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'PLANNED',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS camp_visits (
  id VARCHAR(64) PRIMARY KEY,
  camp_id VARCHAR(64) NOT NULL REFERENCES camps(id) ON DELETE CASCADE,
  patient_id VARCHAR(64) NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  attended_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_camp_visits_camp ON camp_visits(camp_id);
CREATE INDEX IF NOT EXISTS idx_camp_visits_patient ON camp_visits(patient_id);

CREATE TABLE IF NOT EXISTS screenings (
  id VARCHAR(64) PRIMARY KEY,
  camp_visit_id VARCHAR(64) NOT NULL REFERENCES camp_visits(id) ON DELETE CASCADE,
  patient_id VARCHAR(64) NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  service_line VARCHAR(64) NOT NULL,
  systolic_bp INT,
  diastolic_bp INT,
  blood_glucose_mmol_l NUMERIC(5, 2),
  notes TEXT,
  performed_by VARCHAR(64) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_screenings_visit ON screenings(camp_visit_id);
CREATE INDEX IF NOT EXISTS idx_screenings_patient ON screenings(patient_id);

CREATE TABLE IF NOT EXISTS appointment_slots (
  id VARCHAR(64) PRIMARY KEY,
  facility_id VARCHAR(64) NOT NULL,
  facility_name VARCHAR(255) NOT NULL,
  service_line VARCHAR(64) NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  is_booked BOOLEAN NOT NULL DEFAULT FALSE,
  booked_referral_id VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_slots_available ON appointment_slots(service_line, start_time) WHERE is_booked = FALSE;

CREATE TABLE IF NOT EXISTS referrals (
  id VARCHAR(64) PRIMARY KEY,
  patient_id VARCHAR(64) NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  camp_id VARCHAR(64) NOT NULL REFERENCES camps(id) ON DELETE RESTRICT,
  camp_visit_id VARCHAR(64) REFERENCES camp_visits(id) ON DELETE SET NULL,
  service_line VARCHAR(64) NOT NULL,
  reason TEXT NOT NULL,
  priority VARCHAR(32) NOT NULL DEFAULT 'ROUTINE',
  status VARCHAR(32) NOT NULL DEFAULT 'NEW',
  assigned_officer_id VARCHAR(64),
  appointment_id VARCHAR(64) REFERENCES appointment_slots(id) ON DELETE SET NULL,
  next_action_due_on TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referrals_status ON referrals(status);
CREATE INDEX IF NOT EXISTS idx_referrals_camp ON referrals(camp_id);
CREATE INDEX IF NOT EXISTS idx_referrals_officer ON referrals(assigned_officer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_next_action ON referrals(next_action_due_on);

CREATE TABLE IF NOT EXISTS contact_attempts (
  id VARCHAR(64) PRIMARY KEY,
  referral_id VARCHAR(64) NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  actor_id VARCHAR(64) NOT NULL,
  channel VARCHAR(16) NOT NULL,
  outcome VARCHAR(64) NOT NULL,
  note TEXT,
  template_language VARCHAR(8) DEFAULT 'en',
  next_action_due_on TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_attempts_referral ON contact_attempts(referral_id);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  actor_id VARCHAR(64) NOT NULL,
  actor_role VARCHAR(64) NOT NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(64) NOT NULL,
  entity_id VARCHAR(64) NOT NULL,
  details JSONB,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
