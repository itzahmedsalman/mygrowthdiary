require('dotenv').config();
const express = require('express');
const cors = require('cors');
const db = require('./db');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// 1. Health check endpoint (Fixed API Contract)
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// 2. GET /api/academic-records — Fetch all semester records ordered chronologically
app.get('/api/academic-records', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"
       FROM academic_records
       WHERE user_id = 1
       ORDER BY recorded_at ASC, id ASC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({
      error: { code: 'DB_ERROR', message: err.message }
    });
  }
});

// 3. POST /api/academic-records — Validate and insert a new semester CGPA record
app.post('/api/academic-records', async (req, res) => {
  try {
    const { semester, cgpa, recordedAt } = req.body;
    const numericCgpa = Number(cgpa);

    if (!semester || typeof semester !== 'string' || !semester.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Semester name is required.' }
      });
    }

    if (cgpa === undefined || Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 4) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'CGPA must be a number between 0.00 and 4.00.' }
      });
    }

    const result = await db.query(
      `INSERT INTO academic_records (user_id, semester, cgpa, recorded_at)
       VALUES (1, $1, $2, COALESCE($3::TIMESTAMPTZ, CURRENT_TIMESTAMP))
       RETURNING id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"`,
      [semester.trim(), numericCgpa, recordedAt || null]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'DUPLICATE_SEMESTER', message: 'A record for this semester already exists.' }
      });
    }
    res.status(500).json({
      error: { code: 'DB_ERROR', message: err.message }
    });
  }
});

// 4. GET /api/skills — Fetch all skills with nested topics using LEFT JOIN & json_agg
app.get('/api/skills', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         s.id,
         s.name,
         s.status,
         s.progress_percent AS "progressPercent",
         s.last_activity_at AS "lastActivityAt",
         COALESCE(
           json_agg(
             json_build_object(
               'id', st.id,
               'title', st.title,
               'isCompleted', st.is_completed
             ) ORDER BY st.id ASC
           ) FILTER (WHERE st.id IS NOT NULL),
           '[]'::json
         ) AS topics
       FROM skills s
       LEFT JOIN skill_topics st ON st.skill_id = s.id
       WHERE s.user_id = 1
       GROUP BY s.id
       ORDER BY s.id ASC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({
      error: { code: 'DB_ERROR', message: err.message }
    });
  }
});

// 5. POST /api/skills — Validate and create a skill (plus optional topics)
app.post('/api/skills', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { name, status = 'in_progress', progressPercent = 0, topics = [] } = req.body;
    const numericProgress = Number(progressPercent);
    const validStatuses = ['not_started', 'in_progress', 'completed'];

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Skill name is required.' }
      });
    }

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid status value.' }
      });
    }

    if (Number.isNaN(numericProgress) || numericProgress < 0 || numericProgress > 100) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'progressPercent must be between 0 and 100.' }
      });
    }

    await client.query('BEGIN');

    const skillRes = await client.query(
      `INSERT INTO skills (user_id, name, status, progress_percent, last_activity_at)
       VALUES (1, $1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, name, status, progress_percent AS "progressPercent", last_activity_at AS "lastActivityAt"`,
      [name.trim(), status, numericProgress]
    );

    const newSkill = skillRes.rows[0];
    const insertedTopics = [];

    if (Array.isArray(topics)) {
      for (const t of topics) {
        const topicTitle = typeof t === 'string' ? t : t?.title;
        const isCompleted = typeof t === 'object' && Boolean(t?.isCompleted);
        if (topicTitle && topicTitle.trim()) {
          const tRes = await client.query(
            `INSERT INTO skill_topics (skill_id, title, is_completed)
             VALUES ($1, $2, $3)
             RETURNING id, title, is_completed AS "isCompleted"`,
            [newSkill.id, topicTitle.trim(), isCompleted]
          );
          insertedTopics.push(tRes.rows[0]);
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ ...newSkill, topics: insertedTopics });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({
      error: { code: 'DB_ERROR', message: err.message }
    });
  } finally {
    client.release();
  }
});

// Consistent 404 handler for unknown routes
app.use((req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: `Route ${req.method} ${req.originalUrl} not found`
    }
  });
});

app.listen(PORT, () => {
  console.log(`MyGrowthDiary backend running on http://localhost:${PORT}`);
});