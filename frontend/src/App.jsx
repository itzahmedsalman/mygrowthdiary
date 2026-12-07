import { useEffect, useMemo, useState } from "react";
import "./App.css";
import Login from "./Login";

import {
  EmptyState,
  Loading,
  ErrorMessage,
} from "./components/ApiFeedback";

import { useApi } from "./hooks/useApi";
import { api } from "./services/api";

import {
  validateRequired,
  validateProgress,
} from "./utils/validation";

// ==============================
// BACKEND STATUS COMPONENT
// ==============================

function BackendStatus() {
  const { data, loading, error, execute } = useApi();

  async function checkConnection() {
    await execute(api.health);
  }

  return (
    <section className="panel">
      <h3>Backend Connection</h3>
      <p>Check whether the MyGrowthDiary backend server is reachable.</p>

      <button
        type="button"
        className="primary-button"
        onClick={checkConnection}
        disabled={loading}
      >
        {loading ? "Checking..." : "Check Backend Connection"}
      </button>

      {loading && <Loading message="Connecting to backend..." />}

      {error && (
        <ErrorMessage message={error} onRetry={checkConnection} />
      )}

      {!loading && !error && data && (
        <div className="alert-note">
          <strong>Backend connection successful!</strong>
          <p>Server response:</p>
          <pre>{JSON.stringify(data, null, 2)}</pre>
        </div>
      )}
    </section>
  );
}

// ==============================
// LOCAL STORAGE HELPERS
// ==============================

function loadData(key, initialData) {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : initialData;
  } catch (error) {
    console.error("Loading error:", error);
    return initialData;
  }
}

function saveData(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (error) {
    console.error("Saving error:", error);
  }
}

function formatStatusLabel(status) {
  if (!status) return "In Progress";
  return String(status)
    .replaceAll("_", " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

const navItems = [
  "Dashboard",
  "Academic",
  "Skills & Learning",
  "Projects",
  "Research",
  "Achievements",
  "Timeline",
  "Reports",
  "Health Check",
  "Next Steps",
  "AI Assistant",
];

// ==============================
// REUSABLE COMPONENTS
// ==============================

function ProgressBar({ value }) {
  const safeValue = Math.min(100, Math.max(0, Number(value) || 0));

  return (
    <div className="progress-track">
      <div
        className="progress-fill"
        style={{ width: `${safeValue}%` }}
      />
    </div>
  );
}

function PageHeader({ title, description, userName }) {
  const initial = (userName || "S").trim().charAt(0).toUpperCase() || "S";

  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">MY GROWTH DIARY</p>
        <h1>{title}</h1>
        <p className="subtitle">{description}</p>
      </div>
      <div className="profile-avatar" title={userName || "User profile"}>
        {initial}
      </div>
    </header>
  );
}

function Panel({ title, children, className = "" }) {
  return (
    <section className={`panel ${className}`}>
      {title && <h3>{title}</h3>}
      {children}
    </section>
  );
}

function StatCard({ label, value, note }) {
  return (
    <article className="stat-card">
      <span>{label}</span>
      <h2>{value}</h2>
      <p>{note}</p>
    </article>
  );
}

// ==============================
// MAIN APP
// ==============================

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  // AUTH STATE
  const [authSession, setAuthSession] = useState(() =>
    loadData("mgd_auth", null)
  );
  const isLoggedIn = Boolean(authSession?.user || authSession?.token);
  const currentUser = authSession?.user || {
    name: "Salman Ahmed",
    email: "salman@mygrowthdiary.app",
  };

  // BACKEND-BACKED DATA STATES
  const [dashboardData, setDashboardData] = useState(null);
  const [academicRecords, setAcademicRecords] = useState([]);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [research, setResearch] = useState([]);
  const [achievements, setAchievements] = useState([]);
  const [healthAlerts, setHealthAlerts] = useState([]);
  const [nextSteps, setNextSteps] = useState([]);
  const [reportSummary, setReportSummary] = useState(null);
  const [loadingPageData, setLoadingPageData] = useState(false);

  // FORM & FILTER STATES
  const [skillName, setSkillName] = useState("");
  const [skillProgress, setSkillProgress] = useState("50");
  const [skillStatus, setSkillStatus] = useState("in_progress");
  const [skillError, setSkillError] = useState("");
  const [savingSkill, setSavingSkill] = useState(false);

  const [projectName, setProjectName] = useState("");
  const [projectStatus, setProjectStatus] = useState("active");
  const [projectMilestonesText, setProjectMilestonesText] = useState("");
  const [projectError, setProjectError] = useState("");
  const [savingProject, setSavingProject] = useState(false);
  const [projectSearch, setProjectSearch] = useState("");

  const [researchTitle, setResearchTitle] = useState("");
  const [researchStatus, setResearchStatus] = useState("literature_review");
  const [researchError, setResearchError] = useState("");
  const [savingResearch, setSavingResearch] = useState(false);

  const [achievementTitle, setAchievementTitle] = useState("");
  const [achievementDate, setAchievementDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [achievementDescription, setAchievementDescription] = useState("");
  const [achievementError, setAchievementError] = useState("");
  const [savingAchievement, setSavingAchievement] = useState(false);

  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantMessage, setAssistantMessage] = useState("");
  const [assistantRelated, setAssistantRelated] = useState([]);
  const [assistantLoading, setAssistantLoading] = useState(false);

  async function refreshAllBackendData() {
    setLoadingPageData(true);
    try {
      const [
        dashRes,
        acadRes,
        skillsRes,
        projectsRes,
        researchRes,
        achRes,
        healthRes,
        stepsRes,
        reportRes,
      ] = await Promise.all([
        api.getDashboard().catch(() => null),
        api.getAcademicRecords().catch(() => []),
        api.getSkills().catch(() => []),
        api.getProjects().catch(() => []),
        api.getResearch().catch(() => []),
        api.getAchievements().catch(() => []),
        api.getHealthCheck().catch(() => []),
        api.getNextSteps().catch(() => []),
        api.getReports().catch(() => null),
      ]);

      if (dashRes) setDashboardData(dashRes);
      if (Array.isArray(acadRes)) setAcademicRecords(acadRes);
      if (Array.isArray(skillsRes)) setSkills(skillsRes);
      if (Array.isArray(projectsRes)) setProjects(projectsRes);
      if (Array.isArray(researchRes)) setResearch(researchRes);
      if (Array.isArray(achRes)) setAchievements(achRes);
      if (Array.isArray(healthRes)) setHealthAlerts(healthRes);
      if (Array.isArray(stepsRes)) setNextSteps(stepsRes);
      if (reportRes) setReportSummary(reportRes);
    } finally {
      setLoadingPageData(false);
    }
  }

  useEffect(() => {
    refreshAllBackendData();
  }, []);

  function handleLoginSuccess(sessionData, rememberMe) {
    setAuthSession(sessionData || { user: { name: "Student" } });
    if (rememberMe) {
      saveData("mgd_auth", sessionData);
    }
    setActivePage("Dashboard");
    refreshAllBackendData();
  }

  function handleLogout() {
    setAuthSession(null);
    localStorage.removeItem("mgd_auth");
    setActivePage("Dashboard");
  }

  // ==============================
  // DERIVED & FILTERED DATA
  // ==============================

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        (project.name || "")
          .toLowerCase()
          .includes(projectSearch.toLowerCase())
      ),
    [projects, projectSearch]
  );

  // ==============================
  // BACKEND MUTATION HANDLERS
  // ==============================

  async function handleAddSkill(event) {
    event.preventDefault();
    setSkillError("");

    const nameErr = validateRequired(skillName, "Skill name");
    const progErr = validateProgress(skillProgress);
    if (nameErr || progErr) {
      setSkillError(nameErr || progErr);
      return;
    }

    try {
      setSavingSkill(true);
      await api.createSkill({
        name: skillName.trim(),
        status: skillStatus,
        progressPercent: Number(skillProgress),
      });
      setSkillName("");
      setSkillProgress("50");
      setSkillStatus("in_progress");
      await refreshAllBackendData();
    } catch (err) {
      setSkillError(err.message || "Failed to save skill.");
    } finally {
      setSavingSkill(false);
    }
  }

  async function handleAddProject(event) {
    event.preventDefault();
    setProjectError("");

    const nameErr = validateRequired(projectName, "Project name");
    if (nameErr) {
      setProjectError(nameErr);
      return;
    }

    const milestones = projectMilestonesText
      .split(",")
      .map((m) => m.trim())
      .filter(Boolean);

    try {
      setSavingProject(true);
      await api.createProject({
        name: projectName.trim(),
        status: projectStatus,
        milestones,
      });
      setProjectName("");
      setProjectStatus("active");
      setProjectMilestonesText("");
      await refreshAllBackendData();
    } catch (err) {
      setProjectError(err.message || "Failed to save project.");
    } finally {
      setSavingProject(false);
    }
  }

  async function handleAddResearch(event) {
    event.preventDefault();
    setResearchError("");

    const titleErr = validateRequired(researchTitle, "Research title");
    if (titleErr) {
      setResearchError(titleErr);
      return;
    }

    try {
      setSavingResearch(true);
      await api.createResearch({
        title: researchTitle.trim(),
        status: researchStatus,
      });
      setResearchTitle("");
      setResearchStatus("literature_review");
      await refreshAllBackendData();
    } catch (err) {
      setResearchError(err.message || "Failed to save research.");
    } finally {
      setSavingResearch(false);
    }
  }

  async function handleAddAchievement(event) {
    event.preventDefault();
    setAchievementError("");

    const titleErr = validateRequired(achievementTitle, "Achievement title");
    if (titleErr) {
      setAchievementError(titleErr);
      return;
    }

    try {
      setSavingAchievement(true);
      await api.createAchievement({
        title: achievementTitle.trim(),
        date: achievementDate,
        description: achievementDescription.trim(),
      });
      setAchievementTitle("");
      setAchievementDescription("");
      await refreshAllBackendData();
    } catch (err) {
      setAchievementError(err.message || "Failed to save achievement.");
    } finally {
      setSavingAchievement(false);
    }
  }

  async function sendAssistantQuestion(event) {
    event.preventDefault();
    setAssistantMessage("");
    setAssistantRelated([]);

    const error = validateRequired(assistantQuestion, "Your question");
    if (error) {
      setAssistantMessage(error);
      return;
    }

    try {
      setAssistantLoading(true);
      const res = await api.sendAssistantMessage(assistantQuestion.trim());
      setAssistantMessage(res?.answer || "No response received.");
      setAssistantRelated(Array.isArray(res?.relatedItems) ? res.relatedItems : []);
      setAssistantQuestion("");
    } catch (err) {
      setAssistantMessage(err.message || "Failed to reach assistant.");
    } finally {
      setAssistantLoading(false);
    }
  }

  // ==============================
  // PAGES
  // ==============================

  function DashboardPage() {
    const recentActivities = Array.isArray(dashboardData?.recentActivity)
      ? dashboardData.recentActivity
      : [];

    return (
      <>
        <PageHeader
          title={`Welcome Back, ${currentUser.name}! 👋`}
          description="Track your progress and keep growing every day."
          userName={currentUser.name}
        />

        <BackendStatus />

        <div className="stats-grid">
          <StatCard
            label="Academic CGPA"
            value={dashboardData?.academic?.currentCgpa ?? "0.00"}
            note={dashboardData?.academic?.trend || "Current CGPA"}
          />
          <StatCard
            label="Skills"
            value={dashboardData?.skillsSummary?.totalSkills ?? skills.length}
            note={`${dashboardData?.skillsSummary?.averageProgressPercent ?? 0}% avg progress`}
          />
          <StatCard
            label="Projects"
            value={dashboardData?.projectsSummary?.totalProjects ?? projects.length}
            note={`${dashboardData?.projectsSummary?.activeProjects ?? 0} active`}
          />
          <StatCard
            label="Achievements"
            value={
              dashboardData?.achievementsSummary?.totalAchievements ??
              achievements.length
            }
            note="Milestones earned"
          />
        </div>

        <div className="two-column">
          <Panel title="Skills Progress">
            {skills.length === 0 ? (
              <EmptyState message="No skills recorded in database yet." />
            ) : (
              skills.map((skill) => {
                const pct = Number(skill.progressPercent ?? skill.progress ?? 0);
                return (
                  <div className="progress-item" key={skill.id}>
                    <div className="progress-heading">
                      <span>{skill.name}</span>
                      <strong>{pct}%</strong>
                    </div>
                    <ProgressBar value={pct} />
                  </div>
                );
              })
            )}
          </Panel>

          <Panel title="Recent Activities">
            {recentActivities.length === 0 ? (
              <EmptyState message="Recent database activity will appear here." />
            ) : (
              recentActivities.slice(0, 5).map((act, idx) => (
                <div className="activity-item" key={act.id || idx}>
                  <span className="activity-dot" />
                  <div>
                    <strong>{act.title || act.name || "Activity"}</strong>
                    <p>{act.subtitle || formatStatusLabel(act.status || act.type)}</p>
                  </div>
                </div>
              ))
            )}
          </Panel>
        </div>

        <Panel title="Project Overview">
          {projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              message="Add a project under Projects to see it here."
            />
          ) : (
            <div className="project-grid">
              {projects.map((project) => {
                const milestones = Array.isArray(project.milestones)
                  ? project.milestones
                  : [];
                const completedCount = milestones.filter((m) => m.isCompleted).length;
                const pct =
                  project.status === "completed"
                    ? 100
                    : milestones.length > 0
                    ? Math.round((completedCount / milestones.length) * 100)
                    : 40;

                return (
                  <div className="project-card" key={project.id}>
                    <div className="card-topline">
                      <h4>{project.name}</h4>
                      <span
                        className={`status ${
                          project.status === "completed"
                            ? "success"
                            : "progress-status"
                        }`}
                      >
                        {formatStatusLabel(project.status)}
                      </span>
                    </div>
                    <p>
                      {milestones.length > 0
                        ? `${completedCount}/${milestones.length} milestones completed`
                        : "Stored in PostgreSQL"}
                    </p>
                    <ProgressBar value={pct} />
                    <small>{pct}% completed</small>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </>
    );
  }

  function AcademicPage({
    academicRecords,
    setAcademicRecords,
    dashboardData,
    setDashboardData,
  }) {
    const [semesterInput, setSemesterInput] = useState("");
    const [cgpaInput, setCgpaInput] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [formError, setFormError] = useState("");

    const latestRecord =
      academicRecords.length > 0
        ? academicRecords[academicRecords.length - 1]
        : null;

    const displayedCgpa =
      latestRecord?.cgpa ?? dashboardData?.academic?.currentCgpa ?? "0.00";

    async function handleAddRecord(e) {
      e.preventDefault();
      setFormError("");
      const trimmedSemester = semesterInput.trim();
      const numericCgpa = Number(cgpaInput);

      if (!trimmedSemester) {
        setFormError("Semester name is required.");
        return;
      }
      if (
        cgpaInput === "" ||
        Number.isNaN(numericCgpa) ||
        numericCgpa < 0 ||
        numericCgpa > 4
      ) {
        setFormError("CGPA must be between 0.00 and 4.00.");
        return;
      }

      try {
        setSubmitting(true);
        await api.createAcademicRecord({
          semester: trimmedSemester,
          cgpa: numericCgpa,
        });
        const updatedRows = await api.getAcademicRecords();
        if (Array.isArray(updatedRows)) {
          setAcademicRecords(updatedRows);
        }
        const updatedDashboard = await api.getDashboard().catch(() => null);
        if (updatedDashboard) {
          setDashboardData(updatedDashboard);
        }
        setSemesterInput("");
        setCgpaInput("");
      } catch (err) {
        setFormError(err.message || "Failed to save academic record.");
      } finally {
        setSubmitting(false);
      }
    }

    return (
      <>
        <PageHeader
          title="Academic Progress"
          description="Monitor your academic performance and semester goals."
          userName={currentUser.name}
        />

        <div className="stats-grid three-stats">
          <StatCard
            label="Current CGPA"
            value={displayedCgpa}
            note="Live academic data"
          />
          <StatCard
            label="Recorded Semesters"
            value={academicRecords.length || "0"}
            note="Database entries"
          />
          <StatCard
            label="Latest Semester"
            value={latestRecord?.semester ?? "N/A"}
            note="Most recent entry"
          />
        </div>

        <Panel title="Add Semester Record">
          <form
            onSubmit={handleAddRecord}
            style={{
              display: "flex",
              gap: "12px",
              flexWrap: "wrap",
              alignItems: "center",
            }}
          >
            <input
              type="text"
              placeholder="Semester (e.g., Semester 4)"
              value={semesterInput}
              onChange={(e) => setSemesterInput(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #d0d7de",
              }}
            />
            <input
              type="number"
              step="0.01"
              min="0"
              max="4"
              placeholder="CGPA (0.00 - 4.00)"
              value={cgpaInput}
              onChange={(e) => setCgpaInput(e.target.value)}
              style={{
                padding: "8px 12px",
                borderRadius: "8px",
                border: "1px solid #d0d7de",
              }}
            />
            <button
              type="submit"
              className="primary-button"
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save Record"}
            </button>
          </form>
          {formError && <ErrorMessage message={formError} />}
        </Panel>

        <Panel title="Semester Overview">
          {academicRecords.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Semester</th>
                    <th>CGPA</th>
                    <th>Recorded At</th>
                  </tr>
                </thead>
                <tbody>
                  {academicRecords.map((record) => (
                    <tr key={record.id}>
                      <td>{record.semester}</td>
                      <td>{Number(record.cgpa).toFixed(2)}</td>
                      <td>
                        {record.recordedAt
                          ? new Date(record.recordedAt).toLocaleDateString()
                          : "-"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState message="No academic records found yet." />
          )}
        </Panel>
      </>
    );
  }

  function SkillsPage() {
    return (
      <>
        <PageHeader
          title="Skills & Learning"
          description="Track skills, learning topics and your progress in PostgreSQL."
          userName={currentUser.name}
        />

        <Panel title="Add Skill">
          <form className="form-grid" onSubmit={handleAddSkill}>
            <label>
              Skill name
              <input
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g., PostgreSQL, Node.js, React"
                required
              />
            </label>

            <label>
              Progress (%)
              <input
                type="number"
                min="0"
                max="100"
                value={skillProgress}
                onChange={(e) => setSkillProgress(e.target.value)}
                required
              />
            </label>

            <label>
              Status
              <select
                value={skillStatus}
                onChange={(e) => setSkillStatus(e.target.value)}
              >
                <option value="not_started">Not Started</option>
                <option value="in_progress">In Progress</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={savingSkill}
            >
              {savingSkill ? "Saving..." : "+ Save Skill"}
            </button>
          </form>
          {skillError && <ErrorMessage message={skillError} />}
        </Panel>

        <Panel title="My Skills">
          {loadingPageData && skills.length === 0 ? (
            <Loading message="Loading skills from database..." />
          ) : skills.length === 0 ? (
            <EmptyState message="No skills found in database yet." />
          ) : (
            skills.map((skill) => {
              const pct = Number(skill.progressPercent ?? skill.progress ?? 0);
              const topics = Array.isArray(skill.topics) ? skill.topics : [];
              return (
                <div className="skill-row" key={skill.id}>
                  <div className="progress-heading">
                    <div>
                      <strong>{skill.name}</strong>
                      <p className="muted">
                        Status: {formatStatusLabel(skill.status)}
                        {topics.length > 0
                          ? ` · Topics: ${topics.map((t) => t.title).join(", ")}`
                          : ""}
                      </p>
                    </div>
                    <strong>{pct}%</strong>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              );
            })
          )}
        </Panel>
      </>
    );
  }

  function ProjectsPage() {
    return (
      <>
        <PageHeader
          title="My Projects"
          description="Organize and monitor your project development in PostgreSQL."
          userName={currentUser.name}
        />

        <Panel title="Add New Project">
          <form className="form-grid" onSubmit={handleAddProject}>
            <label>
              Project name
              <input
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="Enter project name"
                required
              />
            </label>

            <label>
              Status
              <select
                value={projectStatus}
                onChange={(e) => setProjectStatus(e.target.value)}
              >
                <option value="planned">Planned</option>
                <option value="active">Active</option>
                <option value="on_hold">On Hold</option>
                <option value="completed">Completed</option>
              </select>
            </label>

            <label>
              Milestones (comma-separated, optional)
              <input
                value={projectMilestonesText}
                onChange={(e) => setProjectMilestonesText(e.target.value)}
                placeholder="e.g., Schema design, API routes, UI demo"
              />
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={savingProject}
            >
              {savingProject ? "Saving..." : "+ Save Project"}
            </button>
          </form>
          {projectError && <ErrorMessage message={projectError} />}
        </Panel>

        <Panel title="Project List">
          <input
            className="search-input"
            type="search"
            placeholder="Search projects..."
            value={projectSearch}
            onChange={(event) => setProjectSearch(event.target.value)}
          />

          {filteredProjects.length === 0 ? (
            <EmptyState
              title="No projects found"
              message="Try another search or add a project above."
            />
          ) : (
            <div className="project-grid">
              {filteredProjects.map((project) => {
                const milestones = Array.isArray(project.milestones)
                  ? project.milestones
                  : [];
                const completedCount = milestones.filter((m) => m.isCompleted).length;
                const pct =
                  project.status === "completed"
                    ? 100
                    : milestones.length > 0
                    ? Math.round((completedCount / milestones.length) * 100)
                    : 40;

                return (
                  <div className="project-card" key={project.id}>
                    <div className="card-topline">
                      <h4>{project.name}</h4>
                      <span
                        className={`status ${
                          project.status === "completed"
                            ? "success"
                            : "progress-status"
                        }`}
                      >
                        {formatStatusLabel(project.status)}
                      </span>
                    </div>

                    <p>
                      {milestones.length > 0
                        ? `${completedCount}/${milestones.length} milestones completed`
                        : "Database record"}
                    </p>
                    <ProgressBar value={pct} />
                    <small>{pct}% completed</small>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </>
    );
  }

  function ResearchPage() {
    return (
      <>
        <PageHeader
          title="Research Activities"
          description="Record research topics and monitor progress in PostgreSQL."
          userName={currentUser.name}
        />

        <Panel title="Add Research Activity">
          <form className="form-grid" onSubmit={handleAddResearch}>
            <label>
              Research title
              <input
                value={researchTitle}
                onChange={(event) => setResearchTitle(event.target.value)}
                placeholder="Enter research title"
                required
              />
            </label>

            <label>
              Stage / Status
              <select
                value={researchStatus}
                onChange={(event) => setResearchStatus(event.target.value)}
              >
                <option value="topic_selection">Topic Selection</option>
                <option value="literature_review">Literature Review</option>
                <option value="drafting">Drafting</option>
                <option value="published">Published</option>
              </select>
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={savingResearch}
            >
              {savingResearch ? "Saving..." : "+ Add Research"}
            </button>
          </form>
          {researchError && <ErrorMessage message={researchError} />}
        </Panel>

        <Panel title="Research List">
          {research.length === 0 ? (
            <EmptyState
              title="No research activities"
              message="Add your first research activity above."
            />
          ) : (
            research.map((item) => (
              <div className="list-card" key={item.id}>
                <div>
                  <h4>{item.title}</h4>
                  <p>
                    Last activity:{" "}
                    {item.lastActivityAt
                      ? new Date(item.lastActivityAt).toLocaleDateString()
                      : "Stored in DB"}
                  </p>
                </div>

                <div className="card-actions">
                  <span
                    className={`status ${
                      item.status === "published"
                        ? "success"
                        : "progress-status"
                    }`}
                  >
                    {formatStatusLabel(item.status)}
                  </span>
                </div>
              </div>
            ))
          )}
        </Panel>
      </>
    );
  }

  function AchievementsPage() {
    return (
      <>
        <PageHeader
          title="Achievements"
          description="Save your milestones and celebrate your progress in PostgreSQL."
          userName={currentUser.name}
        />

        <Panel title="Add Achievement">
          <form className="form-grid" onSubmit={handleAddAchievement}>
            <label>
              Achievement title
              <input
                value={achievementTitle}
                onChange={(event) => setAchievementTitle(event.target.value)}
                placeholder="What did you achieve?"
                required
              />
            </label>

            <label>
              Date
              <input
                type="date"
                value={achievementDate}
                onChange={(event) => setAchievementDate(event.target.value)}
                required
              />
            </label>

            <label>
              Description (optional)
              <input
                value={achievementDescription}
                onChange={(event) =>
                  setAchievementDescription(event.target.value)
                }
                placeholder="Short note about this milestone"
              />
            </label>

            <button
              className="primary-button"
              type="submit"
              disabled={savingAchievement}
            >
              {savingAchievement ? "Saving..." : "+ Save Achievement"}
            </button>
          </form>
          {achievementError && <ErrorMessage message={achievementError} />}
        </Panel>

        <Panel title="My Achievements">
          {achievements.length === 0 ? (
            <EmptyState
              title="No achievements yet"
              message="Your achievements from the database will appear here."
            />
          ) : (
            <div className="achievement-grid">
              {achievements.map((item) => (
                <article className="achievement-card" key={item.id}>
                  <span className="achievement-icon">🏆</span>
                  <h4>{item.title}</h4>
                  <p>{item.date}</p>
                  {item.description && <p className="muted">{item.description}</p>}
                </article>
              ))}
            </div>
          )}
        </Panel>
      </>
    );
  }

  function TimelinePage() {
    const timelineEvents = Array.isArray(dashboardData?.timeline)
      ? dashboardData.timeline
      : [];

    return (
      <>
        <PageHeader
          title="My Timeline"
          description="A chronological view of your milestones and progress."
          userName={currentUser.name}
        />

        <Panel title="Growth Timeline">
          {timelineEvents.length === 0 ? (
            <EmptyState message="No timeline items available yet." />
          ) : (
            <div className="timeline">
              {timelineEvents.map((ev, index) => (
                <div className="timeline-event" key={ev.id || index}>
                  <span className="timeline-dot" />
                  <div>
                    <small>{ev.date || formatStatusLabel(ev.type)}</small>
                    <h4>{ev.title || ev.name}</h4>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </>
    );
  }

  function ReportsPage() {
    const completedProjectsCount = projects.filter(
      (p) => p.status === "completed"
    ).length;

    return (
      <>
        <PageHeader
          title="Reports & Analytics"
          description="Live summary grounded in your PostgreSQL database."
          userName={currentUser.name}
        />

        <div className="stats-grid">
          <StatCard
            label="CGPA"
            value={
              reportSummary?.academic?.currentCgpa ??
              dashboardData?.academic?.currentCgpa ??
              "0.00"
            }
            note={reportSummary?.academic?.trend || "Academic summary"}
          />
          <StatCard
            label="Projects Completed"
            value={
              reportSummary?.projects?.completedProjects ?? completedProjectsCount
            }
            note={`Out of ${projects.length} projects`}
          />
          <StatCard
            label="Research Activities"
            value={reportSummary?.research?.totalResearch ?? research.length}
            note="Recorded activities"
          />
          <StatCard
            label="Achievements"
            value={
              reportSummary?.achievements?.totalAchievements ??
              achievements.length
            }
            note="Earned milestones"
          />
        </div>

        <Panel title="Skills Report">
          {skills.length === 0 ? (
            <EmptyState message="No skills recorded yet." />
          ) : (
            skills.map((skill) => {
              const pct = Number(skill.progressPercent ?? skill.progress ?? 0);
              return (
                <div className="progress-item" key={skill.id}>
                  <div className="progress-heading">
                    <span>{skill.name}</span>
                    <strong>{pct}%</strong>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              );
            })
          )}
        </Panel>
      </>
    );
  }

  function HealthCheckPage() {
    return (
      <>
        <PageHeader
          title="Health Check & Alerts"
          description="Activity and inactivity alerts evaluated from your stored records."
          userName={currentUser.name}
        />

        <div className="stats-grid three-stats">
          <StatCard
            label="Active Alerts"
            value={healthAlerts.length}
            note="Evaluated from database"
          />
          <StatCard
            label="Tracked Skills"
            value={skills.length}
            note="Monitored for activity"
          />
          <StatCard
            label="Tracked Projects"
            value={projects.length}
            note="Monitored for milestones"
          />
        </div>

        <Panel title="Development Health Alerts">
          {healthAlerts.length === 0 ? (
            <div className="alert-note">
              <strong>All clear!</strong> No inactivity or risk alerts detected
              for your current records.
            </div>
          ) : (
            healthAlerts.map((alert, idx) => (
              <div className="alert-note" key={alert.id || idx}>
                <strong>{alert.title || formatStatusLabel(alert.category)}</strong>
                {alert.reason && <p>{alert.reason}</p>}
              </div>
            ))
          )}
        </Panel>
      </>
    );
  }

  function NextStepsPage() {
    return (
      <>
        <PageHeader
          title="Next Steps"
          description="Recommended next actions generated from your database records."
          userName={currentUser.name}
        />

        <Panel title="Recommended Next Steps">
          {nextSteps.length === 0 ? (
            <EmptyState message="No next steps returned from backend yet." />
          ) : (
            nextSteps.map((step, idx) => (
              <div className="simple-row" key={step.id || idx}>
                <div>
                  <strong>{step.title}</strong>
                  {step.reason && <p className="muted">{step.reason}</p>}
                </div>
                <span>{formatStatusLabel(step.targetType || "Action")}</span>
              </div>
            ))
          )}
        </Panel>
      </>
    );
  }

  function AIAssistantPage() {
    return (
      <>
        <PageHeader
          title="AI Assistant"
          description="Ask questions grounded in your MyGrowthDiary PostgreSQL data."
          userName={currentUser.name}
        />

        <Panel title="Ask Your Learning Assistant">
          <div className="assistant-intro">
            <span className="assistant-icon">✦</span>
            <div>
              <h4>Hello! How can I help?</h4>
              <p>
                Ask about your CGPA trend, skills, projects, health alerts, or
                next steps.
              </p>
            </div>
          </div>

          <form className="assistant-form" onSubmit={sendAssistantQuestion}>
            <input
              value={assistantQuestion}
              onChange={(event) => setAssistantQuestion(event.target.value)}
              placeholder="Ask about your CGPA, skills, projects, or next steps..."
              disabled={assistantLoading}
            />
            <button
              className="primary-button"
              type="submit"
              disabled={assistantLoading}
            >
              {assistantLoading ? "Asking..." : "Send"}
            </button>
          </form>

          {assistantMessage && (
            <div className="assistant-response">
              <p>{assistantMessage}</p>
              {assistantRelated.length > 0 && (
                <div style={{ marginTop: "8px" }}>
                  <strong>Related records:</strong>
                  <ul>
                    {assistantRelated.map((item, idx) => (
                      <li key={idx}>{item.title}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </Panel>

        <Panel title="Suggested Questions">
          {[
            "What is my current CGPA and semester trend?",
            "Show my skills progress summary",
            "What are my next recommended steps?",
          ].map((question) => (
            <button
              className="suggestion-button"
              type="button"
              key={question}
              onClick={() => setAssistantQuestion(question)}
            >
              {question}
            </button>
          ))}
        </Panel>
      </>
    );
  }

  // ==============================
  // PAGE NAVIGATION
  // ==============================

  function renderPage() {
    switch (activePage) {
      case "Dashboard":
        return DashboardPage();
      case "Academic":
        return (
          <AcademicPage
            academicRecords={academicRecords}
            setAcademicRecords={setAcademicRecords}
            dashboardData={dashboardData}
            setDashboardData={setDashboardData}
          />
        );
      case "Skills & Learning":
        return SkillsPage();
      case "Projects":
        return ProjectsPage();
      case "Research":
        return ResearchPage();
      case "Achievements":
        return AchievementsPage();
      case "Timeline":
        return TimelinePage();
      case "Reports":
        return ReportsPage();
      case "Health Check":
        return HealthCheckPage();
      case "Next Steps":
        return NextStepsPage();
      case "AI Assistant":
        return AIAssistantPage();
      default:
        return DashboardPage();
    }
  }

  // ==============================
  // LOGIN SCREEN
  // ==============================

  if (!isLoggedIn) {
    return <Login onLogin={handleLoginSuccess} />;
  }

  // ==============================
  // MAIN LAYOUT
  // ==============================

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>📖 MyGrowthDiary</h2>
          <p>Learn · Build · Grow</p>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <button
              type="button"
              key={item}
              className={`nav-item ${activePage === item ? "active" : ""}`}
              onClick={() => setActivePage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div style={{ padding: "12px 16px" }}>
          <button
            type="button"
            className="nav-item"
            style={{ width: "100%", textAlign: "left" }}
            onClick={handleLogout}
          >
            Sign Out
          </button>
        </div>
      </aside>

      <main className="main-content">{renderPage()}</main>
    </div>
  );
}

export default App;