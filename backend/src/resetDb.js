const fs = require('fs');
const path = require('path');
const db = require('./db');

async function resetDatabase() {
  try {
    const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');
    const seedPath = path.join(__dirname, '..', 'db', 'seed.sql');

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    console.log('Running schema.sql...');
    await db.query(schemaSql);

    console.log('Running seed.sql...');
    await db.query(seedSql);

    const res = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM academic_records) AS academic_count,
        (SELECT COUNT(*) FROM skills) AS skills_count,
        (SELECT COUNT(*) FROM projects) AS projects_count,
        (SELECT COUNT(*) FROM research) AS research_count,
        (SELECT COUNT(*) FROM achievements) AS achievements_count
    `);

    console.log('Database reset and seeded successfully!', res.rows[0]);
  } catch (err) {
    console.error('Error resetting database:', err.message);
    process.exitCode = 1;
  } finally {
    await db.pool.end();
  }
}

resetDatabase();