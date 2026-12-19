import { APP_NAME } from "./config.js";
import { clearSessionUser, requireAuth } from "./auth.js";
import { loadStore } from "./store.js";
import { PrefixTrie } from "./dsa.js";
import { debounce, escapeHtml } from "./utils.js";
import { getTheme, toggleTheme } from "./theme.js";
import { isOfflineMode } from "./api.js";
import { showToast } from "./components.js";

// Global graceful error boundary
window.addEventListener("unhandledrejection", (e) => {
  if (e.reason?.message) showToast(e.reason.message, "error");
});

export function initShell({ activeNav, title, breadcrumb = "Overview" }) {
  const user = requireAuth();
  if (!user) return null;

  const isSubdir = /\/(reservations|rooms|guests|dining|services|billing|reviews|staff|organisation|reports|settings)\//.test(window.location.pathname);
  const base = isSubdir ? "../" : "";

  const navGroups = [
    { label: "Core", items: [{ id: "dashboard", label: "Overview", href: `${base}index.html` }] },
    {
      label: "Operations",
      items: [
        { id: "reservations", label: "Reservations", href: `${base}reservations/index.html` },
        { id: "rooms", label: "Rooms", href: `${base}rooms/index.html` },
        { id: "guests", label: "Guests", href: `${base}guests/index.html` }
      ]
    },
    {
      label: "Guest Experience",
      items: [
        { id: "dining", label: "Dining", href: `${base}dining/index.html` },
        { id: "services", label: "Services", href: `${base}services/index.html` },
        { id: "reviews", label: "Reviews", href: `${base}reviews/index.html` }
      ]
    },
    {
      label: "Finance & Team",
      items: [
        { id: "billing", label: "Billing", href: `${base}billing/index.html` },
        { id: "reports", label: "Reports", href: `${base}reports/index.html` },
        { id: "staff", label: "Staff", href: `${base}staff/index.html` },
        { id: "organisation", label: "Departments", href: `${base}organisation/index.html` },
        { id: "settings", label: "Settings", href: `${base}settings/index.html` }
      ]
    }
  ];

  const sidebarHtml = `
    <aside class="sidebar" id="sidebar" aria-label="Primary Navigation">
      <a href="${base}landing.html" class="sidebar-brand">
        <span class="logo-badge"><img src="${base}assets/images/logo.png" alt="Checkin Logo" style="height:28px;width:auto;" /></span>
        <div class="brand-text">
          <span class="brand-name">${APP_NAME}</span>
          <span class="brand-sub">Hotel Operations</span>
        </div>
      </a>
      <nav class="sidebar-nav">
        ${navGroups.map((g) => `
          <div>
            <div class="nav-group-label">${g.label}</div>
            ${g.items.map((item) => `
              <a href="${item.href}" class="nav-link ${activeNav === item.id ? "active" : ""}">${item.label}</a>
            `).join("")}
          </div>
        `).join("")}
      </nav>
      <div class="sidebar-footer">
        <div>
          <div class="text-sm" style="font-weight:600;color:#fff;">${escapeHtml(user.fullName)}</div>
          <div class="text-xs" style="color:#94A3B8;">${escapeHtml(user.role)}</div>
        </div>
        <button type="button" id="logout-btn" class="btn btn-secondary btn-sm">Logout</button>
      </div>
    </aside>
    <div class="sidebar-backdrop" id="sidebar-backdrop"></div>
  `;

  const currentTheme = getTheme();
  const topbarHtml = `
    <header class="topbar">
      <div class="topbar-left">
        <button type="button" class="mobile-menu-btn" id="mobile-menu-btn" aria-label="Open menu">☰</button>
        <div>
          <div class="breadcrumbs">${escapeHtml(breadcrumb)}</div>
          <div style="font-weight:700;font-family:var(--font-heading);">${escapeHtml(title)}</div>
        </div>
      </div>
      <div class="topbar-right">
        <span class="api-status-pill" title="Data sync mode">
          <span class="api-dot ${isOfflineMode ? "offline" : ""}"></span>
          ${isOfflineMode ? "Local Mode" : "Live Sync"}
        </span>
        <button type="button" id="topbar-theme-toggle" class="theme-toggle-btn" aria-label="Toggle dark/light theme">
          ${currentTheme === "dark" ? "☀️ Light" : "🌙 Dark"}
        </button>
        <div class="topbar-search">
          <input type="search" id="global-search-input" placeholder="Search guests, rooms..." aria-label="Global search" />
          <div class="search-results-dropdown" id="global-search-results"></div>
        </div>
      </div>
    </header>
  `;

  const shell = document.getElementById("app-shell");
  const mainContent = document.getElementById("page-content");
  if (shell && mainContent) {
    shell.insertAdjacentHTML("afterbegin", sidebarHtml);
    const wrap = document.createElement("div");
    wrap.className = "main-wrap";
    wrap.insertAdjacentHTML("afterbegin", topbarHtml);
    wrap.appendChild(mainContent);
    shell.appendChild(wrap);
  }

  document.getElementById("topbar-theme-toggle")?.addEventListener("click", (e) => {
    const next = toggleTheme();
    e.currentTarget.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });

  const sidebar = document.getElementById("sidebar");
  const backdrop = document.getElementById("sidebar-backdrop");
  document.getElementById("mobile-menu-btn")?.addEventListener("click", () => {
    sidebar?.classList.add("open");
    backdrop?.classList.add("open");
  });
  backdrop?.addEventListener("click", () => {
    sidebar?.classList.remove("open");
    backdrop?.classList.remove("open");
  });

  document.getElementById("logout-btn")?.addEventListener("click", () => {
    clearSessionUser();
    window.location.href = `${base}login.html`;
  });

  initGlobalSearch(base);
  return user;
}

function initGlobalSearch(base) {
  const input = document.getElementById("global-search-input");
  const dropdown = document.getElementById("global-search-results");
  if (!input || !dropdown) return;

  const store = loadStore();
  const trie = new PrefixTrie();
  for (const g of store.guests) {
    trie.insert(`${g.FirstName} ${g.LastName}`, { type: "Guest", label: `${g.FirstName} ${g.LastName}`, href: `${base}guests/details.html?id=${g.GuestID}` });
  }
  for (const r of store.rooms) {
    trie.insert(r.RoomNumber, { type: "Room", label: `Room ${r.RoomNumber} (${r.RoomStatus})`, href: `${base}rooms/index.html` });
  }

  input.addEventListener("input", debounce((e) => {
    const q = e.target.value.trim();
    if (!q) { dropdown.classList.remove("open"); return; }
    const matches = trie.search(q);
    dropdown.innerHTML = matches.length
      ? matches.map((m) => `
          <a href="${m.href}" style="display:flex;justify-content:space-between;padding:10px 14px;border-bottom:1px solid var(--border-subtle);">
            <span>${escapeHtml(m.label)}</span>
            <span class="badge badge-neutral">${m.type}</span>
          </a>`).join("")
      : `<div style="padding:12px;" class="text-sm text-muted">No matches found</div>`;
    dropdown.classList.add("open");
  }, 200));

  document.addEventListener("click", (e) => {
    if (!input.contains(e.target) && !dropdown.contains(e.target)) dropdown.classList.remove("open");
  });
}
