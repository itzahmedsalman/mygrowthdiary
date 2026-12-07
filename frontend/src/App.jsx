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
// STORAGE & FORMAT HELPERS
// ==============================

function loadSession() {
  try {
    const raw =
      localStorage.getItem("mgd_auth") || sessionStorage.getItem("mgd_auth");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(sessionData, rememberMe) {
  try {
    const serialized = JSON.stringify(sessionData);
    sessionStorage.setItem("mgd_auth", serialized);
    if (rememberMe) {
      localStorage.setItem("mgd_auth", serialized);
    } else {
      localStorage.removeItem("mgd_auth");
    }
  } catch (error) {
    console.error("Saving session error:", error);
  }
}

function clearSession() {
  localStorage.removeItem("mgd_auth");
  sessionStorage.removeItem("mgd_auth");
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

const actionButtonStyle = {
  padding: "6px 12px",
  borderRadius: "8px",
  border: "1px solid #d6c8b8",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "13px",
  background: "#f8f3ec",
  color: "#4a3525",
};

const editButtonStyle = {
  ...actionButtonStyle,
  background: "#efe5d8",
  color: "#4a3525",
};

const deleteButtonStyle = {
  ...actionButtonStyle,
  background: "#fff0ef",
  color: "#b42318",
  border: "1px solid #f5d0cd",
};

// ==============================
// MAIN APP
// ==============================

function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  // AUTH STATE
  const [authSession, setAuthSession] = useState(() => loadSession());
  const isLoggedIn = Boolean(authSession?.user || authSession?.token);
  const currentUser = authSession?.user || { name: "Student", email: "" };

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

  // ADD FORM STATES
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

  // EDIT STATES
  const [editingSkillId, setEditingSkillId] = useState(null);
  const [skillEditForm, setSkillEditForm] = useState({
    name: "",
    status: "in_progress",
    progressPercent: 0,
  });

  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectEditForm, setProjectEditForm] = useState({
    name: "",
    status: "active",
  });

  const [editingResearchId, setEditingResearchId] = useState(null);
  const [researchEditForm, setResearchEditForm] = useState({
    title: "",
    status: "literature_review",
  });

  const [editingAchievementId, setEditingAchievementId] = useState(null);
  const [achievementEditForm, setAchievementEditForm] = useState({
    title: "",
    date: "",
    description: "",
  });

  const [editingAcademicId, setEditingAcademicId] = useState(null);
  const [academicEditForm, setAcademicEditForm] = useState({
    semester: "",
    cgpa: "",
  });

  // ASSISTANT STATE
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantMessage, setAssistantMessage] = useState("");
  const [assistantRelated, setAssistantRelated] = useState([]);
  const [assistantLoading, setAssistantLoading] = useState(false);
  const [semesterInput, setSemesterInput] = useState("");
  const [cgpaInput, setCgpaInput] = useState("");
  const [submittingAcademic, setSubmittingAcademic] = useState(false);
  const [academicFormError, setAcademicFormError] = useState("");

  function resetAllDataState() {
    setDashboardData(null);
    setAcademicRecords([]);
    setSkills([]);
    setProjects([]);
    setResearch([]);
    setAchievements([]);
    setHealthAlerts([]);
    setNextSteps([]);
    setReportSummary(null);
  }

  async function refreshAllBackendData() {
    if (!loadSession()) return;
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

      setDashboardData(dashRes);
      setAcademicRecords(Array.isArray(acadRes) ? acadRes : []);
      setSkills(Array.isArray(skillsRes) ? skillsRes : []);
      setProjects(Array.isArray(projectsRes) ? projectsRes : []);
      setResearch(Array.isArray(researchRes) ? researchRes : []);
      setAchievements(Array.isArray(achRes) ? achRes : []);
      setHealthAlerts(Array.isArray(healthRes) ? healthRes : []);
      setNextSteps(Array.isArray(stepsRes) ? stepsRes : []);
      setReportSummary(reportRes);
    } finally {
      setLoadingPageData(false);
    }
  }

  useEffect(() => {
    if (isLoggedIn) {
      refreshAllBackendData();
    } else {
      resetAllDataState();
    }
  }, [isLoggedIn, authSession?.user?.id]);

  function handleLoginSuccess(sessionData, rememberMe) {
    saveSession(sessionData, rememberMe);
    resetAllDataState();
    setAuthSession(sessionData);
    setActivePage("Dashboard");
  }

  function handleLogout() {
    clearSession();
    resetAllDataState();
    setAuthSession(null);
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
  // SKILLS HANDLERS (ADD, EDIT, QUICK UPDATE, DELETE)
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

  function startSkillEdit(skill) {
    setEditingSkillId(skill.id);
    setSkillEditForm({
      name: skill.name,
      status: skill.status || "in_progress",
      progressPercent: Number(skill.progressPercent ?? 0),
    });
  }

  async function saveSkillEdit(event) {
    event.preventDefault();
    try {
      await api.updateSkill(editingSkillId, {
        name: skillEditForm.name.trim(),
        status: skillEditForm.status,
        progressPercent: Number(skillEditForm.progressPercent),
      });
      setEditingSkillId(null);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update skill.");
    }
  }

  async function handleDeleteSkill(id) {
    if (!window.confirm("Delete this skill?")) return;
    try {
      await api.deleteSkill(id);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to delete skill.");
    }
  }

  // ==============================
  // PROJECTS HANDLERS (ADD, EDIT, STATUS CHANGE, DELETE)
  // ==============================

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

  async function handleQuickProjectStatus(id, status) {
    try {
      await api.updateProject(id, { status });
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update project status.");
    }
  }

  function startProjectEdit(project) {
    setEditingProjectId(project.id);
    setProjectEditForm({
      name: project.name,
      status: project.status || "active",
    });
  }

  async function saveProjectEdit(event) {
    event.preventDefault();
    try {
      await api.updateProject(editingProjectId, {
        name: projectEditForm.name.trim(),
        status: projectEditForm.status,
      });
      setEditingProjectId(null);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update project.");
    }
  }

  async function handleDeleteProject(id) {
    if (!window.confirm("Delete this project?")) return;
    try {
      await api.deleteProject(id);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to delete project.");
    }
  }

  // ==============================
  // RESEARCH HANDLERS (ADD, EDIT, STATUS CHANGE, DELETE)
  // ==============================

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

  async function handleQuickResearchStatus(id, status) {
    try {
      await api.updateResearch(id, { status });
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update research stage.");
    }
  }

  function startResearchEdit(item) {
    setEditingResearchId(item.id);
    setResearchEditForm({
      title: item.title,
      status: item.status || "literature_review",
    });
  }

  async function saveResearchEdit(event) {
    event.preventDefault();
    try {
      await api.updateResearch(editingResearchId, {
        title: researchEditForm.title.trim(),
        status: researchEditForm.status,
      });
      setEditingResearchId(null);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update research.");
    }
  }

  async function handleDeleteResearch(id) {
    if (!window.confirm("Delete this research entry?")) return;
    try {
      await api.deleteResearch(id);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to delete research.");
    }
  }

  // ==============================
  // ACHIEVEMENTS HANDLERS (ADD, EDIT, DELETE)
  // ==============================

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

  function startAchievementEdit(item) {
    setEditingAchievementId(item.id);
    setAchievementEditForm({
      title: item.title,
      date: item.date || new Date().toISOString().slice(0, 10),
      description: item.description || "",
    });
  }

  async function saveAchievementEdit(event) {
    event.preventDefault();
    try {
      await api.updateAchievement(editingAchievementId, {
        title: achievementEditForm.title.trim(),
        date: achievementEditForm.date,
        description: achievementEditForm.description.trim(),
      });
      setEditingAchievementId(null);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to update achievement.");
    }
  }

  async function handleDeleteAchievement(id) {
    if (!window.confirm("Delete this achievement?")) return;
    try {
      await api.deleteAchievement(id);
      await refreshAllBackendData();
    } catch (err) {
      alert(err.message || "Failed to delete achievement.");
    }
  }

  // ==============================
  // AI ASSISTANT HANDLER
  // ==============================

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
              <EmptyState message="No skills recorded yet. Add your first skill under Skills & Learning." />
            ) : (
              skills.map((skill) => {
                const pct = Number(skill.progressPercent ?? 0);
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
              <EmptyState message="Your recent milestones and updates will appear here." />
            ) : (
              recentActivities.slice(0, 5).map((act, idx) => (
                <div className="activity-item" key={act.id || idx}>
                  <span className="activity-dot" />
                  <div>
                    <strong>{act.title}</strong>
                    <p>{act.subtitle}{act.date ? ` · ${act.date}` : ""}</p>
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
                    : project.status === "planned"
                    ? 15
                    : milestones.length > 0
                    ? Math.round((completedCount / milestones.length) * 100)
                    : 50;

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
                        : "Personal project"}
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

  function AcademicPage() {
    const latestRecord =
      academicRecords.length > 0
        ? academicRecords[academicRecords.length - 1]
        : null;

    const displayedCgpa =
      latestRecord?.cgpa ?? dashboardData?.academic?.currentCgpa ?? "0.00";

    async function handleAddRecord(e) {
      e.preventDefault();
      setAcademicFormError("");
      const trimmedSemester = semesterInput.trim();
      const numericCgpa = Number(cgpaInput);

      if (!trimmedSemester) {
        setAcademicFormError("Semester name is required.");
        return;
      }
      if (
        cgpaInput === "" ||
        Number.isNaN(numericCgpa) ||
        numericCgpa < 0 ||
        numericCgpa > 4
      ) {
        setAcademicFormError("CGPA must be between 0.00 and 4.00.");
        return;
      }

      try {
        setSubmittingAcademic(true);
        await api.createAcademicRecord({
          semester: trimmedSemester,
          cgpa: numericCgpa,
        });
        setSemesterInput("");
        setCgpaInput("");
        await refreshAllBackendData();
      } catch (err) {
        setAcademicFormError(err.message || "Failed to save academic record.");
      } finally {
        setSubmittingAcademic(false);
      }
    }

    function startAcademicEdit(record) {
      setEditingAcademicId(record.id);
      setAcademicEditForm({
        semester: record.semester,
        cgpa: String(record.cgpa),
      });
    }

    async function saveAcademicEdit(e) {
      e.preventDefault();
      try {
        await api.updateAcademicRecord(editingAcademicId, {
          semester: academicEditForm.semester.trim(),
          cgpa: Number(academicEditForm.cgpa),
        });
        setEditingAcademicId(null);
        await refreshAllBackendData();
      } catch (err) {
        alert(err.message || "Failed to update semester.");
      }
    }

    async function handleDeleteAcademic(id) {
      if (!window.confirm("Delete this semester record?")) return;
      try {
        await api.deleteAcademicRecord(id);
        await refreshAllBackendData();
      } catch (err) {
        alert(err.message || "Failed to delete semester.");
      }
    }

    return (
      <>
        <PageHeader
          title="Academic Progress"
          description="Monitor, edit, and manage your semester CGPA records."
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
            value={academicRecords.length}
            note="Your entries"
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
              placeholder="Semester (e.g., Semester 1)"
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
              disabled={submittingAcademic}
            >
              {submittingAcademic ? "Saving..." : "Save Record"}
            </button>
          </form>
          {academicFormError && <ErrorMessage message={academicFormError} />}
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
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {academicRecords.map((record) =>
                    editingAcademicId === record.id ? (
                      <tr key={record.id}>
                        <td>
                          <input
                            value={academicEditForm.semester}
                            onChange={(e) =>
                              setAcademicEditForm((p) => ({
                                ...p,
                                semester: e.target.value,
                              }))
                            }
                          />
                        </td>
                        <td>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="4"
                            value={academicEditForm.cgpa}
                            onChange={(e) =>
                              setAcademicEditForm((p) => ({
                                ...p,
                                cgpa: e.target.value,
                              }))
                            }
                          />
                        </td>
                        <td>-</td>
                        <td style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            className="primary-button"
                            onClick={saveAcademicEdit}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            style={actionButtonStyle}
                            onClick={() => setEditingAcademicId(null)}
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ) : (
                      <tr key={record.id}>
                        <td>{record.semester}</td>
                        <td>{Number(record.cgpa).toFixed(2)}</td>
                        <td>
                          {record.recordedAt
                            ? new Date(record.recordedAt).toLocaleDateString()
                            : "-"}
                        </td>
                        <td style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            style={editButtonStyle}
                            onClick={() => startAcademicEdit(record)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            style={deleteButtonStyle}
                            onClick={() => handleDeleteAcademic(record.id)}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    )
                  )}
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
          description="Add, update progress, change status, or delete your skills."
          userName={currentUser.name}
        />

        <Panel title="Add Skill">
          <form className="form-grid" onSubmit={handleAddSkill}>
            <label>
              Skill name
              <input
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g., C++, PostgreSQL, React"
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
            <Loading message="Loading skills..." />
          ) : skills.length === 0 ? (
            <EmptyState message="No skills found yet. Add your first skill above." />
          ) : (
            skills.map((skill) => {
              const pct = Number(skill.progressPercent ?? 0);
              return (
                <div className="skill-row" key={skill.id}>
                  {editingSkillId === skill.id ? (
                    <form className="form-grid" onSubmit={saveSkillEdit}>
                      <label>
                        Skill name
                        <input
                          value={skillEditForm.name}
                          onChange={(e) =>
                            setSkillEditForm((p) => ({
                              ...p,
                              name: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label>
                        Progress: {skillEditForm.progressPercent}%
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={skillEditForm.progressPercent}
                          onChange={(e) =>
                            setSkillEditForm((p) => ({
                              ...p,
                              progressPercent: Number(e.target.value),
                              status:
                                Number(e.target.value) === 100
                                  ? "completed"
                                  : p.status === "completed"
                                  ? "in_progress"
                                  : p.status,
                            }))
                          }
                        />
                      </label>

                      <label>
                        Status
                        <select
                          value={skillEditForm.status}
                          onChange={(e) =>
                            setSkillEditForm((p) => ({
                              ...p,
                              status: e.target.value,
                              progressPercent:
                                e.target.value === "completed"
                                  ? 100
                                  : p.progressPercent,
                            }))
                          }
                        >
                          <option value="not_started">Not Started</option>
                          <option value="in_progress">In Progress</option>
                          <option value="completed">Completed</option>
                        </select>
                      </label>

                      <div className="card-actions">
                        <button className="primary-button" type="submit">
                          Save Changes
                        </button>
                        <button
                          type="button"
                          style={actionButtonStyle}
                          onClick={() => setEditingSkillId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div className="progress-heading">
                        <div>
                          <strong>{skill.name}</strong>
                          <p className="muted">
                            Status: {formatStatusLabel(skill.status)}
                          </p>
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                          <strong>{pct}%</strong>
                          <button
                            type="button"
                            style={editButtonStyle}
                            onClick={() => startSkillEdit(skill)}
                          >
                            Edit / Update
                          </button>
                          <button
                            type="button"
                            style={deleteButtonStyle}
                            onClick={() => handleDeleteSkill(skill.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <ProgressBar value={pct} />
                    </>
                  )}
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
          description="Create, edit, update status, or delete your projects."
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
                    : project.status === "planned"
                    ? 15
                    : milestones.length > 0
                    ? Math.round((completedCount / milestones.length) * 100)
                    : 50;

                return (
                  <div className="project-card" key={project.id}>
                    {editingProjectId === project.id ? (
                      <form className="form-grid" onSubmit={saveProjectEdit}>
                        <label>
                          Project name
                          <input
                            value={projectEditForm.name}
                            onChange={(e) =>
                              setProjectEditForm((p) => ({
                                ...p,
                                name: e.target.value,
                              }))
                            }
                            required
                          />
                        </label>

                        <label>
                          Status
                          <select
                            value={projectEditForm.status}
                            onChange={(e) =>
                              setProjectEditForm((p) => ({
                                ...p,
                                status: e.target.value,
                              }))
                            }
                          >
                            <option value="planned">Planned</option>
                            <option value="active">Active</option>
                            <option value="on_hold">On Hold</option>
                            <option value="completed">Completed</option>
                          </select>
                        </label>

                        <div className="card-actions">
                          <button className="primary-button" type="submit">
                            Save
                          </button>
                          <button
                            type="button"
                            style={actionButtonStyle}
                            onClick={() => setEditingProjectId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    ) : (
                      <>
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
                            : "Personal project"}
                        </p>
                        <ProgressBar value={pct} />
                        <small>{pct}% completed</small>

                        <label
                          className="field-label"
                          htmlFor={`proj-status-${project.id}`}
                        >
                          Quick status update
                        </label>
                        <select
                          id={`proj-status-${project.id}`}
                          value={project.status}
                          onChange={(e) =>
                            handleQuickProjectStatus(project.id, e.target.value)
                          }
                        >
                          <option value="planned">Planned</option>
                          <option value="active">Active</option>
                          <option value="on_hold">On Hold</option>
                          <option value="completed">Completed</option>
                        </select>

                        <div className="card-actions" style={{ marginTop: "10px" }}>
                          <button
                            type="button"
                            style={editButtonStyle}
                            onClick={() => startProjectEdit(project)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            style={deleteButtonStyle}
                            onClick={() => handleDeleteProject(project.id)}
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    )}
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
          description="Record, advance stage, edit, or delete your research work."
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
                {editingResearchId === item.id ? (
                  <form
                    className="form-grid"
                    style={{ width: "100%" }}
                    onSubmit={saveResearchEdit}
                  >
                    <label>
                      Title
                      <input
                        value={researchEditForm.title}
                        onChange={(e) =>
                          setResearchEditForm((p) => ({
                            ...p,
                            title: e.target.value,
                          }))
                        }
                        required
                      />
                    </label>
                    <label>
                      Stage
                      <select
                        value={researchEditForm.status}
                        onChange={(e) =>
                          setResearchEditForm((p) => ({
                            ...p,
                            status: e.target.value,
                          }))
                        }
                      >
                        <option value="topic_selection">Topic Selection</option>
                        <option value="literature_review">Literature Review</option>
                        <option value="drafting">Drafting</option>
                        <option value="published">Published</option>
                      </select>
                    </label>
                    <div className="card-actions">
                      <button className="primary-button" type="submit">
                        Save
                      </button>
                      <button
                        type="button"
                        style={actionButtonStyle}
                        onClick={() => setEditingResearchId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div>
                      <h4>{item.title}</h4>
                      <p>
                        Updated:{" "}
                        {item.lastActivityAt
                          ? new Date(item.lastActivityAt).toLocaleDateString()
                          : "Recently"}
                      </p>
                    </div>

                    <div className="card-actions" style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                      <select
                        value={item.status}
                        onChange={(e) =>
                          handleQuickResearchStatus(item.id, e.target.value)
                        }
                      >
                        <option value="topic_selection">Topic Selection</option>
                        <option value="literature_review">Literature Review</option>
                        <option value="drafting">Drafting</option>
                        <option value="published">Published</option>
                      </select>
                      <button
                        type="button"
                        style={editButtonStyle}
                        onClick={() => startResearchEdit(item)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        style={deleteButtonStyle}
                        onClick={() => handleDeleteResearch(item.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </>
                )}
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
          description="Save, edit, or delete your personal milestones."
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
              message="Your achievements will appear here once added."
            />
          ) : (
            <div className="achievement-grid">
              {achievements.map((item) => (
                <article className="achievement-card" key={item.id}>
                  {editingAchievementId === item.id ? (
                    <form className="form-grid" onSubmit={saveAchievementEdit}>
                      <label>
                        Title
                        <input
                          value={achievementEditForm.title}
                          onChange={(e) =>
                            setAchievementEditForm((p) => ({
                              ...p,
                              title: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label>
                        Date
                        <input
                          type="date"
                          value={achievementEditForm.date}
                          onChange={(e) =>
                            setAchievementEditForm((p) => ({
                              ...p,
                              date: e.target.value,
                            }))
                          }
                          required
                        />
                      </label>
                      <label>
                        Description
                        <input
                          value={achievementEditForm.description}
                          onChange={(e) =>
                            setAchievementEditForm((p) => ({
                              ...p,
                              description: e.target.value,
                            }))
                          }
                        />
                      </label>
                      <div className="card-actions">
                        <button className="primary-button" type="submit">
                          Save
                        </button>
                        <button
                          type="button"
                          style={actionButtonStyle}
                          onClick={() => setEditingAchievementId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <span className="achievement-icon">🏆</span>
                      <h4>{item.title}</h4>
                      <p>{item.date}</p>
                      {item.description && (
                        <p className="muted">{item.description}</p>
                      )}
                      <div className="card-actions" style={{ marginTop: "10px" }}>
                        <button
                          type="button"
                          style={editButtonStyle}
                          onClick={() => startAchievementEdit(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          style={deleteButtonStyle}
                          onClick={() => handleDeleteAchievement(item.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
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
          description="Live chronological feed of your semesters, skills, projects, research, and achievements."
          userName={currentUser.name}
        />

        <Panel title="Growth Timeline">
          {timelineEvents.length === 0 ? (
            <EmptyState message="Your timeline updates automatically as you add semesters, skills, projects, research, or achievements." />
          ) : (
            <div className="timeline">
              {timelineEvents.map((ev, index) => (
                <div className="timeline-event" key={ev.id || index}>
                  <span className="timeline-dot" />
                  <div>
                    <small>
                      {ev.subtitle}
                      {ev.date ? ` · ${ev.date}` : ""}
                    </small>
                    <h4>{ev.title}</h4>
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
          description="Live progress summary grounded in your personal records."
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
              const pct = Number(skill.progressPercent ?? 0);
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
          description="Activity and inactivity alerts evaluated from your personal records."
          userName={currentUser.name}
        />

        <div className="stats-grid three-stats">
          <StatCard
            label="Active Alerts"
            value={healthAlerts.length}
            note="Evaluated from your records"
          />
          <StatCard
            label="Tracked Skills"
            value={skills.length}
            note="Monitored for activity"
          />
          <StatCard
            label="Tracked Projects"
            value={projects.length}
            note="Monitored for progress"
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
                {alert.detail && <p>{alert.detail}</p>}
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
          description="Recommended next actions generated from your personal progress."
          userName={currentUser.name}
        />

        <Panel title="Recommended Next Steps">
          {nextSteps.length === 0 ? (
            <EmptyState message="No overdue or pending items right now—keep adding or updating your progress!" />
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
          description="Ask questions grounded in your personal MyGrowthDiary data."
          userName={currentUser.name}
        />

        <Panel title="Ask Your Learning Assistant">
          <div className="assistant-intro">
            <span className="assistant-icon">✦</span>
            <div>
              <h4>Hello, {currentUser.name}! How can I help?</h4>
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
        return AcademicPage();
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
          <p>{currentUser.name}</p>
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