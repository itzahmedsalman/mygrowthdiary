const db = require('./db');

async function buildHealthAndNextSteps(userId = 1) {
  const healthAlerts = [];
  const nextSteps = [];

  // Rule 1: Skills in progress but inactive for >= 7 days
  const inactiveSkillsRes = await db.query(
    `SELECT id, name, progress_percent AS "progressPercent",
            EXTRACT(DAY FROM (CURRENT_TIMESTAMP - last_activity_at))::INT AS inactive_days
     FROM skills
     WHERE user_id = $1
       AND status != 'completed'
       AND CURRENT_TIMESTAMP - last_activity_at >= INTERVAL '7 days'
     ORDER BY inactive_days DESC`,
    [userId]
  );

  for (const s of inactiveSkillsRes.rows) {
    healthAlerts.push({
      id: `health-skill-${s.id}`,
      category: 'skill',
      title: `${s.name} inactive for ${s.inactive_days} days`,
      detail: `${s.name} is at ${s.progressPercent}% progress with no recorded activity for ${s.inactive_days} days (rule threshold: 7 days).`,
      severity: s.inactive_days >= 14 ? 'high' : 'medium',
      suggestedAction: `Complete one pending topic in ${s.name} to restore momentum.`
    });

    nextSteps.push({
      id: `step-skill-${s.id}`,
      title: `Resume ${s.name}`,
      reason: `Inactive for ${s.inactive_days} days while at ${s.progressPercent}% completion.`,
      actionLabel: 'Practice Skill',
      targetType: 'skill',
      targetId: s.id
    });
  }

  // Rule 2: Active projects with no progress for >= 14 days
  const stalledProjectsRes = await db.query(
    `SELECT id, name, status,
            EXTRACT(DAY FROM (CURRENT_TIMESTAMP - last_progress_at))::INT AS inactive_days
     FROM projects
     WHERE user_id = $1
       AND status = 'active'
       AND CURRENT_TIMESTAMP - last_progress_at >= INTERVAL '14 days'
     ORDER BY inactive_days DESC`,
    [userId]
  );

  for (const p of stalledProjectsRes.rows) {
    healthAlerts.push({
      id: `health-project-${p.id}`,
      category: 'project',
      title: `${p.name} has no recent progress (${p.inactive_days} days)`,
      detail: `Active project "${p.name}" has not been updated for ${p.inactive_days} days (rule threshold: 14 days).`,
      severity: 'high',
      suggestedAction: `Complete or update the next milestone for ${p.name}.`
    });

    nextSteps.push({
      id: `step-project-${p.id}`,
      title: `Advance milestone in ${p.name}`,
      reason: `No milestone progress recorded for ${p.inactive_days} days.`,
      actionLabel: 'View Project',
      targetType: 'project',
      targetId: p.id
    });
  }

  // Rule 3: Next incomplete topic or research milestone
  const pendingResearchRes = await db.query(
    `SELECT r.id, r.title, rm.title AS milestone_title
     FROM research r
     JOIN research_milestones rm ON rm.research_id = r.id
     WHERE r.user_id = $1 AND rm.is_completed = FALSE
     ORDER BY r.id ASC, rm.id ASC
     LIMIT 1`,
    [userId]
  );

  if (pendingResearchRes.rows[0]) {
    const r = pendingResearchRes.rows[0];
    nextSteps.push({
      id: `step-research-${r.id}`,
      title: `Complete research task: ${r.milestone_title}`,
      reason: `Next pending milestone for "${r.title}".`,
      actionLabel: 'Open Research',
      targetType: 'research',
      targetId: r.id
    });
  }

  return { healthAlerts, nextSteps };
}

module.exports = { buildHealthAndNextSteps };