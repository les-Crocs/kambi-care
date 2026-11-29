-- Migration: 002_extended_features.sql
-- Communication Logs and Laboratory Orders Tracking

CREATE TABLE IF NOT EXISTS communication_logs (
  id VARCHAR(64) PRIMARY KEY,
  referral_id VARCHAR(64) NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  patient_id VARCHAR(64) NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  channel VARCHAR(16) NOT NULL DEFAULT 'sms',
  direction VARCHAR(16) NOT NULL DEFAULT 'outbound',
  recipient_phone VARCHAR(32) NOT NULL,
  message TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'QUEUED',
  provider_ref VARCHAR(128),
  sent_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_communication_logs_referral ON communication_logs(referral_id);
CREATE INDEX IF NOT EXISTS idx_communication_logs_status ON communication_logs(status);

CREATE TABLE IF NOT EXISTS lab_orders (
  id VARCHAR(64) PRIMARY KEY,
  referral_id VARCHAR(64) NOT NULL REFERENCES referrals(id) ON DELETE CASCADE,
  patient_id VARCHAR(64) NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  test_type VARCHAR(128) NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'ORDERED',
  ordered_by VARCHAR(64) NOT NULL,
  ordered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  sample_collected_at TIMESTAMPTZ,
  result_ready_at TIMESTAMPTZ,
  result_value TEXT,
  result_interpretation VARCHAR(32),
  patient_notified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_lab_orders_referral ON lab_orders(referral_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_patient ON lab_orders(patient_id);
CREATE INDEX IF NOT EXISTS idx_lab_orders_status ON lab_orders(status);
