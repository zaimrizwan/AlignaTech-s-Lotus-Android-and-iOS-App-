// MyAligna Mobile (HTML/CSS) – API + Session + Birthday + App Shell Helpers
// Production API base
const API_BASE = "https://app.myaligna.com";

/* -----------------------------
   Storage helpers
------------------------------ */
function _set(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}
function _get(key) {
  const v = localStorage.getItem(key);
  return v ? JSON.parse(v) : null;
}
function _del(key) {
  localStorage.removeItem(key);
}

function getSession() {
  return {
    auth: _get("auth"),
    user: _get("auth_user"),
    isLoggedIn: _get("is_logged_in") === true,
  };
}

function normalizeUser(user) {
  if (!user || typeof user !== "object") return user;

  const normalized = { ...user };

  // Support both API formats
  if (!normalized.date_of_birth && normalized.dob) {
    normalized.date_of_birth = normalized.dob;
  }

  if (!normalized.dob && normalized.date_of_birth) {
    normalized.dob = normalized.date_of_birth;
  }

  return normalized;
}

/*function persistSession(data) {
  // Expected:
  // { success:true, user:{... dob }, auth:{ access_token, token_type, expires_at } }
  if (data?.auth?.access_token) _set("auth", data.auth);
  if (data?.user) _set("auth_user", data.user);
  _set("is_logged_in", true);
}*/

function persistSession(data) {
  if (data?.auth?.access_token) _set("auth", data.auth);
  if (data?.user) _set("auth_user", normalizeUser(data.user));
  _set("is_logged_in", true);
}

function clearSession() {
  _del("auth");
  _del("auth_user");
  _del("is_logged_in");
}

/* -----------------------------
   Auth header & API helpers
------------------------------ */
function authHeader() {
  const auth = _get("auth");
  if (!auth?.access_token) return {};
  const type = auth.token_type || "Bearer";
  return { Authorization: `${type} ${auth.access_token}` };
}

async function apiPost(path, payload, { withAuth = false } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(withAuth ? authHeader() : {}),
    },
    body: JSON.stringify(payload || {}),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.success === false) {
    // If token expired/invalid, force relogin on protected calls
    if (res.status === 401 && withAuth) {
      clearSession();
      try { window.location.href = "login.html"; } catch (_) {}
    }
    throw new Error(data?.message || data?.error || "Request failed");
  }

  return data;
}

async function apiGet(path, { withAuth = true } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    headers: {
      Accept: "application/json",
      ...(withAuth ? authHeader() : {}),
    },
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.success === false) {
    if (res.status === 401 && withAuth) {
      clearSession();
      try { window.location.href = "login.html"; } catch (_) {}
    }
    throw new Error(data?.message || data?.error || "Request failed");
  }

  return data;
}

async function apiPut(path, payload, { withAuth = true } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(withAuth ? authHeader() : {}),
    },
    body: JSON.stringify(payload || {}),
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok || data?.success === false) {
    if (res.status === 401 && withAuth) {
      clearSession();
      try { window.location.href = "login.html"; } catch (_) {}
    }
    throw new Error(data?.message || data?.error || "Request failed");
  }

  return data;
}

/* -----------------------------
   Auth flow (login/register/logout)
------------------------------ */
async function handleLogin(email, password) {
  const data = await apiPost("/api/auth/login", { email, password });

  if (!data?.user || !data?.auth?.access_token) {
    throw new Error("Login response missing user/auth token.");
  }

  persistSession(data);
  await birthdayCheckAndNotify(normalizeUser(data.user));

  window.location.href = "dashboard.html";
}

async function handleRegister({
  first_name,
  last_name,
  nickname = null,
  email,
  phone = null,
  date_of_birth,
  default_language = "English",
  default_agent = "Peggy",
  password,
  password_confirmation = "",
  accepted_terms = false,
}) {
  const payload = {
    first_name: first_name?.trim(),
    last_name: last_name?.trim(),
    nickname: nickname?.trim() || null,
    email: email?.trim(),
    phone: phone?.trim() || null,
    date_of_birth,
    default_language,
    default_agent,
    password,
    password_confirmation,
    accepted_terms,
  };

  const data = await apiPost("/api/auth/register", payload);

  if (!data?.user || !data?.auth?.access_token) {
    throw new Error("Register response missing user/auth token.");
  }

  persistSession(data);
  await birthdayCheckAndNotify(normalizeUser(data.user));

  window.location.href = "dashboard.html";
}

// Public wrappers (stable names for UI pages)
async function login({ email, password }) {
  return handleLogin(email, password);
}

async function register(payload) {
  return handleRegister(payload);
}

/**
 * Logout: calls API then clears local session.
 * Endpoint: POST /api/auth/logout (Bearer required)
 */
async function logout({ redirectTo = "home.html" } = {}) {
  try {
    await apiPost("/api/auth/logout", {}, { withAuth: true });
  } catch (_) {
    // even if server logout fails, clear local session
  }
  clearSession();
  try { window.location.href = redirectTo; } catch (_) {}
}

/* -----------------------------
   Protected pages: guard + user hydration
------------------------------ */
function requireAuth({ redirectTo = "login.html" } = {}) {
  const s = getSession();
  const hasToken = !!(s?.auth?.access_token);
  const ok = s.isLoggedIn && hasToken;
  if (!ok) {
    try { window.location.replace(redirectTo); } catch (_) {}
    return false;
  }
  return true;
}

/**
 * Loads /api/auth/user/me and stores auth_user
 */
async function loadMe() {
  const data = await apiGet("/api/user/me", { withAuth: true });
  if (data?.user) {
    const user = normalizeUser(data.user);
    _set("auth_user", user);
    return user;
  }
  return null;
}

/**
 * Ensures auth_user exists in storage; fetches if missing.
 */
async function ensureUser() {
  const s = getSession();
  if (s?.user) return s.user;
  return loadMe();
}

/* -----------------------------
   Profile update
   Endpoint: PUT /api/user/update (fallback POST)
------------------------------ */
async function updateUser(payload) {
  const cleanPayload = { ...payload };

  if ("nickname" in cleanPayload && cleanPayload.nickname === "") {
    cleanPayload.nickname = null;
  }

  if ("phone" in cleanPayload && cleanPayload.phone === "") {
    cleanPayload.phone = null;
  }

  if ("date_of_birth" in cleanPayload && cleanPayload.date_of_birth === "") {
    cleanPayload.date_of_birth = null;
  }

  try {
    const data = await apiPut("/api/user/update", cleanPayload, { withAuth: true });
    if (data?.user) _set("auth_user", normalizeUser(data.user));
    return data;
  } catch (e) {
    const data = await apiPost("/api/user/update", cleanPayload, { withAuth: true });
    if (data?.user) _set("auth_user", normalizeUser(data.user));
    return data;
  }
}

/* -----------------------------
   Birthday: in-app message + local notification (once per day)
------------------------------ */
async function birthdayCheckAndNotify(user) {
  if (!user) return;

  const safeUser = normalizeUser(user);
  const dob = safeUser.date_of_birth || safeUser.dob;

  if (!dob || typeof dob !== "string" || dob.length < 10) return;

  const mmdd = dob.slice(5, 10);
  const now = new Date();
  const todayMmdd =
    String(now.getMonth() + 1).padStart(2, "0") +
    "-" +
    String(now.getDate()).padStart(2, "0");

  if (mmdd !== todayMmdd) return;

  const todayKey = now.toISOString().slice(0, 10); // YYYY-MM-DD
  const lastShown = _get("birthday_last_shown");
  if (lastShown === todayKey) return;

  const name = user.first_name || "there";

  // In-app message (replace with a modal/toast later)
  alert(`Happy Birthday, ${name}!`);

  // Local notification (Capacitor builds)
  try {
    if (window.Capacitor?.Plugins?.LocalNotifications) {
      const { LocalNotifications } = window.Capacitor.Plugins;
      await LocalNotifications.requestPermissions();

      await LocalNotifications.schedule({
        notifications: [
          {
            title: "MyAligna",
            body: `Happy Birthday, ${name}!`,
            id: 1001,
            schedule: { at: new Date(Date.now() + 1000) },
          },
        ],
      });
    }
  } catch (e) {
    console.warn("Local notification failed:", e);
  }

  _set("birthday_last_shown", todayKey);
}

/**
 * Run on app start: if already logged in, check birthday (launch/resume)
 */
async function initAppSessionChecks() {
  const { auth, user, isLoggedIn } = getSession();
  if (isLoggedIn && auth?.access_token && user) {
    await birthdayCheckAndNotify(user);
  }
}

/* -----------------------------
   UI convenience helpers (optional but useful)
------------------------------ */
function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text ?? "";
}

function bindBack(backBtnId = "backBtn", fallbackHref = "dashboard.html") {
  const btn = document.getElementById(backBtnId);
  if (!btn) return;
  btn.addEventListener("click", (e) => {
    e.preventDefault();
    // Use history if possible, otherwise go dashboard
    try {
      if (window.history.length > 1) window.history.back();
      else window.location.href = fallbackHref;
    } catch (_) {
      window.location.href = fallbackHref;
    }
  });
}

function bindLogout(logoutLinkId = "logoutLink", redirectTo = "home.html") {
  const el = document.getElementById(logoutLinkId);
  if (!el) return;
  el.addEventListener("click", (e) => {
    e.preventDefault();
    logout({ redirectTo });
  });
}

/**
 * One-liner for protected pages:
 * - requireAuth()
 * - ensureUser()
 * - set welcome name if provided
 * - optionally bind back/logout
 */
async function initProtectedPage({
  redirectTo = "login.html",
  welcomeId = null,       // e.g. "welcomeName"
  bindBackBtn = false,
  backBtnId = "backBtn",
  backFallback = "dashboard.html",
  bindLogoutLink = false,
  logoutLinkId = "logoutLink",
  logoutRedirect = "home.html",
} = {}) {
  if (!requireAuth({ redirectTo })) return null;

  if (bindBackBtn) bindBack(backBtnId, backFallback);
  if (bindLogoutLink) bindLogout(logoutLinkId, logoutRedirect);

  const user = await ensureUser();

  if (welcomeId) {
    setText(welcomeId, user?.first_name || "User");
  }

  return user;
}

/* -----------------------------
   Optional helper for UI
------------------------------ */
function togglePassword(inputId, btn) {
  const el = document.getElementById(inputId);
  if (!el) return;
  const isPw = el.type === "password";
  el.type = isPw ? "text" : "password";
  if (btn) btn.setAttribute("aria-label", isPw ? "Hide password" : "Show password");
}

/* -----------------------------
   Boot
------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
  initAppSessionChecks();
});

/* -----------------------------
   Public API for pages
------------------------------ */
window.MyAligna = {
  // auth
  login,
  register,
  logout,

  // session/helpers
  getSession,
  requireAuth,
  loadMe,
  ensureUser,

  // api
  apiPost,
  apiGet,
  apiPut,
  updateUser,

  // features
  birthdayCheckAndNotify,

  // ui helpers
  initProtectedPage,
  bindBack,
  bindLogout,
  setText,
  togglePassword,
};
