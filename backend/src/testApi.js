const assert = require('assert');
const fs = require('fs');
const path = require('path');
const db = require('./db');

// Start the Express server
require('./server');

const BASE_URL = `http://localhost:${process.env.PORT || 5000}`;

async function resetDbClean() {
  const schemaSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'schema.sql'), 'utf8');
  const seedSql = fs.readFileSync(path.join(__dirname, '..', 'db', 'seed.sql'), 'utf8');
  await db.query(schemaSql);
  await db.query(seedSql);
}

async function runTests() {
  try {
    console.log('--- Resetting database to clean seed state ---');
    await resetDbClean();

    // 1. GET /api/health
    let res = await fetch(`${BASE_URL}/api/health`);
    let data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.status, 'ok');
    console.log('PASS: GET /api/health');

    // 2. POST /api/auth/register & POST /api/auth/login
    res = await fetch(`${BASE_URL}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Sneha Rumpa', email: 'sneha@example.com', password: 'password123' })
    });
    data = await res.json();
    assert.strictEqual(res.status, 201);
    assert.strictEqual(data.user.email, 'sneha@example.com');
    console.log('PASS: POST /api/auth/register');

    res = await fetch(`${BASE_URL}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sneha@example.com', password: 'password123' })
    });
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(data.token);
    console.log('PASS: POST /api/auth/login');

    // 3. GET & POST /api/academic-records
    res = await fetch(`${BASE_URL}/api/academic-records`);
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.length, 3);
    console.log('PASS: GET /api/academic-records');

    // 4. GET /api/skills, /api/projects, /api/research, /api/achievements
    for (const endpoint of ['/api/skills', '/api/projects', '/api/research', '/api/achievements']) {
      res = await fetch(`${BASE_URL}${endpoint}`);
      data = await res.json();
      assert.strictEqual(res.status, 200);
      assert.ok(Array.isArray(data) && data.length > 0);
      console.log(`PASS: GET ${endpoint}`);
    }

    // 5. GET /api/health-check & /api/next-steps
    res = await fetch(`${BASE_URL}/api/health-check`);
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(data.length >= 2);
    console.log('PASS: GET /api/health-check');

    res = await fetch(`${BASE_URL}/api/next-steps`);
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(data.length >= 2);
    console.log('PASS: GET /api/next-steps');

    // 6. GET /api/dashboard & /api/reports/summary
    res = await fetch(`${BASE_URL}/api/dashboard`);
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.strictEqual(data.academic.currentCgpa, 3.75);
    assert.ok(Array.isArray(data.recentActivity) && Array.isArray(data.timeline));
    console.log('PASS: GET /api/dashboard');

    res = await fetch(`${BASE_URL}/api/reports/summary`);
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(Array.isArray(data.highlights) && Array.isArray(data.risks));
    console.log('PASS: GET /api/reports/summary');

    // 7. POST /api/assistant/message
    res = await fetch(`${BASE_URL}/api/assistant/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: 'What is my current CGPA?' })
    });
    data = await res.json();
    assert.strictEqual(res.status, 200);
    assert.ok(data.answer.includes('3.75'));
    console.log('PASS: POST /api/assistant/message');

    // Restore clean seed state after tests finish
    await resetDbClean();
    console.log('\nALL 12 CONTRACT CHECKS PASSED SUCCESSFULLY!');
    process.exit(0);
  } catch (err) {
    console.error('TEST FAILED:', err);
    process.exit(1);
  }
}

setTimeout(runTests, 600);