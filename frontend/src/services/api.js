const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

function getAuthHeaders() {
  try {
    const raw = localStorage.getItem("mgd_auth") || sessionStorage.getItem("mgd_auth");
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    const headers = {};
    if (parsed?.token) {
      headers.Authorization = `Bearer ${parsed.token}`;
    }
    if (parsed?.user?.id) {
      headers["X-User-Id"] = String(parsed.user.id);
    }
    return headers;
  } catch {
    return {};
  }
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...getAuthHeaders(),
      ...(options.headers || {}),
    },
    ...options,
  });

  const text = await response.text();
  let data = null;

  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const message =
      data?.error?.message ||
      data?.message ||
      `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data;
}

export const api = {
  health: () => request("/health"),

  // Auth
  login: (credentials) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify(credentials),
    }),
  register: (userData) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  // Dashboard & Analytics
  getDashboard: () => request("/dashboard"),
  getReports: () => request("/reports/summary"),
  getHealthCheck: () => request("/health-check"),
  getNextSteps: () => request("/next-steps"),

  // Academic Records
  getAcademicRecords: () => request("/academic-records"),
  createAcademicRecord: (payload) =>
    request("/academic-records", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAcademicRecord: (id, payload) =>
    request(`/academic-records/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAcademicRecord: (id) =>
    request(`/academic-records/${id}`, {
      method: "DELETE",
    }),

  // Skills
  getSkills: () => request("/skills"),
  createSkill: (payload) =>
    request("/skills", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateSkill: (id, payload) =>
    request(`/skills/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteSkill: (id) =>
    request(`/skills/${id}`, {
      method: "DELETE",
    }),

  // Projects
  getProjects: () => request("/projects"),
  createProject: (payload) =>
    request("/projects", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateProject: (id, payload) =>
    request(`/projects/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteProject: (id) =>
    request(`/projects/${id}`, {
      method: "DELETE",
    }),

  // Research
  getResearch: () => request("/research"),
  createResearch: (payload) =>
    request("/research", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateResearch: (id, payload) =>
    request(`/research/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteResearch: (id) =>
    request(`/research/${id}`, {
      method: "DELETE",
    }),

  // Achievements
  getAchievements: () => request("/achievements"),
  createAchievement: (payload) =>
    request("/achievements", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  updateAchievement: (id, payload) =>
    request(`/achievements/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),
  deleteAchievement: (id) =>
    request(`/achievements/${id}`, {
      method: "DELETE",
    }),

  // Assistant
  sendAssistantMessage: (message) =>
    request("/assistant/message", {
      method: "POST",
      body: JSON.stringify({ message }),
    }),
};