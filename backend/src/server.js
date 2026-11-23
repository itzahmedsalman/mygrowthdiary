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

// Helper functions for password hashing and token creation (never store plain-text passwords)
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

// Middleware
app.use(cors());
app.use(express.json());

// 1. Health check endpoint (Fixed API Contract)
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Auth: POST /api/auth/register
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

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({
        error: { code: 'EMAIL_EXISTS', message: 'An account with this email already exists.' }
      });
    }
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// Auth: POST /api/auth/login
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


// 12. GET /api/health-check — Explainable inactivity and development health rules
app.get('/api/health-check', async (req, res) => {
  try {
    const { healthAlerts } = await buildHealthAndNextSteps(1);
    res.status(200).json(healthAlerts);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// 13. GET /api/next-steps — Actionable suggestions grounded in stored records/rules
app.get('/api/next-steps', async (req, res) => {
  try {
    const { nextSteps } = await buildHealthAndNextSteps(1);
    res.status(200).json(nextSteps);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});


// 14. GET /api/dashboard — Complete dashboard summary, activity, timeline, and alerts
app.get('/api/dashboard', async (req, res) => {
  try {
    const data = await buildDashboardData(1);
    res.status(200).json(data);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});

// 15. GET /api/reports/summary — Progress summary grounded in stored records/rules
app.get('/api/reports/summary', async (req, res) => {
  try {
    const report = await buildReportSummary(1);
    res.status(200).json(report);
  } catch (err) {
    res.status(500).json({ error: { code: 'DB_ERROR', message: err.message } });
  }
});


// 16. POST /api/assistant/message — Grounded AI Development Assistant with rule-based fallback
app.post('/api/assistant/message', async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: 'A non-empty message is required.' }
      });
    }

    const text = message.trim().toLowerCase();
    const dashboard = await buildDashboardData(1);

    // Polite guardrail for irrelevant topics (never invent database facts)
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

    // Grounded rule-based response builder using real PostgreSQL data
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
      // Default: Next steps and overall summary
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