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