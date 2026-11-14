
const API_BASE_URL = "http://localhost:5000/api";

// Common function for all API requests
async function request(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data?.error?.message || `Request failed: ${response.status}`
      );
    }

    return data;
  } catch (error) {
    console.error("API Error:", error.message);
    throw error;
  }
}

// Health
export const getHealth = () => request("/health");

// Dashboard
export const getDashboard = () => request("/dashboard");

// Academic records
export const getAcademicRecords = () => request("/academic-records");

export const createAcademicRecord = (record) =>
  request("/academic-records", {
    method: "POST",
    body: JSON.stringify(record),
  });

// Skills
export const getSkills = () => request("/skills");

export const createSkill = (skill) =>
  request("/skills", {
    method: "POST",
    body: JSON.stringify(skill),
  });

// Projects
export const getProjects = () => request("/projects");

export const createProject = (project) =>
  request("/projects", {
    method: "POST",
    body: JSON.stringify(project),
  });

// Research
export const getResearch = () => request("/research");

export const createResearch = (research) =>
  request("/research", {
    method: "POST",
    body: JSON.stringify(research),
  });

// Achievements
export const getAchievements = () => request("/achievements");

export const createAchievement = (achievement) =>
  request("/achievements", {
    method: "POST",
    body: JSON.stringify(achievement),
  });

// Development health check
export const getHealthCheck = () => request("/health-check");

// Reports
export const getReportsSummary = () => request("/reports/summary");

// Next steps
export const getNextSteps = () => request("/next-steps");

// AI Assistant
export const sendAssistantMessage = (message) =>
  request("/assistant/message", {
    method: "POST",
    body: JSON.stringify({ message }),
  });

  