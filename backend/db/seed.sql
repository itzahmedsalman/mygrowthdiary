-- MyGrowthDiary Complete Seed Data (Safe demo records - NO real passwords/secrets)

-- 1. Seed User
INSERT INTO users (name, email, password_hash)
VALUES (
  'Salman Ahmed',
  'salman@example.com',
  '$2b$10$DUMMY_HASH_FOR_SEED_ONLY_NOT_A_REAL_PASSWORD'
);

-- 2. Seed Academic Records
INSERT INTO academic_records (user_id, semester, cgpa, recorded_at)
VALUES
  (1, 'Semester 1', 3.45, '2025-06-15T10:00:00Z'),
  (1, 'Semester 2', 3.62, '2025-12-20T10:00:00Z'),
  (1, 'Semester 3', 3.75, '2026-06-18T10:00:00Z');

-- 3. Seed Skills (Note: C++ is inactive for >7 days to test Development Health rules)
INSERT INTO skills (user_id, name, status, progress_percent, last_activity_at)
VALUES
  (1, 'PostgreSQL & SQL', 'in_progress', 70, CURRENT_TIMESTAMP - INTERVAL '1 day'),
  (1, 'C++ Problem Solving', 'in_progress', 45, CURRENT_TIMESTAMP - INTERVAL '12 days'),
  (1, 'Git & GitHub', 'completed', 100, CURRENT_TIMESTAMP - INTERVAL '3 days');

INSERT INTO skill_topics (skill_id, title, is_completed)
VALUES
  (1, 'Normalized Schema Design', true),
  (1, 'JOINs and Aggregations', true),
  (1, 'Indexing and Query Optimization', false),
  (2, 'STL Containers', true),
  (2, 'Dynamic Programming', false),
  (3, 'Branching and Pull Requests', true);

-- 4. Seed Projects (Note: Campus Event Portal has no progress for >14 days)
INSERT INTO projects (user_id, name, status, last_progress_at)
VALUES
  (1, 'MyGrowthDiary', 'active', CURRENT_TIMESTAMP - INTERVAL '1 day'),
  (1, 'Campus Event Portal', 'active', CURRENT_TIMESTAMP - INTERVAL '18 days');

INSERT INTO project_milestones (project_id, title, is_completed)
VALUES
  (1, 'Define API Contract', true),
  (1, 'Build PostgreSQL Schema & Seed', true),
  (1, 'Implement Express REST Endpoints', false),
  (2, 'Database ER Diagram', true),
  (2, 'Build Event Registration API', false);

-- 5. Seed Research
INSERT INTO research (user_id, title, status, last_activity_at)
VALUES
  (1, 'AI-Assisted Student Progress Analytics', 'literature_review', CURRENT_TIMESTAMP - INTERVAL '5 days');

INSERT INTO research_milestones (research_id, title, is_completed)
VALUES
  (1, 'Collect 10 base papers', true),
  (1, 'Write literature review summary', false);

-- 6. Seed Achievements
INSERT INTO achievements (user_id, title, date, description)
VALUES
  (1, 'Dean''s Merit List', '2026-07-01', 'Achieved 3.75 CGPA in Semester 3'),
  (1, 'Intra-University Programming Contest Finalist', '2026-09-15', 'Ranked in top 10 teams solving C++ and algorithm challenges');

-- 7. Seed Activity & Timeline Logs (Distinct 'activity' vs 'timeline' entries)
INSERT INTO activity_logs (user_id, entry_type, category, title, occurred_at)
VALUES
  (1, 'activity', 'skill', 'Completed topic: JOINs and Aggregations in PostgreSQL & SQL', CURRENT_TIMESTAMP - INTERVAL '1 day'),
  (1, 'activity', 'project', 'Completed milestone: Build PostgreSQL Schema & Seed', CURRENT_TIMESTAMP - INTERVAL '1 day'),
  (1, 'timeline', 'academic', 'Recorded Semester 3 CGPA (3.75)', '2026-06-18T10:00:00Z'),
  (1, 'timeline', 'achievement', 'Earned Dean''s Merit List recognition', '2026-07-01T12:00:00Z'),
  (1, 'timeline', 'project', 'Started MyGrowthDiary DBMS Lab Project', '2026-10-13T09:00:00Z');