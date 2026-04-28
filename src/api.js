const API_BASE = import.meta.env.VITE_API_BASE || "/api";

export function safeGet(key, fallback = "") {
  try {
    const v = localStorage.getItem(key);
    return v == null ? fallback : v;
  } catch {
    return fallback;
  }
}

export function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

export async function request(path, { token, method = "GET", body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  const errMsg =
    data && typeof data === "object" && "error" in data && typeof data.error === "string"
      ? data.error
      : "Request failed";
  if (!res.ok) throw new Error(errMsg);
  return data;
}

