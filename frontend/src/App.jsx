
import './App.css'

const navigation = [
  'Dashboard',
  'Academic',
  'Skills & Learning',
  'Projects',
  'Research',
  'Achievements',
  'Timeline',
  'Reports',
  'Health Check',
  'Next Steps',
  'AI Assistant',
]

function App() {
  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h2>📗 MyGrowthDiary</h2>
        <p className="tagline">Learn · Build · Grow</p>

        <nav>
          {navigation.map((item) => (
            <button className="nav-item" key={item}>
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="nav-item">⚙️ Settings</button>
          <button className="nav-item">↪️ Logout</button>
        </div>
      </aside>

      
<main className="main-content">
  <header className="topbar">
    <input
      className="search-input"
      type="search"
      placeholder="Search anything..."
      aria-label="Search"
    />

    <div className="profile">
      <span>🔔</span>
      <div>
        <strong>Student Name</strong>
        <small>CSE Student · Semester 6</small>
      </div>
    </div>
  </header>

  <section className="welcome-banner">
    <h1>Good morning!</h1>
    <p>Your growth journey continues. Keep going! 🚀</p>
  </section>

  <section className="summary-grid">
    <article className="summary-card">
      <span>🎓 CGPA</span>
      <h2>3.48 <small>/ 4.00</small></h2>
    </article>

    <article className="summary-card">
      <span>💻 Skills</span>
      <h2>6 / 10</h2>
      <p>60% complete</p>
    </article>

    <article className="summary-card">
      <span>📁 Projects</span>
      <h2>2 / 5</h2>
      <p>40% complete</p>
    </article>

    <article className="summary-card">
      <span>🔬 Research</span>
      <h2>1 / 3</h2>
      <p>33% complete</p>
    </article>

    <article className="summary-card">
      <span>🏆 Achievements</span>
      <h2>3</h2>
      <p>This semester</p>
    </article>
  </section>

  <section className="dashboard-panel">
    <h2>Academic Progress</h2>
    <p>Current CGPA: 3.48 / 4.00</p>
    <p>Current Semester: 6th Semester</p>
    <p>Overall Progress: 6 / 12 Semesters</p>
  </section>

  <section className="dashboard-panel">
    <h2>Attention Needed</h2>
    <p>C++ has been inactive for 7 days.</p>
    <p>Project 1 needs a progress update.</p>
    <p>Python learning path is incomplete.</p>
  </section>
</main>

    </div>
  )
}

export default App
