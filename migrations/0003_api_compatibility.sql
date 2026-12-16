-- Compatibility migration for the current Home Care Asiyah API routes.
-- Apply after schema.sql and migrations/0002_authentication.sql.
-- This is additive: it preserves existing records and tables.
PRAGMA foreign_keys = ON;

ALTER TABLE patients ADD COLUMN visit_date TEXT;
ALTER TABLE patients ADD COLUMN age TEXT;
ALTER TABLE patients ADD COLUMN blood_pressure TEXT;
ALTER TABLE patients ADD COLUMN temperature TEXT;
ALTER TABLE patients ADD COLUMN weight TEXT;
ALTER TABLE patients ADD COLUMN disease_history TEXT;
ALTER TABLE patients ADD COLUMN symptom TEXT;
ALTER TABLE patients ADD COLUMN category TEXT NOT NULL DEFAULT 'Umum';
ALTER TABLE patients ADD COLUMN kb_detail TEXT;
ALTER TABLE patients ADD COLUMN next_kb_date TEXT;
ALTER TABLE patients ADD COLUMN action TEXT NOT NULL DEFAULT 'Menunggu Pemeriksaan';
ALTER TABLE patients ADD COLUMN dispensed_meds TEXT NOT NULL DEFAULT '[]';

ALTER TABLE inventory ADD COLUMN barcode TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_barcode ON inventory(barcode) WHERE barcode IS NOT NULL AND barcode <> '';

CREATE TABLE IF NOT EXISTS lab_tests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE CASCADE,
  code TEXT,
  test_name TEXT NOT NULL,
  result TEXT,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  alkes_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_lab_tests_patient_date ON lab_tests(patient_id, created_at);

CREATE TABLE IF NOT EXISTS medical_actions (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  medical_record_id TEXT REFERENCES medical_records(id) ON DELETE SET NULL,
  action_name TEXT NOT NULL,
  notes TEXT,
  price INTEGER NOT NULL DEFAULT 0 CHECK (price >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id TEXT PRIMARY KEY,
  transaction_date TEXT NOT NULL DEFAULT (datetime('now')),
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income','expense')),
  category TEXT,
  note TEXT,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_finance_transactions_date ON finance_transactions(transaction_date);

-- Keep the legacy cash ledger available; new finance API uses finance_transactions.
