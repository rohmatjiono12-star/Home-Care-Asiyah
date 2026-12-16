-- Expand the staging schema to preserve legacy patient, medicine and finance fields.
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

CREATE TABLE IF NOT EXISTS medical_actions (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  action TEXT NOT NULL,
  dispensed_meds TEXT NOT NULL DEFAULT '[]',
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lab_catalog (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  alkes_id TEXT REFERENCES inventory(id) ON DELETE SET NULL,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS lab_tests (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  medical_action_id TEXT REFERENCES medical_actions(id) ON DELETE SET NULL,
  code TEXT,
  test_name TEXT NOT NULL,
  result TEXT,
  price INTEGER NOT NULL DEFAULT 0,
  alkes_id TEXT REFERENCES inventory(id) ON DELETE SET NULL,
  actor TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id TEXT PRIMARY KEY,
  transaction_date TEXT NOT NULL,
  transaction_type TEXT NOT NULL,
  category TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  amount REAL NOT NULL DEFAULT 0 CHECK (amount >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_medical_actions_patient ON medical_actions(patient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_lab_tests_patient ON lab_tests(patient_id, created_at);
CREATE INDEX IF NOT EXISTS idx_finance_date ON finance_transactions(transaction_date);
