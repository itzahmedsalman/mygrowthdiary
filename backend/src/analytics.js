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

  // Rule 3: Next incomplete research milestone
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

async function buildDashboardData(userId = 1) {
  const [
    academicRes,
    skillsAggRes,
    projectsAggRes,
    researchAggRes,
    achievementsAggRes,
    activityRes,
    timelineRes,
    { healthAlerts, nextSteps }
  ] = await Promise.all([
    db.query(
      `SELECT id, semester, cgpa::FLOAT AS cgpa, recorded_at AS "recordedAt"
       FROM academic_records
       WHERE user_id = $1
       ORDER BY recorded_at ASC, id ASC`,
      [userId]
    ),
    db.query(
      `SELECT
         COUNT(*)::INT AS "totalSkills",
         COUNT(*) FILTER (WHERE status = 'completed')::INT AS "completedSkills",
         COUNT(*) FILTER (WHERE status = 'in_progress')::INT AS "inProgressSkills",
         COALESCE(ROUND(AVG(progress_percent))::INT, 0) AS "averageProgressPercent"
       FROM skills WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT
         COUNT(*)::INT AS "totalProjects",
         COUNT(*) FILTER (WHERE status = 'active')::INT AS "activeProjects",
         COUNT(*) FILTER (WHERE status = 'completed')::INT AS "completedProjects"
       FROM projects WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT
         COUNT(*)::INT AS "totalResearch",
         COUNT(*) FILTER (WHERE status = 'published')::INT AS "publishedCount"
       FROM research WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT COUNT(*)::INT AS "totalAchievements"
       FROM achievements WHERE user_id = $1`,
      [userId]
    ),
    db.query(
      `SELECT id, category, title, occurred_at AS "occurredAt"
       FROM activity_logs
       WHERE user_id = $1 AND entry_type = 'activity'
       ORDER BY occurred_at DESC, id DESC
       LIMIT 5`,
      [userId]
    ),
    db.query(
      `SELECT id, category, title, occurred_at AS "occurredAt"
       FROM activity_logs
       WHERE user_id = $1 AND entry_type = 'timeline'
       ORDER BY occurred_at DESC, id DESC
       LIMIT 10`,
      [userId]
    ),
    buildHealthAndNextSteps(userId)
  ]);

  const semesters = academicRes.rows;
  const latestCgpa = semesters.length ? semesters[semesters.length - 1].cgpa : 0;
  const previousCgpa = semesters.length > 1 ? semesters[semesters.length - 2].cgpa : latestCgpa;
  const cgpaDelta = Number((latestCgpa - previousCgpa).toFixed(2));

  return {
    academic: {
      currentCgpa: latestCgpa,
      cgpaDelta,
      trend: cgpaDelta > 0 ? 'improving' : cgpaDelta < 0 ? 'declining' : 'stable',
      semesters
    },
    skillsSummary: skillsAggRes.rows[0],
    projectsSummary: projectsAggRes.rows[0],
    researchSummary: researchAggRes.rows[0],
    achievementsSummary: achievementsAggRes.rows[0],
    attentionItems: healthAlerts,
    nextSteps,
    recentActivity: activityRes.rows,
    timeline: timelineRes.rows
  };
}

async function buildReportSummary(userId = 1) {
  const dashboard = await buildDashboardData(userId);
  const highlights = [
    `Current CGPA is ${dashboard.academic.currentCgpa} (${dashboard.academic.trend}, delta: ${dashboard.academic.cgpaDelta >= 0 ? '+' : ''}${dashboard.academic.cgpaDelta}).`,
    `${dashboard.skillsSummary.completedSkills} of ${dashboard.skillsSummary.totalSkills} skills completed (avg progress: ${dashboard.skillsSummary.averageProgressPercent}%).`,
    `${dashboard.achievementsSummary.totalAchievements} recorded achievements and ${dashboard.projectsSummary.activeProjects} active projects.`
  ];

  const risks = dashboard.attentionItems.map((item) => item.detail);
  const suggestions = dashboard.nextSteps.map((step) => `${step.title}: ${step.reason}`);

  return {
    generatedAt: new Date().toISOString(),
    highlights,
    risks,
    suggestions
  };
}

module.exports = {
  buildHealthAndNextSteps,
  buildDashboardData,
  buildReportSummary
};