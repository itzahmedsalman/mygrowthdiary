-- MyGrowthDiary PostgreSQL Schema (CSE 224 DBMS Lab)
-- Drop tables in reverse dependency order for clean resets
DROP TABLE IF EXISTS academic_records CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users table (Authentication foundation)
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Academic Records table (Matches GET/POST /api/academic-records)
CREATE TABLE academic_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  semester VARCHAR(50) NOT NULL,
  cgpa NUMERIC(3, 2) NOT NULL CHECK (cgpa >= 0.00 AND cgpa <= 4.00),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, semester)
);