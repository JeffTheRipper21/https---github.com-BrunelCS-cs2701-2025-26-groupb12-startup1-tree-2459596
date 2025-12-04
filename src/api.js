const API_BASE = "http://127.0.0.1:8000"; // change if your backend URL/port differs

export async function register({ email, password, role }) {
  const res = await fetch(`${API_BASE}/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, role }),
  });
  if (!res.ok) throw new Error("Register failed");
  return res.json();
}

export async function login({ email, password }) {
  const res = await fetch(`${API_BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Login failed");
  return res.json();
}

export async function getScholarships() {
  const res = await fetch(`${API_BASE}/scholarships`);
  if (!res.ok) throw new Error("Failed to load scholarships");
  return res.json();
}

export async function createScholarship(token, data) {
  const res = await fetch(`${API_BASE}/scholarships`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Failed to create scholarship");
  return res.json();
}

export async function applyToScholarship(token, scholarshipId, message) {
  const res = await fetch(`${API_BASE}/scholarships/${scholarshipId}/apply`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ message }),
  });
  if (!res.ok) throw new Error("Failed to apply");
  return res.json();
}

export async function getEmployerApplications(token) {
  const res = await fetch(`${API_BASE}/employer/applications`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error("Failed to load applications");
  return res.json();
}

export async function updateApplicationStatus(token, appId, status, reply) {
  const res = await fetch(`${API_BASE}/applications/${appId}/status`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ status, reply }),
  });
  if (!res.ok) throw new Error("Failed to update application");
  return res.json();
}
