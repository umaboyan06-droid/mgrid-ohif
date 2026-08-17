const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000/api/v1';

const TOKEN_KEY = 'mini_shealth_access_token';

function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setStoredToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function removeStoredToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function normalizeRole(role) {
  return role.toLowerCase();
}

function normalizeUser(user) {
  return {
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: normalizeRole(user.role),
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

async function apiFetch(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  const token = getStoredToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    const message = data?.error?.message || `Request failed: ${response.status}`;
    throw new Error(message);
  }

  return data.data;
}

export function getAccessToken() {
  return getStoredToken();
}

export async function login({ email, password }) {
  const result = await apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

  const accessToken = result.tokens?.accessToken;
  if (!accessToken) {
    throw new Error('Invalid response from server');
  }

  setStoredToken(accessToken);

  // Fetch full profile to match the shape the UI expects.
  const user = await fetchMe();
  return { user, token: accessToken };
}

export async function register({ fullName, email, password, role }) {
  const result = await apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      fullName,
      email,
      password,
      role: role.toUpperCase(),
    }),
  });

  const accessToken = result.tokens?.accessToken;
  if (accessToken) {
    setStoredToken(accessToken);
  }

  const user = normalizeUser(result.user);
  return { user, token: accessToken || null };
}

export async function fetchMe() {
  const user = await apiFetch('/auth/me');
  return normalizeUser(user);
}

export async function logout() {
  removeStoredToken();
}

export function getCurrentUser() {
  return null;
}
