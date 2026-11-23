
import { useEffect, useMemo, useState } from "react";
import "./App.css";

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

      <p>
        Check whether the MyGrowthDiary backend server is reachable.
      </p>

      <button
        type="button"
        className="primary-button"
        onClick={checkConnection}
        disabled={loading}
      >
        {loading ? "Checking..." : "Check Backend Connection"}
      </button>

      {loading && (
        <Loading message="Connecting to backend..." />
      )}

      {error && (
        <ErrorMessage
          message={error}
          onRetry={checkConnection}
        />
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
// LOCAL STORAGE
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

// ==============================
// INITIAL DATA
// ==============================

const initialSkills = [
  { id: 1, name: "HTML & CSS", category: "Frontend", progress: 80 },
  { id: 2, name: "JavaScript", category: "Programming", progress: 60 },
  { id: 3, name: "React", category: "Frontend", progress: 35 },
  { id: 4, name: "Database / SQL", category: "Database", progress: 55 },
];

const initialProjects = [
  { id: 1, name: "MyGrowthDiary", category: "DBMS", status: "In Progress", progress: 70 },
  { id: 2, name: "Portfolio Website", category: "Web Development", status: "Completed", progress: 100 },
  { id: 3, name: "Practice Projects", category: "JavaScript", status: "In Progress", progress: 45 },
];

const initialResearch = [
  { id: 1, title: "Learning Management Systems", topic: "Education Technology", status: "In Progress", date: "2026-11-02" },
  { id: 2, title: "Database Management Research", topic: "Database", status: "Planning", date: "2026-11-04" },
];

const initialAchievements = [
  { id: 1, title: "Completed HTML & CSS Basics", category: "Learning", date: "2026-10-15" },
  { id: 2, title: "Started React Learning", category: "Learning", date: "2026-10-20" },
  { id: 3, title: "Started MyGrowthDiary Project", category: "Project", date: "2026-10-23" },
];

const initialGoals = [
  { id: 1, title: "Complete React fundamentals", done: false },
  { id: 2, title: "Practice JavaScript daily", done: false },
  { id: 3, title: "Improve SQL knowledge", done: true },
  { id: 4, title: "Complete MyGrowthDiary frontend", done: false },
];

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

function PageHeader({ title, description }) {
  return (
    <header className="page-header">
      <div>
        <p className="eyebrow">MY GROWTH DIARY</p>
        <h1>{title}</h1>
        <p className="subtitle">{description}</p>
      </div>
      <div className="profile-avatar" title="User profile">S</div>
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
  padding: "8px 14px",
  borderRadius: "8px",
  border: "1px solid #dce6df",
  cursor: "pointer",
  fontWeight: 600,
  fontSize: "13px",
};

const editButtonStyle = {
  ...actionButtonStyle,
  background: "#edf5ef",
  color: "#285b3d",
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
  const [dashboardData, setDashboardData] = useState(null);

  useEffect(() => {
    let active = true;
    api
      .getDashboard()
      .then((res) => {
        if (active) setDashboardData(res);
      })
      .catch((err) => console.error("Dashboard API error:", err));
    return () => {
      active = false;
    };
  }, []);

  const [academicRecords, setAcademicRecords] = useState([]);

  useEffect(() => {
    let active = true;
    api
      .getAcademicRecords()
      .then((rows) => {
        if (active && Array.isArray(rows)) setAcademicRecords(rows);
      })
      .catch((err) => console.error("Academic records API error:", err));
    return () => {
      active = false;
    };
  }, []);

  const [skills] = useState(initialSkills);

  const [projects, setProjects] = useState(() =>
    loadData("mgd_projects", initialProjects)
  );

  const [research, setResearch] = useState(() =>
    loadData("mgd_research", initialResearch)
  );

  const [achievements, setAchievements] = useState(() =>
    loadData("mgd_achievements", initialAchievements)
  );

  const [goals, setGoals] = useState(() =>
    loadData("mgd_goals", initialGoals)
  );

  const [healthChecks, setHealthChecks] = useState(() =>
    loadData("mgd_healthChecks", [])
  );

  const [researchTitle, setResearchTitle] = useState("");
  const [researchTopic, setResearchTopic] = useState("");

  const [achievementTitle, setAchievementTitle] = useState("");
  const [achievementCategory, setAchievementCategory] = useState("Learning");

  const [goalTitle, setGoalTitle] = useState("");
  const [projectSearch, setProjectSearch] = useState("");

  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantMessage, setAssistantMessage] = useState("");

  // EDIT STATES

  const [editingProjectId, setEditingProjectId] = useState(null);
  const [projectEditForm, setProjectEditForm] = useState({
    name: "",
    category: "",
    status: "Planning",
    progress: 0,
  });

  const [editingResearchId, setEditingResearchId] = useState(null);
  const [researchEditForm, setResearchEditForm] = useState({
    title: "",
    topic: "",
    status: "Planning",
    date: "",
  });

  const [editingAchievementId, setEditingAchievementId] = useState(null);
  const [achievementEditForm, setAchievementEditForm] = useState({
    title: "",
    category: "Learning",
    date: "",
  });

  // ==============================
  // SAVE DATA
  // ==============================

  useEffect(() => {
    saveData("mgd_projects", projects);
  }, [projects]);

  useEffect(() => {
    saveData("mgd_research", research);
  }, [research]);

  useEffect(() => {
    saveData("mgd_achievements", achievements);
  }, [achievements]);

  useEffect(() => {
    saveData("mgd_goals", goals);
  }, [goals]);

  useEffect(() => {
    saveData("mgd_healthChecks", healthChecks);
  }, [healthChecks]);

  // ==============================
  // CALCULATIONS
  // ==============================

  const completedGoals = goals.filter((goal) => goal.done).length;

  const completedProjects = projects.filter(
    (project) => project.status === "Completed"
  ).length;

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        project.name.toLowerCase().includes(projectSearch.toLowerCase())
      ),
    [projects, projectSearch]
  );

  // ==============================
  // ADD FUNCTIONS
  // ==============================

  function addResearch(event) {
    event.preventDefault();

    const titleError = validateRequired(researchTitle, "Research title");
    const topicError = validateRequired(researchTopic, "Research topic");

    if (titleError || topicError) {
      alert(titleError || topicError);
      return;
    }

    setResearch((previous) => [
      ...previous,
      {
        id: Date.now(),
        title: researchTitle.trim(),
        topic: researchTopic.trim(),
        status: "Planning",
        date: new Date().toISOString().slice(0, 10),
      },
    ]);

    setResearchTitle("");
    setResearchTopic("");
  }

  function addAchievement(event) {
    event.preventDefault();

    const error = validateRequired(
      achievementTitle,
      "Achievement title"
    );

    if (error) {
      alert(error);
      return;
    }

    setAchievements((previous) => [
      ...previous,
      {
        id: Date.now(),
        title: achievementTitle.trim(),
        category: achievementCategory,
        date: new Date().toISOString().slice(0, 10),
      },
    ]);

    setAchievementTitle("");
  }

  function addGoal(event) {
    event.preventDefault();

    const error = validateRequired(goalTitle, "Goal title");

    if (error) {
      alert(error);
      return;
    }

    setGoals((previous) => [
      ...previous,
      {
        id: Date.now(),
        title: goalTitle.trim(),
        done: false,
      },
    ]);

    setGoalTitle("");
  }

  // ==============================
  // GOAL AND HEALTH FUNCTIONS
  // ==============================

  function toggleGoal(id) {
    setGoals((previous) =>
      previous.map((goal) =>
        goal.id === id ? { ...goal, done: !goal.done } : goal
      )
    );
  }

  function toggleHealth(item) {
    setHealthChecks((previous) =>
      previous.includes(item)
        ? previous.filter((value) => value !== item)
        : [...previous, item]
    );
  }

  // ==============================
  // PROJECT FUNCTIONS
  // ==============================

  function updateProjectStatus(id, status) {
    setProjects((previous) =>
      previous.map((project) =>
        project.id === id
          ? {
              ...project,
              status,
              progress: status === "Completed" ? 100 : project.progress,
            }
          : project
      )
    );
  }

  function startProjectEdit(project) {
    setEditingProjectId(project.id);

    setProjectEditForm({
      name: project.name,
      category: project.category,
      status: project.status,
      progress: project.progress,
    });
  }

  function saveProjectEdit(event) {
    event.preventDefault();

    const nameError = validateRequired(
      projectEditForm.name,
      "Project name"
    );

    const categoryError = validateRequired(
      projectEditForm.category,
      "Project category"
    );

    const progressError = validateProgress(projectEditForm.progress);

    if (nameError || categoryError || progressError) {
      alert(nameError || categoryError || progressError);
      return;
    }

    const progress = Number(projectEditForm.progress);

    setProjects((previous) =>
      previous.map((project) =>
        project.id === editingProjectId
          ? {
              ...project,
              ...projectEditForm,
              name: projectEditForm.name.trim(),
              category: projectEditForm.category.trim(),
              progress:
                projectEditForm.status === "Completed" ? 100 : progress,
            }
          : project
      )
    );

    setEditingProjectId(null);
  }

  function deleteProject(id) {
    if (!window.confirm("Are you sure you want to delete this project?")) {
      return;
    }

    setProjects((previous) =>
      previous.filter((project) => project.id !== id)
    );

    setEditingProjectId(null);
  }

  // ==============================
  // RESEARCH FUNCTIONS
  // ==============================

  function startResearchEdit(item) {
    setEditingResearchId(item.id);

    setResearchEditForm({
      title: item.title,
      topic: item.topic,
      status: item.status,
      date: item.date,
    });
  }

  function saveResearchEdit(event) {
    event.preventDefault();

    const titleError = validateRequired(
      researchEditForm.title,
      "Research title"
    );

    const topicError = validateRequired(
      researchEditForm.topic,
      "Research topic"
    );

    if (titleError || topicError) {
      alert(titleError || topicError);
      return;
    }

    setResearch((previous) =>
      previous.map((item) =>
        item.id === editingResearchId
          ? {
              ...item,
              ...researchEditForm,
              title: researchEditForm.title.trim(),
              topic: researchEditForm.topic.trim(),
            }
          : item
      )
    );

    setEditingResearchId(null);
  }

  function deleteResearch(id) {
    if (!window.confirm("Are you sure you want to delete this research activity?")) {
      return;
    }

    setResearch((previous) =>
      previous.filter((item) => item.id !== id)
    );

    setEditingResearchId(null);
  }

  // ==============================
  // ACHIEVEMENT FUNCTIONS
  // ==============================

  function startAchievementEdit(item) {
    setEditingAchievementId(item.id);

    setAchievementEditForm({
      title: item.title,
      category: item.category,
      date: item.date,
    });
  }

  function saveAchievementEdit(event) {
    event.preventDefault();

    const error = validateRequired(
      achievementEditForm.title,
      "Achievement title"
    );

    if (error) {
      alert(error);
      return;
    }

    setAchievements((previous) =>
      previous.map((item) =>
        item.id === editingAchievementId
          ? {
              ...item,
              ...achievementEditForm,
              title: achievementEditForm.title.trim(),
            }
          : item
      )
    );

    setEditingAchievementId(null);
  }

  function deleteAchievement(id) {
    if (!window.confirm("Are you sure you want to delete this achievement?")) {
      return;
    }

    setAchievements((previous) =>
      previous.filter((item) => item.id !== id)
    );

    setEditingAchievementId(null);
  }

  // ==============================
  // AI ASSISTANT
  // ==============================

  function sendAssistantQuestion(event) {
    event.preventDefault();

    const error = validateRequired(
      assistantQuestion,
      "Your question"
    );

    if (error) {
      alert(error);
      return;
    }

    setAssistantMessage(
      "This is a UI preview. Connect an AI API in a future integration step to receive real AI-generated answers."
    );

    setAssistantQuestion("");
  }

  // ==============================
  // DASHBOARD
  // ==============================

  function DashboardPage() {
    return (
      <>
        <PageHeader
          title="Welcome Back! 👋"
          description="Track your progress and keep growing every day."
        />

        <BackendStatus />

        <div className="stats-grid">
          <StatCard
            label="Academic CGPA"
            value={dashboardData?.academic?.currentCgpa ?? "3.48"}
            note="Current CGPA"
          />
          <StatCard
          label="Skills"
          value={dashboardData?.skillsSummary?.totalSkills ?? skills.length}
          note="Skills being tracked"
        />
        <StatCard
          label="Projects"
          value={dashboardData?.projectsSummary?.totalProjects ?? projects.length}
          note="Total projects"
        />
        <StatCard
          label="Achievements"
          value={dashboardData?.achievementsSummary?.totalAchievements ?? achievements.length}
          note="Milestones earned"
        />
        </div>

        <div className="two-column">
          <Panel title="Skills Progress">
            {skills.map((skill) => (
              <div className="progress-item" key={skill.id}>
                <div className="progress-heading">
                  <span>{skill.name}</span>
                  <strong>{skill.progress}%</strong>
                </div>
                <ProgressBar value={skill.progress} />
              </div>
            ))}
          </Panel>

          <Panel title="Recent Activities">
            {[
              ["MyGrowthDiary project", "Frontend development in progress"],
              ["React learning", "Improving frontend skills"],
              ["Academic tracking", "Monitoring semester progress"],
            ].map(([title, description]) => (
              <div className="activity-item" key={title}>
                <span className="activity-dot" />
                <div>
                  <strong>{title}</strong>
                  <p>{description}</p>
                </div>
              </div>
            ))}
          </Panel>
        </div>

        <Panel title="Project Overview">
          {projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              message="Your projects will appear here."
            />
          ) : (
            <div className="project-grid">
              {projects.map((project) => (
                <div className="project-card" key={project.id}>
                  <div className="card-topline">
                    <h4>{project.name}</h4>
                    <span className={`status ${project.status === "Completed" ? "success" : "progress-status"}`}>
                      {project.status}
                    </span>
                  </div>
                  <p>{project.category}</p>
                  <ProgressBar value={project.progress} />
                  <small>{project.progress}% completed</small>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==============================
  // ACADEMIC
  // ==============================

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
      latestRecord?.cgpa ?? dashboardData?.academic?.currentCgpa ?? "3.48";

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

  // ==============================
  // SKILLS
  // ==============================

  function SkillsPage() {
    return (
      <>
        <PageHeader
          title="Skills & Learning"
          description="Track skills, learning topics and your progress."
        />

        <Panel title="My Skills">
          {skills.map((skill) => (
            <div className="skill-row" key={skill.id}>
              <div className="progress-heading">
                <div>
                  <strong>{skill.name}</strong>
                  <p className="muted">{skill.category}</p>
                </div>
                <strong>{skill.progress}%</strong>
              </div>
              <ProgressBar value={skill.progress} />
            </div>
          ))}
        </Panel>

        <Panel title="Learning Plan">
          <div className="simple-row">
            <strong>Current focus</strong>
            <span>React fundamentals</span>
          </div>
          <div className="simple-row">
            <strong>Next topic</strong>
            <span>React components and props</span>
          </div>
          <div className="simple-row">
            <strong>Practice</strong>
            <span>Build small projects regularly</span>
          </div>
        </Panel>
      </>
    );
  }

  // ==============================
  // PROJECTS
  // ==============================

  function ProjectsPage() {
    return (
      <>
        <PageHeader
          title="My Projects"
          description="Organize and monitor your project development."
        />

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
              message="Try another search or add a project."
            />
          ) : (
            <div className="project-grid">
              {filteredProjects.map((project) => (
                <div className="project-card" key={project.id}>
                  {editingProjectId === project.id ? (
                    <form className="form-grid" onSubmit={saveProjectEdit}>
                      <label>
                        Project name
                        <input
                          value={projectEditForm.name}
                          onChange={(event) =>
                            setProjectEditForm((previous) => ({
                              ...previous,
                              name: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label>
                        Category
                        <input
                          value={projectEditForm.category}
                          onChange={(event) =>
                            setProjectEditForm((previous) => ({
                              ...previous,
                              category: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label>
                        Status
                        <select
                          value={projectEditForm.status}
                          onChange={(event) =>
                            setProjectEditForm((previous) => ({
                              ...previous,
                              status: event.target.value,
                            }))
                          }
                        >
                          <option>Planning</option>
                          <option>In Progress</option>
                          <option>Completed</option>
                        </select>
                      </label>

                      <label>
                        Progress (%)
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={projectEditForm.progress}
                          onChange={(event) =>
                            setProjectEditForm((previous) => ({
                              ...previous,
                              progress: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <div className="form-actions">
                        <button className="primary-button" type="submit">
                          Save Changes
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
                        <span className={`status ${project.status === "Completed" ? "success" : "progress-status"}`}>
                          {project.status}
                        </span>
                      </div>

                      <p>{project.category}</p>
                      <ProgressBar value={project.progress} />
                      <small>{project.progress}% completed</small>

                      <label className="field-label" htmlFor={`project-${project.id}`}>
                        Update status
                      </label>

                      <select
                        id={`project-${project.id}`}
                        value={project.status}
                        onChange={(event) =>
                          updateProjectStatus(project.id, event.target.value)
                        }
                      >
                        <option>Planning</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>

                      <div className="card-actions">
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
                          onClick={() => deleteProject(project.id)}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </Panel>
      </>
    );
  }

  // ==============================
  // RESEARCH
  // ==============================

  function ResearchPage() {
    return (
      <>
        <PageHeader
          title="Research Activities"
          description="Record research topics and monitor research progress."
        />

        <Panel title="Add Research Activity">
          <form className="form-grid" onSubmit={addResearch}>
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
              Research topic
              <input
                value={researchTopic}
                onChange={(event) => setResearchTopic(event.target.value)}
                placeholder="Enter topic or field"
                required
              />
            </label>

            <button className="primary-button" type="submit">
              + Add Research
            </button>
          </form>
        </Panel>

        <Panel title="Research List">
          {research.length === 0 ? (
            <EmptyState
              title="No research activities"
              message="Add your first research activity."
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
                      Research title
                      <input
                        value={researchEditForm.title}
                        onChange={(event) =>
                          setResearchEditForm((previous) => ({
                            ...previous,
                            title: event.target.value,
                          }))
                        }
                        required
                      />
                    </label>

                    <label>
                      Topic
                      <input
                        value={researchEditForm.topic}
                        onChange={(event) =>
                          setResearchEditForm((previous) => ({
                            ...previous,
                            topic: event.target.value,
                          }))
                        }
                        required
                      />
                    </label>

                    <label>
                      Status
                      <select
                        value={researchEditForm.status}
                        onChange={(event) =>
                          setResearchEditForm((previous) => ({
                            ...previous,
                            status: event.target.value,
                          }))
                        }
                      >
                        <option>Planning</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                      </select>
                    </label>

                    <label>
                      Date
                      <input
                        type="date"
                        value={researchEditForm.date}
                        onChange={(event) =>
                          setResearchEditForm((previous) => ({
                            ...previous,
                            date: event.target.value,
                          }))
                        }
                      />
                    </label>

                    <div className="form-actions">
                      <button className="primary-button" type="submit">
                        Save Changes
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
                      <p>{item.topic} · {item.date}</p>
                    </div>

                    <div className="card-actions">
                      <span className={`status ${item.status === "Completed" ? "success" : "progress-status"}`}>
                        {item.status}
                      </span>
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
                        onClick={() => deleteResearch(item.id)}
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

  // ==============================
  // ACHIEVEMENTS
  // ==============================

  function AchievementsPage() {
    return (
      <>
        <PageHeader
          title="Achievements"
          description="Save your milestones and celebrate your progress."
        />

        <Panel title="Add Achievement">
          <form className="form-grid" onSubmit={addAchievement}>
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
              Category
              <select
                value={achievementCategory}
                onChange={(event) => setAchievementCategory(event.target.value)}
              >
                <option>Learning</option>
                <option>Project</option>
                <option>Academic</option>
                <option>Personal</option>
              </select>
            </label>

            <button className="primary-button" type="submit">
              + Save Achievement
            </button>
          </form>
        </Panel>

        <Panel title="My Achievements">
          {achievements.length === 0 ? (
            <EmptyState
              title="No achievements yet"
              message="Your achievements will appear here."
            />
          ) : (
            <div className="achievement-grid">
              {achievements.map((item) => (
                <article className="achievement-card" key={item.id}>
                  {editingAchievementId === item.id ? (
                    <form className="form-grid" onSubmit={saveAchievementEdit}>
                      <label>
                        Achievement title
                        <input
                          value={achievementEditForm.title}
                          onChange={(event) =>
                            setAchievementEditForm((previous) => ({
                              ...previous,
                              title: event.target.value,
                            }))
                          }
                          required
                        />
                      </label>

                      <label>
                        Category
                        <select
                          value={achievementEditForm.category}
                          onChange={(event) =>
                            setAchievementEditForm((previous) => ({
                              ...previous,
                              category: event.target.value,
                            }))
                          }
                        >
                          <option>Learning</option>
                          <option>Project</option>
                          <option>Academic</option>
                          <option>Personal</option>
                        </select>
                      </label>

                      <label>
                        Date
                        <input
                          type="date"
                          value={achievementEditForm.date}
                          onChange={(event) =>
                            setAchievementEditForm((previous) => ({
                              ...previous,
                              date: event.target.value,
                            }))
                          }
                        />
                      </label>

                      <div className="form-actions">
                        <button className="primary-button" type="submit">
                          Save Changes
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
                      <p>{item.category} · {item.date}</p>

                      <div className="card-actions">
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
                          onClick={() => deleteAchievement(item.id)}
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

  // ==============================
  // TIMELINE
  // ==============================

  function TimelinePage() {
    const events = [
      ["October 2026", "Started MyGrowthDiary project"],
      ["October 2026", "Created frontend using React and Vite"],
      ["November 2026", "Worked on dashboard and project modules"],
      ["November 2026", "Continuing research and progress tracking"],
    ];

    return (
      <>
        <PageHeader
          title="My Timeline"
          description="A chronological view of your learning journey."
        />

        <Panel title="Learning Journey">
          <div className="timeline">
            {events.map(([date, title], index) => (
              <div className="timeline-event" key={`${date}-${index}`}>
                <span className="timeline-dot" />
                <div>
                  <small>{date}</small>
                  <h4>{title}</h4>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </>
    );
  }

  // ==============================
  // REPORTS
  // ==============================

  function ReportsPage() {
    return (
      <>
        <PageHeader
          title="Reports & Analytics"
          description="Review a summary of your current development."
        />

        <div className="stats-grid">
          <StatCard label="CGPA" value="3.48" note="Sample academic record" />
          <StatCard label="Projects Completed" value={completedProjects} note={`Out of ${projects.length} projects`} />
          <StatCard label="Research Activities" value={research.length} note="Recorded activities" />
          <StatCard label="Goals Completed" value={`${completedGoals}/${goals.length}`} note="Current goal progress" />
        </div>

        <Panel title="Skills Report">
          {skills.map((skill) => (
            <div className="progress-item" key={skill.id}>
              <div className="progress-heading">
                <span>{skill.name}</span>
                <strong>{skill.progress}%</strong>
              </div>
              <ProgressBar value={skill.progress} />
            </div>
          ))}
        </Panel>

        <Panel title="Project Summary">
          <p className="report-text">
            {completedProjects} of {projects.length} projects are marked as completed.
          </p>
          <p className="report-text">
            {research.length} research activities are currently recorded.
          </p>
          <p className="report-text">
            {completedGoals} of {goals.length} learning goals are completed.
          </p>
        </Panel>
      </>
    );
  }

  // ==============================
  // HEALTH CHECK
  // ==============================

  function HealthCheckPage() {
    const checks = [
      "I followed my planned study routine.",
      "I practiced coding this week.",
      "I made progress on my project.",
      "I took enough breaks and rested.",
      "I reviewed my weekly goals.",
    ];

    const checkedCount = checks.filter((item) =>
      healthChecks.includes(item)
    ).length;

    return (
      <>
        <PageHeader
          title="Health Check & Alerts"
          description="Reflect on your study habits and weekly wellbeing."
        />

        <div className="stats-grid three-stats">
          <StatCard label="Completed Checks" value={`${checkedCount}/${checks.length}`} note="This week's self-check" />
          <StatCard label="Study Routine" value={checkedCount >= 3 ? "Good" : "Review"} note="Based on your checklist" />
          <StatCard label="Reminder" value="Weekly" note="Review your habits regularly" />
        </div>

        <Panel title="Weekly Self Assessment">
          {checks.map((item) => (
            <label className="check-item" key={item}>
              <input
                type="checkbox"
                checked={healthChecks.includes(item)}
                onChange={() => toggleHealth(item)}
              />
              <span>{item}</span>
            </label>
          ))}

          <div className="alert-note">
            <strong>Reminder:</strong> Balance study, project work, breaks and rest.
            This checklist is a personal reflection tool, not a medical assessment.
          </div>
        </Panel>
      </>
    );
  }

  // ==============================
  // NEXT STEPS
  // ==============================

  function NextStepsPage() {
    return (
      <>
        <PageHeader
          title="Next Steps"
          description="Set priorities and track your upcoming goals."
        />

        <Panel title="Add a New Goal">
          <form className="form-grid" onSubmit={addGoal}>
            <label>
              Goal description
              <input
                value={goalTitle}
                onChange={(event) => setGoalTitle(event.target.value)}
                placeholder="Enter your next goal"
                required
              />
            </label>
            <button className="primary-button" type="submit">
              + Add Goal
            </button>
          </form>
        </Panel>

        <Panel title="My Goals">
          {goals.length === 0 ? (
            <EmptyState
              title="No goals yet"
              message="Add your first learning goal."
            />
          ) : (
            goals.map((goal) => (
              <label
                className={`check-item ${goal.done ? "checked-goal" : ""}`}
                key={goal.id}
              >
                <input
                  type="checkbox"
                  checked={goal.done}
                  onChange={() => toggleGoal(goal.id)}
                />
                <span>{goal.title}</span>
                <small>{goal.done ? "Completed" : "Pending"}</small>
              </label>
            ))
          )}

          <div className="goal-summary">
            {completedGoals} of {goals.length} goals completed
          </div>
        </Panel>
      </>
    );
  }

  // ==============================
  // AI ASSISTANT
  // ==============================

  function AIAssistantPage() {
    return (
      <>
        <PageHeader
          title="AI Assistant"
          description="A preview of your personal learning assistant."
        />

        <Panel title="Ask Your Learning Assistant">
          <div className="assistant-intro">
            <span className="assistant-icon">✦</span>
            <div>
              <h4>Hello! How can I help?</h4>
              <p>Ask about study planning, skills or project organization.</p>
            </div>
          </div>

          <form className="assistant-form" onSubmit={sendAssistantQuestion}>
            <input
              value={assistantQuestion}
              onChange={(event) => setAssistantQuestion(event.target.value)}
              placeholder="Ask a question..."
            />
            <button className="primary-button" type="submit">Send</button>
          </form>

          {assistantMessage && (
            <div className="assistant-response">{assistantMessage}</div>
          )}

          <p className="muted small-note">
            AI responses are not connected yet. This is the frontend UI preview only.
          </p>
        </Panel>

        <Panel title="Suggested Questions">
          {[
            "How can I improve my React skills?",
            "Help me plan my weekly study routine.",
            "How should I organize my DBMS project?",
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
  // SETTINGS
  // ==============================

  function SettingsPage() {
    return (
      <>
        <PageHeader
          title="Settings"
          description="Manage your profile and preferences."
        />

        <Panel title="Profile Information">
          <div className="simple-row">
            <strong>Name</strong>
            <span>Sneha</span>
          </div>
          <div className="simple-row">
            <strong>Project</strong>
            <span>MyGrowthDiary</span>
          </div>
          <div className="simple-row">
            <strong>Role</strong>
            <span>Frontend & UI/UX</span>
          </div>
          <div className="simple-row">
            <strong>Account settings</strong>
            <span>Demo preview</span>
          </div>
        </Panel>
      </>
    );
  }

  // ==============================
  // PAGE NAVIGATION
  // Keep direct function calls
  // to preserve edit input focus.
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
      case "Settings":
        return SettingsPage();
      default:
        return DashboardPage();
    }
  }

  // ==============================
  // MAIN LAYOUT
  // ==============================

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h2>📗 MyGrowthDiary</h2>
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

        <div className="sidebar-footer">
          <button
            type="button"
            className={`nav-item ${activePage === "Settings" ? "active" : ""}`}
            onClick={() => setActivePage("Settings")}
          >
            ⚙️ Settings
          </button>

          <button
            type="button"
            className="nav-item"
            onClick={() => setActivePage("Dashboard")}
          >
            ↪ Back to Dashboard
          </button>
        </div>
      </aside>

      <main className="main-content">
        {renderPage()}
      </main>
    </div>
  );
}

export default App;
