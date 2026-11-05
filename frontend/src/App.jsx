
import { useMemo, useState } from "react";
import "./App.css";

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

function App() {
  const [activePage, setActivePage] = useState("Dashboard");
  const [skills] = useState(initialSkills);
  const [projects, setProjects] = useState(initialProjects);
  const [research, setResearch] = useState(initialResearch);
  const [achievements, setAchievements] = useState(initialAchievements);
  const [goals, setGoals] = useState(initialGoals);
  const [healthChecks, setHealthChecks] = useState([]);
  const [researchTitle, setResearchTitle] = useState("");
  const [researchTopic, setResearchTopic] = useState("");
  const [achievementTitle, setAchievementTitle] = useState("");
  const [achievementCategory, setAchievementCategory] = useState("Learning");
  const [goalTitle, setGoalTitle] = useState("");
  const [projectSearch, setProjectSearch] = useState("");
  const [assistantQuestion, setAssistantQuestion] = useState("");
  const [assistantMessage, setAssistantMessage] = useState("");

  const completedGoals = goals.filter((goal) => goal.done).length;
  const completedProjects = projects.filter((project) => project.status === "Completed").length;

  const filteredProjects = useMemo(
    () =>
      projects.filter((project) =>
        project.name.toLowerCase().includes(projectSearch.toLowerCase())
      ),
    [projects, projectSearch]
  );

  function addResearch(event) {
    event.preventDefault();
    if (!researchTitle.trim() || !researchTopic.trim()) return;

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
    if (!achievementTitle.trim()) return;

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
    if (!goalTitle.trim()) return;

    setGoals((previous) => [
      ...previous,
      { id: Date.now(), title: goalTitle.trim(), done: false },
    ]);
    setGoalTitle("");
  }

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

  function updateProjectStatus(id, status) {
    setProjects((previous) =>
      previous.map((project) =>
        project.id === id
          ? { ...project, status, progress: status === "Completed" ? 100 : project.progress }
          : project
      )
    );
  }

  function sendAssistantQuestion(event) {
    event.preventDefault();
    if (!assistantQuestion.trim()) return;
    setAssistantMessage(
      "This is a UI preview. Connect an AI API in a future integration step to receive real AI-generated answers."
    );
    setAssistantQuestion("");
  }

  function ProgressBar({ value }) {
    return (
      <div className="progress-track">
        <div className="progress-fill" style={{ width: `${value}%` }} />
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

  function DashboardPage() {
    return (
      <>
        <PageHeader
          title="Welcome Back! 👋"
          description="Track your progress and keep growing every day."
        />

        <div className="stats-grid">
          <StatCard label="Academic CGPA" value="3.48" note="Current CGPA" />
          <StatCard label="Skills" value={skills.length} note="Skills being tracked" />
          <StatCard label="Projects" value={projects.length} note="Total projects" />
          <StatCard label="Achievements" value={achievements.length} note="Milestones earned" />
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
            <div className="activity-item">
              <span className="activity-dot" />
              <div><strong>MyGrowthDiary project</strong><p>Frontend development in progress</p></div>
            </div>
            <div className="activity-item">
              <span className="activity-dot" />
              <div><strong>React learning</strong><p>Improving frontend skills</p></div>
            </div>
            <div className="activity-item">
              <span className="activity-dot" />
              <div><strong>Academic tracking</strong><p>Monitoring semester progress</p></div>
            </div>
          </Panel>
        </div>

        <Panel title="Project Overview">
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
        </Panel>
      </>
    );
  }

  function AcademicPage() {
    return (
      <>
        <PageHeader title="Academic Progress" description="Monitor your academic performance and semester goals." />
        <div className="stats-grid three-stats">
          <StatCard label="Current CGPA" value="3.48" note="Sample academic data" />
          <StatCard label="Semester" value="04" note="Current semester" />
          <StatCard label="Completed Courses" value="18" note="Sample course count" />
        </div>
        <Panel title="Semester Overview">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Semester</th><th>Courses</th><th>CGPA</th><th>Status</th></tr></thead>
              <tbody>
                <tr><td>Semester 1</td><td>5</td><td>3.50</td><td><span className="status success">Completed</span></td></tr>
                <tr><td>Semester 2</td><td>5</td><td>3.45</td><td><span className="status success">Completed</span></td></tr>
                <tr><td>Semester 3</td><td>5</td><td>3.48</td><td><span className="status success">Completed</span></td></tr>
                <tr><td>Semester 4</td><td>5</td><td>--</td><td><span className="status progress-status">Ongoing</span></td></tr>
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Academic Goals">
          <ul className="clean-list">
            <li>Maintain a consistent study routine.</li>
            <li>Review course materials every week.</li>
            <li>Track grades and semester performance.</li>
          </ul>
        </Panel>
      </>
    );
  }

  function SkillsPage() {
    return (
      <>
        <PageHeader title="Skills & Learning" description="Track skills, learning topics and your progress." />
        <Panel title="My Skills">
          {skills.map((skill) => (
            <div className="skill-row" key={skill.id}>
              <div className="progress-heading">
                <div><strong>{skill.name}</strong><p className="muted">{skill.category}</p></div>
                <strong>{skill.progress}%</strong>
              </div>
              <ProgressBar value={skill.progress} />
            </div>
          ))}
        </Panel>
        <Panel title="Learning Plan">
          <div className="simple-row"><strong>Current focus</strong><span>React fundamentals</span></div>
          <div className="simple-row"><strong>Next topic</strong><span>React components and props</span></div>
          <div className="simple-row"><strong>Practice</strong><span>Build small projects regularly</span></div>
        </Panel>
      </>
    );
  }

  function ProjectsPage() {
    return (
      <>
        <PageHeader title="My Projects" description="Organize and monitor your project development." />
        <Panel title="Project List">
          <input
            className="search-input"
            type="search"
            placeholder="Search projects..."
            value={projectSearch}
            onChange={(event) => setProjectSearch(event.target.value)}
          />
          <div className="project-grid">
            {filteredProjects.map((project) => (
              <div className="project-card" key={project.id}>
                <div className="card-topline">
                  <h4>{project.name}</h4>
                  <span className={`status ${project.status === "Completed" ? "success" : "progress-status"}`}>{project.status}</span>
                </div>
                <p>{project.category}</p>
                <ProgressBar value={project.progress} />
                <small>{project.progress}% completed</small>
                <label className="field-label" htmlFor={`project-${project.id}`}>Update status</label>
                <select
                  id={`project-${project.id}`}
                  value={project.status}
                  onChange={(event) => updateProjectStatus(project.id, event.target.value)}
                >
                  <option>Planning</option>
                  <option>In Progress</option>
                  <option>Completed</option>
                </select>
              </div>
            ))}
            {filteredProjects.length === 0 && <p className="muted">No matching projects found.</p>}
          </div>
        </Panel>
      </>
    );
  }

  function ResearchPage() {
    return (
      <>
        <PageHeader title="Research Activities" description="Record research topics and monitor research progress." />
        <Panel title="Add Research Activity">
          <form className="form-grid" onSubmit={addResearch}>
            <label>Research title
              <input value={researchTitle} onChange={(event) => setResearchTitle(event.target.value)} placeholder="Enter research title" required />
            </label>
            <label>Research topic
              <input value={researchTopic} onChange={(event) => setResearchTopic(event.target.value)} placeholder="Enter topic or field" required />
            </label>
            <button className="primary-button" type="submit">+ Add Research</button>
          </form>
        </Panel>
        <Panel title="Research List">
          {research.map((item) => (
            <div className="list-card" key={item.id}>
              <div><h4>{item.title}</h4><p>{item.topic} · {item.date}</p></div>
              <span className="status progress-status">{item.status}</span>
            </div>
          ))}
          {research.length === 0 && <p className="muted">No research activities added yet.</p>}
        </Panel>
      </>
    );
  }

  function AchievementsPage() {
    return (
      <>
        <PageHeader title="Achievements" description="Save your milestones and celebrate your progress." />
        <Panel title="Add Achievement">
          <form className="form-grid" onSubmit={addAchievement}>
            <label>Achievement title
              <input value={achievementTitle} onChange={(event) => setAchievementTitle(event.target.value)} placeholder="What did you achieve?" required />
            </label>
            <label>Category
              <select value={achievementCategory} onChange={(event) => setAchievementCategory(event.target.value)}>
                <option>Learning</option><option>Project</option><option>Academic</option><option>Personal</option>
              </select>
            </label>
            <button className="primary-button" type="submit">+ Save Achievement</button>
          </form>
        </Panel>
        <Panel title="My Achievements">
          <div className="achievement-grid">
            {achievements.map((item) => (
              <article className="achievement-card" key={item.id}>
                <span className="achievement-icon">🏆</span>
                <h4>{item.title}</h4>
                <p>{item.category} · {item.date}</p>
              </article>
            ))}
          </div>
        </Panel>
      </>
    );
  }

  function TimelinePage() {
    const events = [
      ["October 2026", "Started MyGrowthDiary project"],
      ["October 2026", "Created frontend using React and Vite"],
      ["November 2026", "Worked on dashboard and project modules"],
      ["November 2026", "Continuing research and progress tracking"],
    ];
    return (
      <>
        <PageHeader title="My Timeline" description="A chronological view of your learning journey." />
        <Panel title="Learning Journey">
          <div className="timeline">
            {events.map(([date, title], index) => (
              <div className="timeline-event" key={`${date}-${index}`}>
                <span className="timeline-dot" />
                <div><small>{date}</small><h4>{title}</h4></div>
              </div>
            ))}
          </div>
        </Panel>
      </>
    );
  }

  function ReportsPage() {
    const researchCount = research.length;
    return (
      <>
        <PageHeader title="Reports & Analytics" description="Review a summary of your current development." />
        <div className="stats-grid">
          <StatCard label="CGPA" value="3.48" note="Sample academic record" />
          <StatCard label="Projects Completed" value={completedProjects} note={`Out of ${projects.length} projects`} />
          <StatCard label="Research Activities" value={researchCount} note="Recorded activities" />
          <StatCard label="Goals Completed" value={`${completedGoals}/${goals.length}`} note="Current goal progress" />
        </div>
        <Panel title="Skills Report">
          {skills.map((skill) => (
            <div className="progress-item" key={skill.id}>
              <div className="progress-heading"><span>{skill.name}</span><strong>{skill.progress}%</strong></div>
              <ProgressBar value={skill.progress} />
            </div>
          ))}
        </Panel>
        <Panel title="Project Summary">
          <p className="report-text">{completedProjects} of {projects.length} projects are marked as completed.</p>
          <p className="report-text">{researchCount} research activities are currently recorded.</p>
          <p className="report-text">{completedGoals} of {goals.length} learning goals are completed.</p>
        </Panel>
      </>
    );
  }

  function HealthCheckPage() {
    const checks = [
      "I followed my planned study routine.",
      "I practiced coding this week.",
      "I made progress on my project.",
      "I took enough breaks and rested.",
      "I reviewed my weekly goals.",
    ];
    const checkedCount = checks.filter((item) => healthChecks.includes(item)).length;
    return (
      <>
        <PageHeader title="Health Check & Alerts" description="Reflect on your study habits and weekly wellbeing." />
        <div className="stats-grid three-stats">
          <StatCard label="Completed Checks" value={`${checkedCount}/${checks.length}`} note="This week's self-check" />
          <StatCard label="Study Routine" value={checkedCount >= 3 ? "Good" : "Review"} note="Based on your checklist" />
          <StatCard label="Reminder" value="Weekly" note="Review your habits regularly" />
        </div>
        <Panel title="Weekly Self Assessment">
          {checks.map((item) => (
            <label className="check-item" key={item}>
              <input type="checkbox" checked={healthChecks.includes(item)} onChange={() => toggleHealth(item)} />
              <span>{item}</span>
            </label>
          ))}
          <div className="alert-note">
            <strong>Reminder:</strong> Balance study, project work, breaks and rest. This checklist is a personal reflection tool, not a medical assessment.
          </div>
        </Panel>
      </>
    );
  }

  function NextStepsPage() {
    return (
      <>
        <PageHeader title="Next Steps" description="Set priorities and track your upcoming goals." />
        <Panel title="Add a New Goal">
          <form className="form-grid" onSubmit={addGoal}>
            <label>Goal description
              <input value={goalTitle} onChange={(event) => setGoalTitle(event.target.value)} placeholder="Enter your next goal" required />
            </label>
            <button className="primary-button" type="submit">+ Add Goal</button>
          </form>
        </Panel>
        <Panel title="My Goals">
          {goals.map((goal) => (
            <label className={`check-item ${goal.done ? "checked-goal" : ""}`} key={goal.id}>
              <input type="checkbox" checked={goal.done} onChange={() => toggleGoal(goal.id)} />
              <span>{goal.title}</span>
              <small>{goal.done ? "Completed" : "Pending"}</small>
            </label>
          ))}
          <div className="goal-summary">{completedGoals} of {goals.length} goals completed</div>
        </Panel>
      </>
    );
  }

  function AIAssistantPage() {
    return (
      <>
        <PageHeader title="AI Assistant" description="A preview of your personal learning assistant." />
        <Panel title="Ask Your Learning Assistant">
          <div className="assistant-intro">
            <span className="assistant-icon">✦</span>
            <div><h4>Hello! How can I help?</h4><p>Ask about study planning, skills or project organization.</p></div>
          </div>
          <form className="assistant-form" onSubmit={sendAssistantQuestion}>
            <input value={assistantQuestion} onChange={(event) => setAssistantQuestion(event.target.value)} placeholder="Ask a question..." />
            <button className="primary-button" type="submit">Send</button>
          </form>
          {assistantMessage && <div className="assistant-response">{assistantMessage}</div>}
          <p className="muted small-note">AI responses are not connected yet. This is the frontend UI preview only.</p>
        </Panel>
        <Panel title="Suggested Questions">
          {["How can I improve my React skills?", "Help me plan my weekly study routine.", "How should I organize my DBMS project?"].map((question) => (
            <button className="suggestion-button" key={question} onClick={() => setAssistantQuestion(question)}>{question}</button>
          ))}
        </Panel>
      </>
    );
  }

  function SettingsPage() {
    return (
      <>
        <PageHeader title="Settings" description="Manage your profile and preferences." />
        <Panel title="Profile Information">
          <div className="simple-row"><strong>Name</strong><span>Sneha</span></div>
          <div className="simple-row"><strong>Project</strong><span>MyGrowthDiary</span></div>
          <div className="simple-row"><strong>Role</strong><span>Frontend & UI/UX</span></div>
          <div className="simple-row"><strong>Account settings</strong><span>Demo preview</span></div>
        </Panel>
      </>
    );
  }

  function renderPage() {
    switch (activePage) {
      case "Dashboard": return <DashboardPage />;
      case "Academic": return <AcademicPage />;
      case "Skills & Learning": return <SkillsPage />;
      case "Projects": return <ProjectsPage />;
      case "Research": return <ResearchPage />;
      case "Achievements": return <AchievementsPage />;
      case "Timeline": return <TimelinePage />;
      case "Reports": return <ReportsPage />;
      case "Health Check": return <HealthCheckPage />;
      case "Next Steps": return <NextStepsPage />;
      case "AI Assistant": return <AIAssistantPage />;
      case "Settings": return <SettingsPage />;
      default: return <DashboardPage />;
    }
  }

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
          <button type="button" className="nav-item" onClick={() => setActivePage("Dashboard")}>
            ↪ Back to Dashboard
          </button>
        </div>
      </aside>

      <main className="main-content">{renderPage()}</main>
    </div>
  );
}

export default App;
