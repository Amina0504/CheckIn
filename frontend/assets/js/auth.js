const SESSION_KEY = "checkin_user_session";

export function getSessionUser() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSessionUser(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function clearSessionUser() {
  localStorage.removeItem(SESSION_KEY);
}

export function requireAuth() {
  const user = getSessionUser();
  if (!user) {
    const depth = window.location.pathname.split("/").filter(Boolean).length;
    // Redirect to login.html relative to frontend root
    const isSubdir = /\/(reservations|rooms|guests|dining|services|billing|reviews|staff|organisation|reports|settings)\//.test(window.location.pathname);
    window.location.href = isSubdir ? "../login.html" : "login.html";
    return null;
  }
  return user;
}
