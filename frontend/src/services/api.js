
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api";

async function request(endpoint, options = {}) {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      data?.error?.message ||
      data?.message ||
      `Request failed: ${response.status}`
    );
  }

  return data;
}

export const api = {
  health: () => request("/health"),

  register: (userData) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  login: (credentials) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),

  getDashboard: () => request("/dashboard"),

  getAcademicRecords: () => request("/academic-records"),

  createAcademicRecord: (record) =>
    request("/academic-records", {
      method: "POST",
      body: JSON.stringify(record),
    }),

  getSkills: () => request("/skills"),

  createSkill: (skill) =>
    request("/skills", {
      method: "POST",
      body: JSON.stringify(skill),
    }),

  getProjects: () => request("/projects"),

  createProject: (project) =>
    request("/projects", {
      method: "POST",
      body: JSON.stringify(project),
    }),

  getResearch: () => request("/research"),

  createResearch: (research) =>
    request("/research", {
      method: "POST",
      body: JSON.stringify(research),
    }),

  getAchievements: () => request("/achievements"),

  createAchievement: (achievement) =>
    request("/achievements", {
      method: "POST",
      body: JSON.stringify(achievement),
    }),

  getHealthCheck: () => request("/health-check"),

  getReports: () => request("/reports/summary"),

  getNextSteps: () => request("/next-steps"),

  sendAssistantMessage: (message) =>
    request("/assistant/message", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};
