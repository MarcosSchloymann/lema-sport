import { api, setToken, getToken } from "./api.js";

export async function login(email, password) {
  const data = await api("/api/auth/login", { method: "POST", body: { email, password } });
  setToken(data.token);
  return data.user;
}

export function logout() {
  setToken(null);
}

export function isLoggedIn() {
  return Boolean(getToken());
}

export async function me() {
  if (!getToken()) return null;
  try {
    return await api("/api/auth/me");
  } catch {
    setToken(null);
    return null;
  }
}
