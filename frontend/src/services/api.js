import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("tactix_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  register: (payload) => apiClient.post("/api/auth/register", payload).then((r) => r.data),
  login: (payload) => apiClient.post("/api/auth/login", payload).then((r) => r.data),
  me: () => apiClient.get("/api/users/me").then((r) => r.data),
};

export const footballApi = {
  getFormations: () => apiClient.get("/api/football/formations").then((r) => r.data),
  saveFormation: (payload) => apiClient.post("/api/football/formations", payload).then((r) => r.data),
  getScenarios: () => apiClient.get("/api/football/scenarios").then((r) => r.data),
  getScenarioById: (id) => apiClient.get(`/api/football/scenarios/${id}`).then((r) => r.data),
  getTechniques: () => apiClient.get("/api/football/techniques").then((r) => r.data),
};

export const simulationApi = {
  run: (payload) => apiClient.post("/api/simulations/run", payload).then((r) => r.data),
  compare: (payload) => apiClient.post("/api/simulations/compare", payload).then((r) => r.data),
  history: () => apiClient.get("/api/simulations/history").then((r) => r.data),
};

export const coachApi = {
  chat: (payload) => apiClient.post("/api/coach/chat", payload).then((r) => r.data),
};

export const analyticsApi = {
  dashboard: () => apiClient.get("/api/analytics/dashboard").then((r) => r.data),
  saveAttempt: (payload) => apiClient.post("/api/analytics/attempt", payload).then((r) => r.data),
};
