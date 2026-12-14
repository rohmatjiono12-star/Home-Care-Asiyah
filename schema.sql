-- Initial staging schema. Do not load real patient data until authentication,
-- role-based authorization, audit, backup and privacy review are completed.
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS patients (
  id TEXT PRIMARY KEY,
  medical_record_no TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  birth_date TEXT,
  sex TEXT CHECK (sex IN ('L','P') OR sex IS NULL),
  phone TEXT,
  address TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS medical_records (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  visit_date TEXT NOT NULL,
  complaint TEXT,
  assessment TEXT,
  treatment TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS lab_results (
  id TEXT PRIMARY KEY,
  patient_id TEXT NOT NULL REFERENCES patients(id) ON DELETE RESTRICT,
  medical_record_id TEXT REFERENCES medical_records(id) ON DELETE SET NULL,
  test_name TEXT NOT NULL,
  result TEXT,
  unit TEXT,
  examined_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS inventory (
  id TEXT PRIMARY KEY,
  item_code TEXT NOT NULL UNIQUE,
  item_name TEXT NOT NULL,
  category TEXT,
  unit TEXT,
  stock REAL NOT NULL DEFAULT 0 CHECK (stock >= 0),
  minimum_stock REAL NOT NULL DEFAULT 0,
  purchase_price INTEGER NOT NULL DEFAULT 0,
  sale_price INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS cash_transactions (
  id TEXT PRIMARY KEY,
  transaction_date TEXT NOT NULL DEFAULT (datetime('now')),
  patient_id TEXT REFERENCES patients(id) ON DELETE SET NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('income','expense')),
  description TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS audit_log (
  id TEXT PRIMARY KEY,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_patients_name ON patients(full_name);
CREATE INDEX IF NOT EXISTS idx_records_patient_date ON medical_records(patient_id, visit_date);
CREATE INDEX IF NOT EXISTS idx_lab_patient_date ON lab_results(patient_id, examined_at);
CREATE INDEX IF NOT EXISTS idx_cash_date ON cash_transactions(transaction_date);
