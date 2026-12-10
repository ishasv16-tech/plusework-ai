// Change VITE_API_URL in frontend/.env to match your backend port.
const API = (import.meta.env.VITE_API_URL || "/api").replace(/\/$/, "");

async function request(path, options = {}) {
  const isFormData = options.body instanceof FormData;
  const res = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: {
      ...(!isFormData ? { "Content-Type": "application/json" } : {}),
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data;
}

export const api = {
  login: (email, password) =>
    request("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  register: (name, email, password) =>
    request("/auth/register", { method: "POST", body: JSON.stringify({ name, email, password }) }),
  logout: () => request("/auth/logout", { method: "POST" }),
  getWorkspaces: () => request("/workspace"),
  createWorkspace: (name) =>
    request("/workspace", { method: "POST", body: JSON.stringify({ name }) }),
  getTasks: () => request("/tasks"),
  getTask: (id) => request(`/tasks/${id}`),
  createTask: (task) => {
    const body = new FormData();

    for (const [key, value] of Object.entries(task)) {
      if (key === "attachments") {
        for (const file of value) {
          body.append("attachments", file);
        }
      } else if (value !== undefined && value !== null) {
        body.append(key, value);
      }
    }

    return request("/tasks", { method: "POST", body });
  },
  addTaskAttachments: (id, files) => {
    const body = new FormData();
    for (const file of files) {
      body.append("attachments", file);
    }

    return request(`/tasks/${id}`, { method: "PUT", body });
  },
  deleteTask: (id) => request(`/tasks/${id}`, { method: "DELETE" }),
  analyseTask: (taskId) => request("/ai/analyse", { method: "POST", body: JSON.stringify({ taskId }) }),
  summariseTask: (taskId) => request("/ai/summary", { method: "POST", body: JSON.stringify({ taskId }) }),
  askDocuments: (taskId, question) =>
    request("/ai/ask", { method: "POST", body: JSON.stringify({ taskId, question }) }),
};