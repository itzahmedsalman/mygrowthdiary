-- MyGrowthDiary Complete Normalized PostgreSQL Schema (CSE 224 DBMS Lab)
DROP TABLE IF EXISTS activity_logs CASCADE;
DROP TABLE IF EXISTS achievements CASCADE;
DROP TABLE IF EXISTS research_milestones CASCADE;
DROP TABLE IF EXISTS research CASCADE;
DROP TABLE IF EXISTS project_milestones CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS skill_topics CASCADE;
DROP TABLE IF EXISTS skills CASCADE;
DROP TABLE IF EXISTS academic_records CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- 1. Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. Academic Records table
CREATE TABLE academic_records (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  semester VARCHAR(50) NOT NULL,
  cgpa NUMERIC(3, 2) NOT NULL CHECK (cgpa >= 0.00 AND cgpa <= 4.00),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, semester)
);

-- 3. Skills & Learning tables (Parent: skills, Child: skill_topics)
CREATE TABLE skills (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'in_progress' CHECK (status IN ('not_started', 'in_progress', 'completed')),
  progress_percent INTEGER NOT NULL DEFAULT 0 CHECK (progress_percent >= 0 AND progress_percent <= 100),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE skill_topics (
  id SERIAL PRIMARY KEY,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- 4. Projects tables (Parent: projects, Child: project_milestones)
CREATE TABLE projects (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(150) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'completed', 'on_hold')),
  last_progress_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE project_milestones (
  id SERIAL PRIMARY KEY,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- 5. Research tables (Parent: research, Child: research_milestones)
CREATE TABLE research (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'literature_review' CHECK (status IN ('topic_selection', 'literature_review', 'drafting', 'published')),
  last_activity_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE research_milestones (
  id SERIAL PRIMARY KEY,
  research_id INTEGER NOT NULL REFERENCES research(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  is_completed BOOLEAN NOT NULL DEFAULT FALSE
);

-- 6. Achievements table
CREATE TABLE achievements (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(150) NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL DEFAULT ''
);

-- 7. Activity & Timeline Logs table
CREATE TABLE activity_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entry_type VARCHAR(20) NOT NULL CHECK (entry_type IN ('activity', 'timeline')),
  category VARCHAR(50) NOT NULL,
  title VARCHAR(200) NOT NULL,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);