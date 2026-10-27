
import './App.css'
import { useState } from 'react'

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

const projects = [
  {
    id: 1,
    name: 'MyGrowthDiary',
    description: 'Personal academic and skill development management system.',
    category: 'DBMS Project',
    progress: 65,
    status: 'In Progress',
    updated: 'Recently',
  },
  {
    id: 2,
    name: 'Portfolio Website',
    description: 'A personal portfolio to showcase skills and projects.',
    category: 'Web Development',
    progress: 40,
    status: 'In Progress',
    updated: 'Recently',
  },
  {
    id: 3,
    name: 'Landing Page Design',
    description: 'A responsive landing page built with HTML and CSS.',
    category: 'Frontend',
    progress: 100,
    status: 'Completed',
    updated: 'Previously',
  },
  {
    id: 4,
    name: 'Task Manager',
    description: 'A planned application to organize daily tasks.',
    category: 'Practice Project',
    progress: 0,
    status: 'Planned',
    updated: 'Not started',
  },
]

function App() {
  const [activePage, setActivePage] = useState('Dashboard')

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <h2>📗 MyGrowthDiary</h2>
        <p className="tagline">Learn · Build · Grow</p>

        <nav>
          {navigation.map((item) => (
            <button
              key={item}
              className={`nav-item ${activePage === item ? 'active' : ''}`}
              onClick={() => setActivePage(item)}
            >
              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button
            className={`nav-item ${activePage === 'Settings' ? 'active' : ''}`}
            onClick={() => setActivePage('Settings')}
          >
            ⚙️ Settings
          </button>
          <button className="nav-item">↪️ Logout</button>
        </div>
      </aside>

      <main className="main-content">
        {activePage === 'Dashboard' ? (
          <>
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
              <p>• C++ has been inactive for 7 days.</p>
              <p>• Project 1 needs a progress update.</p>
              <p>• Python learning path is incomplete.</p>
            </section>
          </>
        ) : activePage === 'Academic' ? (
          <>
            <section className="welcome-banner">
              <h1>Academic Progress 🎓</h1>
              <p>Track your semester results and CGPA.</p>
            </section>

            <section className="summary-grid academic-summary">
              <article className="summary-card">
                <span>📊 Current CGPA</span>
                <h2>3.48 <small>/ 4.00</small></h2>
              </article>
              <article className="summary-card">
                <span>📚 Current Semester</span>
                <h2>6th</h2>
              </article>
              <article className="summary-card">
                <span>📈 Degree Progress</span>
                <h2>50%</h2>
                <p>6 of 12 semesters</p>
              </article>
            </section>

            <section className="dashboard-panel">
              <h2>Semester Records</h2>
              <div className="table-wrapper">
                <table className="academic-table">
                  <thead>
                    <tr>
                      <th>Semester</th>
                      <th>CGPA</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td>Semester 1</td>
                      <td>3.40</td>
                      <td><span className="status-completed">Completed</span></td>
                    </tr>
                    <tr>
                      <td>Semester 2</td>
                      <td>3.55</td>
                      <td><span className="status-completed">Completed</span></td>
                    </tr>
                    <tr>
                      <td>Semester 3</td>
                      <td>3.48</td>
                      <td><span className="status-completed">Completed</span></td>
                    </tr>
                    <tr>
                      <td>Semester 6</td>
                      <td>Pending</td>
                      <td><span className="status-progress">In Progress</span></td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section className="dashboard-panel">
              <h2>Academic Goals</h2>
              <p>🎯 Maintain a good CGPA.</p>
              <p>📚 Review semester results regularly.</p>
              <p>🌱 Track academic progress consistently.</p>
            </section>
          </>
        ) : activePage === 'Projects' ? (
          <>
            <section className="welcome-banner">
              <h1>My Projects 📁</h1>
              <p>Organize your work, track progress, and celebrate every milestone.</p>
            </section>

            <section className="summary-grid project-summary">
              <article className="summary-card">
                <span>Total Projects</span>
                <h2>{projects.length}</h2>
              </article>
              <article className="summary-card">
                <span>In Progress</span>
                <h2>{projects.filter((p) => p.status === 'In Progress').length}</h2>
              </article>
              <article className="summary-card">
                <span>Completed</span>
                <h2>{projects.filter((p) => p.status === 'Completed').length}</h2>
              </article>
            </section>

            <section className="projects-heading">
              <div>
                <h2>All Projects</h2>
                <p>Keep moving forward, one project at a time.</p>
              </div>
              <span className="project-count">{projects.length} projects</span>
            </section>

            <section className="project-grid">
              {projects.map((project) => (
                <article className="project-card" key={project.id}>
                  <div className="project-card-top">
                    <span className="project-icon">📁</span>
                    <span
                      className={`project-status ${
                        project.status === 'Completed'
                          ? 'status-done'
                          : project.status === 'Planned'
                            ? 'status-planned'
                            : 'status-active'
                      }`}
                    >
                      {project.status}
                    </span>
                  </div>

                  <p className="project-category">{project.category}</p>
                  <h3>{project.name}</h3>
                  <p className="project-description">{project.description}</p>

                  <div className="progress-label">
                    <span>Progress</span>
                    <strong>{project.progress}%</strong>
                  </div>

                  <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`${project.name} progress`}
                    aria-valuenow={project.progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="progress-fill"
                      style={{ width: `${project.progress}%` }}
                    />
                  </div>

                  <div className="project-card-footer">
                    <span>🕒 {project.updated}</span>
                    <span>
                      {project.status === 'Completed'
                        ? '✓ Finished'
                        : project.status === 'Planned'
                          ? '○ Upcoming'
                          : '↗ Active'}
                    </span>
                  </div>
                </article>
              ))}
            </section>
          </>
        ) : (
          <section className="dashboard-panel">
            <h1>{activePage}</h1>
            <p>Welcome to your {activePage} page.</p>
            <p>More features will be added here.</p>
            <button
              className="back-button"
              onClick={() => setActivePage('Dashboard')}
            >
              ← Back to Dashboard
            </button>
          </section>
        )}
      </main>
    </div>
  )
}

export default App
