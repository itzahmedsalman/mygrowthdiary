
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api";

// Common API request handler
async function request(endpoint, options = {}) {
  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    });

    const data = await response.json().catch(() => null);

    if (!response.ok) {
      throw new Error(
        data?.error?.message || "Something went wrong"
      );
    }

    return data;
  } catch (error) {
    console.error("API Error:", error.message);
    throw error;
  }
}

// GET request
export function apiGet(endpoint) {
  return request(endpoint);
}

// POST request
export function apiPost(endpoint, body) {
  return request(endpoint, {
    method: "POST",
    body: JSON.stringify(body),
  });
}

// API services based on API_CONTRACT.md
export const api = {
  health: () => apiGet("/health"),

  dashboard: () => apiGet("/dashboard"),

  register: (data) => apiPost("/auth/register", data),

  login: (data) => apiPost("/auth/login", data),

  academicRecords: () => apiGet("/academic-records"),
  addAcademicRecord: (data) =>
    apiPost("/academic-records", data),

  skills: () => apiGet("/skills"),
  addSkill: (data) => apiPost("/skills", data),

  projects: () => apiGet("/projects"),
  addProject: (data) => apiPost("/projects", data),

  research: () => apiGet("/research"),
  addResearch: (data) => apiPost("/research", data),

  achievements: () => apiGet("/achievements"),
  addAchievement: (data) =>
    apiPost("/achievements", data),

  healthCheck: () => apiGet("/health-check"),

  reports: () => apiGet("/reports/summary"),

  nextSteps: () => apiGet("/next-steps"),

  assistantMessage: (data) =>
    apiPost("/assistant/message", data),
};
