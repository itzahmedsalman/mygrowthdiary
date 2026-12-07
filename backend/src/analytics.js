const db = require('./db');

async function buildHealthAndNextSteps(userId) {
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

async function buildDashboardData(userId) {
  const [
    academicRes,
    skillsListRes,
    projectsListRes,
    researchListRes,
    achievementsListRes,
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
      `SELECT id, name, status, progress_percent AS "progressPercent", last_activity_at AS "lastActivityAt"
       FROM skills
       WHERE user_id = $1
       ORDER BY id ASC`,
      [userId]
    ),
    db.query(
      `SELECT id, name, status, last_progress_at AS "lastProgressAt"
       FROM projects
       WHERE user_id = $1
       ORDER BY id ASC`,
      [userId]
    ),
    db.query(
      `SELECT id, title, status, last_activity_at AS "lastActivityAt"
       FROM research
       WHERE user_id = $1
       ORDER BY id ASC`,
      [userId]
    ),
    db.query(
      `SELECT id, title, TO_CHAR(date, 'YYYY-MM-DD') AS date, description
       FROM achievements
       WHERE user_id = $1
       ORDER BY date DESC, id DESC`,
      [userId]
    ),
    buildHealthAndNextSteps(userId)
  ]);

  const semesters = academicRes.rows;
  const skillsRows = skillsListRes.rows;
  const projectsRows = projectsListRes.rows;
  const researchRows = researchListRes.rows;
  const achievementsRows = achievementsListRes.rows;

  const latestCgpa = semesters.length ? semesters[semesters.length - 1].cgpa : 0;
  const previousCgpa = semesters.length > 1 ? semesters[semesters.length - 2].cgpa : latestCgpa;
  const cgpaDelta = Number((latestCgpa - previousCgpa).toFixed(2));

  const totalSkills = skillsRows.length;
  const completedSkills = skillsRows.filter((s) => s.status === 'completed').length;
  const inProgressSkills = skillsRows.filter((s) => s.status === 'in_progress').length;
  const averageProgressPercent = totalSkills
    ? Math.round(skillsRows.reduce((sum, s) => sum + Number(s.progressPercent || 0), 0) / totalSkills)
    : 0;

  const totalProjects = projectsRows.length;
  const activeProjects = projectsRows.filter((p) => p.status === 'active').length;
  const completedProjects = projectsRows.filter((p) => p.status === 'completed').length;

  const totalResearch = researchRows.length;
  const publishedCount = researchRows.filter((r) => r.status === 'published').length;

  // Build dynamic chronological timeline & recent activity from the user's real records
  const dynamicEvents = [
    ...semesters.map((s) => ({
      id: `acad-${s.id}`,
      type: 'academic',
      title: `Recorded ${s.semester} (CGPA ${Number(s.cgpa).toFixed(2)})`,
      subtitle: 'Academic Record',
      date: s.recordedAt ? new Date(s.recordedAt).toISOString().slice(0, 10) : '',
      sortTime: s.recordedAt ? new Date(s.recordedAt).getTime() : 0
    })),
    ...skillsRows.map((s) => ({
      id: `skill-${s.id}`,
      type: 'skill',
      title: `${s.name} — ${s.progressPercent}% (${s.status.replaceAll('_', ' ')})`,
      subtitle: 'Skill Progress',
      date: s.lastActivityAt ? new Date(s.lastActivityAt).toISOString().slice(0, 10) : '',
      sortTime: s.lastActivityAt ? new Date(s.lastActivityAt).getTime() : 0
    })),
    ...projectsRows.map((p) => ({
      id: `proj-${p.id}`,
      type: 'project',
      title: `Project: ${p.name} (${p.status.replaceAll('_', ' ')})`,
      subtitle: 'Project Milestone',
      date: p.lastProgressAt ? new Date(p.lastProgressAt).toISOString().slice(0, 10) : '',
      sortTime: p.lastProgressAt ? new Date(p.lastProgressAt).getTime() : 0
    })),
    ...researchRows.map((r) => ({
      id: `res-${r.id}`,
      type: 'research',
      title: `Research: ${r.title} (${r.status.replaceAll('_', ' ')})`,
      subtitle: 'Research Activity',
      date: r.lastActivityAt ? new Date(r.lastActivityAt).toISOString().slice(0, 10) : '',
      sortTime: r.lastActivityAt ? new Date(r.lastActivityAt).getTime() : 0
    })),
    ...achievementsRows.map((a) => ({
      id: `ach-${a.id}`,
      type: 'achievement',
      title: `Achievement: ${a.title}`,
      subtitle: a.description || 'Milestone Earned',
      date: a.date || '',
      sortTime: a.date ? Date.parse(a.date) || 0 : 0
    }))
  ].sort((a, b) => b.sortTime - a.sortTime);

  return {
    academic: {
      currentCgpa: latestCgpa,
      cgpaDelta,
      trend: cgpaDelta > 0 ? 'improving' : cgpaDelta < 0 ? 'declining' : 'stable',
      semesters
    },
    skillsSummary: {
      totalSkills,
      completedSkills,
      inProgressSkills,
      averageProgressPercent
    },
    projectsSummary: {
      totalProjects,
      activeProjects,
      completedProjects
    },
    researchSummary: {
      totalResearch,
      publishedCount
    },
    achievementsSummary: {
      totalAchievements: achievementsRows.length
    },
    attentionItems: healthAlerts,
    nextSteps,
    recentActivity: dynamicEvents.slice(0, 6),
    timeline: dynamicEvents
  };
}

async function buildReportSummary(userId) {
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
    suggestions,
    academic: dashboard.academic,
    projects: dashboard.projectsSummary,
    research: dashboard.researchSummary,
    achievements: dashboard.achievementsSummary
  };
}

module.exports = {
  buildHealthAndNextSteps,
  buildDashboardData,
  buildReportSummary
};