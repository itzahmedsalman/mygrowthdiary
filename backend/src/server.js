require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const db = require('./db');
const {
  buildHealthAndNextSteps,
  buildDashboardData,
  buildReportSummary
} = require('./analytics');

const app = express();
const PORT = process.env.PORT || 5000;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, key] = storedHash.split(':');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(key, 'hex'), Buffer.from(derivedKey, 'hex'));
}

function generateToken(user) {
  const payload = Buffer.from(
    JSON.stringify({ id: user.id, email: user.email, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })
  ).toString('base64url');
  const secret = process.env.JWT_SECRET || 'dev_fallback_secret';
  const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

function getAuthenticatedUserId(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const [payload, signature] = token.split('.');
    if (payload && signature) {
      const secret = process.env.JWT_SECRET || 'dev_fallback_secret';
      const expected = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
      if (signature === expected) {
        try {
          const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
          if (decoded && decoded.id) {
            return Number(decoded.id);
          }
        } catch (_) {
          // fall through
        }
      }
    }
  }
  const headerUserId = Number(req.headers['x-user-id']);
  if (!Number.isNaN(headerUserId) && headerUserId > 0) {
    return headerUserId;
  }
  return 1;
}

app.use(cors());
app.use(express.json());

// 1. Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Auth: Register
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Name is required.' }
      });
    }
    if (!email || typeof email !== 'string' || !email.includes('@')) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'A valid email is required.' }
      });
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Password must be at least 6 characters.' }
      });
    }

    const passwordHash = hashPassword(password);
    const result = await db.query(
      `INSERT INTO users (name, email, password_hash)
       VALUES ($1, $2, $3)
       RETURNING id, name, email`,
      [name.trim(), email.trim().toLowerCase(), passwordHash]
    );

    const user = result.rows[0];
    const token = generateToken(user);
    res.status(201).json({ user, token });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' }
      });
    }
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// Auth: Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'Email and password are required.' }
      });
    }

    const result = await db.query(
      `SELECT id, name, email, password_hash
       FROM users
       WHERE email = $1`,
      [String(email).trim().toLowerCase()]
    );

    const userRow = result.rows[0];
    if (!userRow || !verifyPassword(String(password), userRow.password_hash)) {
      return res.status(401).json({
        error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' }
      });
    }

    const user = { id: userRow.id, name: userRow.name, email: userRow.email };
    const token = generateToken(user);
    res.status(200).json({ user, token });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// ACADEMIC RECORDS (GET, POST, PUT, DELETE)
// ==============================

app.get('/api/academic-records', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const result = await db.query(
      `SELECT id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"
       FROM academic_records
       WHERE user_id = $1
       ORDER BY recorded_at ASC, id ASC`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/academic-records', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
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
       VALUES ($1, $2, $3, COALESCE($4::TIMESTAMPTZ, CURRENT_TIMESTAMP))
       RETURNING id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"`,
      [userId, semester.trim(), numericCgpa, recordedAt || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'DUPLICATE_SEMESTER', message: 'A record for this semester already exists.' }
      });
    }
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.put('/api/academic-records/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const recordId = Number(req.params.id);
    const { semester, cgpa } = req.body;
    const numericCgpa = Number(cgpa);

    if (!semester || !String(semester).trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Semester is required.' } });
    }
    if (Number.isNaN(numericCgpa) || numericCgpa < 0 || numericCgpa > 4) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'CGPA must be 0.00 - 4.00.' } });
    }

    const result = await db.query(
      `UPDATE academic_records
       SET semester = $1, cgpa = $2
       WHERE id = $3 AND user_id = $4
       RETURNING id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"`,
      [String(semester).trim(), numericCgpa, recordId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Academic record not found.' } });
    }
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.delete('/api/academic-records/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const recordId = Number(req.params.id);
    const result = await db.query(
      `DELETE FROM academic_records WHERE id = $1 AND user_id = $2 RETURNING id`,
      [recordId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Academic record not found.' } });
    }
    res.status(200).json({ deleted: true, id: recordId });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// SKILLS (GET, POST, PUT, DELETE)
// ==============================

app.get('/api/skills', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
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
       WHERE s.user_id = $1
       GROUP BY s.id
       ORDER BY s.id ASC`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/skills', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const userId = getAuthenticatedUserId(req);
    const { name, status = 'in_progress', progressPercent = 0, topics = [] } = req.body;
    const numericProgress = Number(progressPercent);
    const validStatuses = ['not_started', 'in_progress', 'completed'];

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Skill name is required.' } });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid status value.' } });
    }
    if (Number.isNaN(numericProgress) || numericProgress < 0 || numericProgress > 100) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'progressPercent must be 0-100.' } });
    }

    await client.query('BEGIN');
    const skillRes = await client.query(
      `INSERT INTO skills (user_id, name, status, progress_percent, last_activity_at)
       VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP)
       RETURNING id, name, status, progress_percent AS "progressPercent", last_activity_at AS "lastActivityAt"`,
      [userId, name.trim(), status, numericProgress]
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
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  } finally {
    client.release();
  }
});

app.put('/api/skills/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const skillId = Number(req.params.id);
    const { name, status, progressPercent } = req.body;
    const validStatuses = ['not_started', 'in_progress', 'completed'];

    const existingRes = await db.query(
      `SELECT id, name, status, progress_percent FROM skills WHERE id = $1 AND user_id = $2`,
      [skillId, userId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Skill not found.' } });
    }

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    let nextProgress =
      progressPercent !== undefined ? Number(progressPercent) : Number(existing.progress_percent);
    let nextStatus = status !== undefined ? status : existing.status;

    if (!nextName) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Skill name is required.' } });
    }
    if (!validStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid status value.' } });
    }
    if (Number.isNaN(nextProgress) || nextProgress < 0 || nextProgress > 100) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Progress must be 0-100.' } });
    }
    if (nextStatus === 'completed') nextProgress = 100;
    if (nextProgress === 100 && status === undefined) nextStatus = 'completed';

    const result = await db.query(
      `UPDATE skills
       SET name = $1, status = $2, progress_percent = $3, last_activity_at = CURRENT_TIMESTAMP
       WHERE id = $4 AND user_id = $5
       RETURNING id, name, status, progress_percent AS "progressPercent", last_activity_at AS "lastActivityAt"`,
      [nextName, nextStatus, nextProgress, skillId, userId]
    );
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.delete('/api/skills/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const skillId = Number(req.params.id);
    const result = await db.query(
      `DELETE FROM skills WHERE id = $1 AND user_id = $2 RETURNING id`,
      [skillId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Skill not found.' } });
    }
    res.status(200).json({ deleted: true, id: skillId });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// PROJECTS (GET, POST, PUT, DELETE)
// ==============================

app.get('/api/projects', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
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
       WHERE p.user_id = $1
       GROUP BY p.id
       ORDER BY p.id ASC`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/projects', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const userId = getAuthenticatedUserId(req);
    const { name, status = 'active', milestones = [] } = req.body;
    const validStatuses = ['planned', 'active', 'completed', 'on_hold'];

    if (!name || typeof name !== 'string' || !name.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Project name is required.' } });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid project status.' } });
    }

    await client.query('BEGIN');
    const projRes = await client.query(
      `INSERT INTO projects (user_id, name, status, last_progress_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, name, status, last_progress_at AS "lastProgressAt"`,
      [userId, name.trim(), status]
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

app.put('/api/projects/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const projectId = Number(req.params.id);
    const { name, status } = req.body;
    const validStatuses = ['planned', 'active', 'completed', 'on_hold'];

    const existingRes = await db.query(
      `SELECT id, name, status FROM projects WHERE id = $1 AND user_id = $2`,
      [projectId, userId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found.' } });
    }

    const nextName = name !== undefined ? String(name).trim() : existing.name;
    const nextStatus = status !== undefined ? status : existing.status;

    if (!nextName) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Project name is required.' } });
    }
    if (!validStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid project status.' } });
    }

    const result = await db.query(
      `UPDATE projects
       SET name = $1, status = $2, last_progress_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND user_id = $4
       RETURNING id, name, status, last_progress_at AS "lastProgressAt"`,
      [nextName, nextStatus, projectId, userId]
    );
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.delete('/api/projects/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const projectId = Number(req.params.id);
    const result = await db.query(
      `DELETE FROM projects WHERE id = $1 AND user_id = $2 RETURNING id`,
      [projectId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Project not found.' } });
    }
    res.status(200).json({ deleted: true, id: projectId });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// RESEARCH (GET, POST, PUT, DELETE)
// ==============================

app.get('/api/research', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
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
       WHERE r.user_id = $1
       GROUP BY r.id
       ORDER BY r.id ASC`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/research', async (req, res) => {
  const client = await db.pool.connect();
  try {
    const userId = getAuthenticatedUserId(req);
    const { title, status = 'literature_review', milestones = [] } = req.body;
    const validStatuses = ['topic_selection', 'literature_review', 'drafting', 'published'];

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Research title is required.' } });
    }
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid research status.' } });
    }

    await client.query('BEGIN');
    const resRecord = await client.query(
      `INSERT INTO research (user_id, title, status, last_activity_at)
       VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
       RETURNING id, title, status, last_activity_at AS "lastActivityAt"`,
      [userId, title.trim(), status]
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

app.put('/api/research/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const researchId = Number(req.params.id);
    const { title, status } = req.body;
    const validStatuses = ['topic_selection', 'literature_review', 'drafting', 'published'];

    const existingRes = await db.query(
      `SELECT id, title, status FROM research WHERE id = $1 AND user_id = $2`,
      [researchId, userId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Research record not found.' } });
    }

    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    const nextStatus = status !== undefined ? status : existing.status;

    if (!nextTitle) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Title is required.' } });
    }
    if (!validStatuses.includes(nextStatus)) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid status.' } });
    }

    const result = await db.query(
      `UPDATE research
       SET title = $1, status = $2, last_activity_at = CURRENT_TIMESTAMP
       WHERE id = $3 AND user_id = $4
       RETURNING id, title, status, last_activity_at AS "lastActivityAt"`,
      [nextTitle, nextStatus, researchId, userId]
    );
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.delete('/api/research/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const researchId = Number(req.params.id);
    const result = await db.query(
      `DELETE FROM research WHERE id = $1 AND user_id = $2 RETURNING id`,
      [researchId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Research record not found.' } });
    }
    res.status(200).json({ deleted: true, id: researchId });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// ACHIEVEMENTS (GET, POST, PUT, DELETE)
// ==============================

app.get('/api/achievements', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const result = await db.query(
      `SELECT id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description
       FROM achievements
       WHERE user_id = $1
       ORDER BY date DESC, id DESC`,
      [userId]
    );
    res.status(200).json(result.rows);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/achievements', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { title, date, description = '' } = req.body;

    if (!title || typeof title !== 'string' || !title.trim()) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Achievement title is required.' } });
    }
    if (!date || Number.isNaN(Date.parse(date))) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Valid date is required.' } });
    }

    const result = await db.query(
      `INSERT INTO achievements (user_id, title, date, description)
       VALUES ($1, $2, $3, $4)
       RETURNING id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description`,
      [userId, title.trim(), date, description.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.put('/api/achievements/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const achId = Number(req.params.id);
    const { title, date, description } = req.body;

    const existingRes = await db.query(
      `SELECT id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description FROM achievements WHERE id = $1 AND user_id = $2`,
      [achId, userId]
    );
    const existing = existingRes.rows[0];
    if (!existing) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Achievement not found.' } });
    }

    const nextTitle = title !== undefined ? String(title).trim() : existing.title;
    const nextDate = date !== undefined ? date : existing.date;
    const nextDesc = description !== undefined ? String(description).trim() : existing.description;

    if (!nextTitle) {
      return res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Title is required.' } });
    }

    const result = await db.query(
      `UPDATE achievements
       SET title = $1, date = $2, description = $3
       WHERE id = $4 AND user_id = $5
       RETURNING id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description`,
      [nextTitle, nextDate, nextDesc, achId, userId]
    );
    res.status(200).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.delete('/api/achievements/:id', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const achId = Number(req.params.id);
    const result = await db.query(
      `DELETE FROM achievements WHERE id = $1 AND user_id = $2 RETURNING id`,
      [achId, userId]
    );
    if (!result.rows[0]) {
      return res.status(404).json({ error: { code: 'NOT_FOUND', message: 'Achievement not found.' } });
    }
    res.status(200).json({ deleted: true, id: achId });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// ==============================
// ANALYTICS, DASHBOARD, REPORTS & ASSISTANT
// ==============================

app.get('/api/health-check', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { healthAlerts } = await buildHealthAndNextSteps(userId);
    res.status(200).json(healthAlerts);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.get('/api/next-steps', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { nextSteps } = await buildHealthAndNextSteps(userId);
    res.status(200).json(nextSteps);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.get('/api/dashboard', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const data = await buildDashboardData(userId);
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.get('/api/reports/summary', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const report = await buildReportSummary(userId);
    res.status(200).json(report);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

app.post('/api/assistant/message', async (req, res) => {
  try {
    const userId = getAuthenticatedUserId(req);
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'A non-empty message is required.' }
      });
    }

    const text = message.trim().toLowerCase();
    const dashboard = await buildDashboardData(userId);

    const relevantKeywords = [
      'cgpa', 'gpa', 'semester', 'academic', 'grade',
      'skill', 'learn', 'topic', 'c++', 'sql', 'postgres', 'git',
      'project', 'milestone', 'research', 'paper', 'achievement',
      'health', 'inactive', 'alert', 'risk', 'next', 'step', 'suggest',
      'summary', 'report', 'progress', 'status', 'hello', 'hi', 'help'
    ];

    const isRelevant = relevantKeywords.some((kw) => text.includes(kw));

    if (!isRelevant) {
      return res.status(200).json({
        answer:
          'I am your MyGrowthDiary assistant. I can only answer questions grounded in your stored academic records, skills, projects, research, achievements, and development health rules. Try asking about your CGPA trend, inactive skills, or next steps!',
        relatedItems: []
      });
    }

    let answer = '';
    let relatedItems = [];

    if (text.includes('cgpa') || text.includes('gpa') || text.includes('academic') || text.includes('semester')) {
      const { currentCgpa, cgpaDelta, trend, semesters } = dashboard.academic;
      answer = `Based on ${semesters.length} stored semesters, your current CGPA is ${currentCgpa} (${trend}, change of ${cgpaDelta >= 0 ? '+' : ''}${cgpaDelta} from the previous semester).`;
      relatedItems = semesters.map((s) => ({
        type: 'academic',
        id: s.id,
        title: `${s.semester}: CGPA ${s.cgpa}`
      }));
    } else if (text.includes('health') || text.includes('inactive') || text.includes('alert') || text.includes('risk')) {
      if (dashboard.attentionItems.length === 0) {
        answer = 'All your active skills and projects meet the activity thresholds (no items inactive beyond 7–14 days).';
      } else {
        const summaries = dashboard.attentionItems.map((a) => a.title).join('; ');
        answer = `Database health rules found ${dashboard.attentionItems.length} attention item(s): ${summaries}.`;
        relatedItems = dashboard.attentionItems.map((a) => ({
          type: a.category,
          id: a.id,
          title: a.title
        }));
      }
    } else if (text.includes('skill') || text.includes('c++') || text.includes('learn')) {
      const s = dashboard.skillsSummary;
      answer = `You have ${s.totalSkills} tracked skills (${s.completedSkills} completed, ${s.inProgressSkills} in progress) with an average completion of ${s.averageProgressPercent}%.`;
      relatedItems = dashboard.attentionItems.filter((a) => a.category === 'skill');
    } else if (text.includes('project') || text.includes('milestone')) {
      const p = dashboard.projectsSummary;
      answer = `You have ${p.totalProjects} projects in the database (${p.activeProjects} active, ${p.completedProjects} completed).`;
      relatedItems = dashboard.attentionItems.filter((a) => a.category === 'project');
    } else {
      const topSteps = dashboard.nextSteps.map((st) => st.title).join('; ');
      answer = `Here is your grounded status: Current CGPA is ${dashboard.academic.currentCgpa} (${dashboard.academic.trend}), average skill progress is ${dashboard.skillsSummary.averageProgressPercent}%, and recommended next steps are: ${topSteps || 'Keep up the steady progress!'}.`;
      relatedItems = dashboard.nextSteps.map((st) => ({
        type: st.targetType,
        id: st.targetId,
        title: st.title
      }));
    }

    res.status(200).json({ answer, relatedItems });
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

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