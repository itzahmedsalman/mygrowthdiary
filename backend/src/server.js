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


// 6. GET /api/projects — Fetch all projects with nested milestones
app.get('/api/projects', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         p.id,
         p.name,
         p.status,
         p.last_progress_at AS "lastProgressAt",
         COALESCE(
           json_agg(
             json_build_object(
               'id', pm.id,
               'title', pm.title,
               'isCompleted', pm.is_completed
             ) ORDER BY pm.id ASC
           ) FILTER (WHERE pm.id IS NOT NULL),
           '[]'::json
         ) AS milestones
       FROM projects p
       LEFT JOIN project_milestones pm ON pm.project_id = p.id
       WHERE p.user_id = 1
       GROUP BY p.id
       ORDER BY p.id ASC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// 7. POST /api/projects — Validate and create a project (plus optional milestones)
app.post('/api/projects', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { name, status = 'active', milestones = [] } = req.body;
    const validStatuses = ['planned', 'active', 'completed', 'on_hold'];

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Project name is required.' }
      });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid project status.' }
      });
    }

    await client.query('BEGIN');
    const projRes = await client.query(
      `INSERT INTO projects (user_id, name, status, last_progress_at)
       VALUES (1, $1, $2, CURRENT_TIMESTAMP)
       RETURNING id, name, status, last_progress_at AS "lastProgressAt"`,
      [name.trim(), status]
    );
    const newProject = projRes.rows[0];
    const insertedMilestones = [];

    if (Array.isArray(milestones)) {
      for (const m of milestones) {
        const mTitle = typeof m === 'string' ? m : m?.title;
        const isCompleted = typeof m === 'object' && Boolean(m?.isCompleted);
        if (mTitle && mTitle.trim()) {
          const mRes = await client.query(
            `INSERT INTO project_milestones (project_id, title, is_completed)
             VALUES ($1, $2, $3)
             RETURNING id, title, is_completed AS "isCompleted"`,
            [newProject.id, mTitle.trim(), isCompleted]
          );
          insertedMilestones.push(mRes.rows[0]);
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ ...newProject, milestones: insertedMilestones });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  } finally {
    client.release();
  }
});

// 8. GET /api/research — Fetch all research records with nested milestones
app.get('/api/research', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT
         r.id,
         r.title,
         r.status,
         r.last_activity_at AS "lastActivityAt",
         COALESCE(
           json_agg(
             json_build_object(
               'id', rm.id,
               'title', rm.title,
               'isCompleted', rm.is_completed
             ) ORDER BY rm.id ASC
           ) FILTER (WHERE rm.id IS NOT NULL),
           '[]'::json
         ) AS milestones
       FROM research r
       LEFT JOIN research_milestones rm ON rm.research_id = r.id
       WHERE r.user_id = 1
       GROUP BY r.id
       ORDER BY r.id ASC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// 9. POST /api/research — Validate and create a research record (plus optional milestones)
app.post('/api/research', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const { title, status = 'literature_review', milestones = [] } = req.body;
    const validStatuses = ['topic_selection', 'literature_review', 'drafting', 'published'];

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Research title is required.' }
      });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Invalid research status.' }
      });
    }

    await client.query('BEGIN');
    const resRecord = await client.query(
      `INSERT INTO research (user_id, title, status, last_activity_at)
       VALUES (1, $1, $2, CURRENT_TIMESTAMP)
       RETURNING id, title, status, last_activity_at AS "lastActivityAt"`,
      [title.trim(), status]
    );
    const newResearch = resRecord.rows[0];
    const insertedMilestones = [];

    if (Array.isArray(milestones)) {
      for (const m of milestones) {
        const mTitle = typeof m === 'string' ? m : m?.title;
        const isCompleted = typeof m === 'object' && Boolean(m?.isCompleted);
        if (mTitle && mTitle.trim()) {
          const mRes = await client.query(
            `INSERT INTO research_milestones (research_id, title, is_completed)
             VALUES ($1, $2, $3)
             RETURNING id, title, is_completed AS "isCompleted"`,
            [newResearch.id, mTitle.trim(), isCompleted]
          );
          insertedMilestones.push(mRes.rows[0]);
        }
      }
    }

    await client.query('COMMIT');
    res.status(201).json({ ...newResearch, milestones: insertedMilestones });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  } finally {
    client.release();
  }
});

// 10. GET /api/achievements — Fetch all achievement records ordered by date
app.get('/api/achievements', async (req, res) => {
  try {
    const result = await db.query(
      `SELECT id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description
       FROM achievements
       WHERE user_id = 1
       ORDER BY date DESC, id DESC`
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// 11. POST /api/achievements — Validate and create an achievement record
app.post('/api/achievements', async (req, res) => {
  try {
    const { title, date, description = '' } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Achievement title is required.' }
      });
    }
    if (!date || Number.isNaN(Date.parse(date))) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'A valid date (YYYY-MM-DD) is required.' }
      });
    }

    const result = await db.query(
      `INSERT INTO achievements (user_id, title, date, description)
       VALUES (1, $1, $2, $3)
       RETURNING id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description`,
      [title.trim(), date, description.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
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