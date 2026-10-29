-- MyGrowthDiary Initial Seed Data (Safe demo records - NO real passwords/secrets)

INSERT INTO users (name, email, password_hash)
VALUES (
  'Salman Ahmed',
  'salman@example.com',
  '$2b$10$DUMMY_HASH_FOR_SEED_ONLY_NOT_A_REAL_PASSWORD'
);

INSERT INTO academic_records (user_id, semester, cgpa, recorded_at)
VALUES
  (1, 'Semester 1', 3.45, '2025-06-15T10:00:00Z'),
  (1, 'Semester 2', 3.62, '2025-12-20T10:00:00Z'),
  (1, 'Semester 3', 3.75, '2026-06-18T10:00:00Z');