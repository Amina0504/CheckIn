import { initShell } from "../layout.js";
import { loadStore } from "../store.js";
import { apiRequest } from "../api.js";
import { statusBadge, showToast } from "../components.js";
import { LRUCache } from "../dsa.js";
import { maskCNIC, formatDate, getQueryParam, escapeHtml } from "../utils.js";
import { validateEmail } from "../validation.js";

const path = window.location.pathname;
const guestCache = new LRUCache(15);

if (path.endsWith("create.html")) {
  initShell({ activeNav: "guests", title: "Add Guest", breadcrumb: "Guests / Add" });
  initCreateGuest();
} else if (path.endsWith("details.html")) {
  initShell({ activeNav: "guests", title: "Guest Profile", breadcrumb: "Guests / Profile" });
  initGuestDetails();
} else {
  initShell({ activeNav: "guests", title: "Guests", breadcrumb: "Operations / Guests" });
  initGuestList();
}

function initGuestList() {
  const tbody = document.getElementById("guests-tbody");
  const searchEl = document.getElementById("guest-search");

  function render() {
    const store = loadStore();
    const q = searchEl.value.toLowerCase().trim();
    const rows = store.guests.filter((g) =>
      !q || `${g.FirstName} ${g.LastName}`.toLowerCase().includes(q) || g.Email.toLowerCase().includes(q) || g.CNIC.includes(q)
    );
    tbody.innerHTML = rows.length ? rows.map((g) => `
      <tr>
        <td class="tabular">#${g.GuestID}</td>
        <td style="font-weight:600;">${escapeHtml(g.FirstName)} ${escapeHtml(g.LastName)}</td>
        <td>${escapeHtml(g.Email)}</td>
        <td class="tabular">${maskCNIC(g.CNIC)}</td>
        <td>${escapeHtml(g.Nationality)}</td>
        <td><a href="details.html?id=${g.GuestID}" class="btn btn-secondary btn-sm">Profile</a></td>
      </tr>
    `).join("") : `<tr><td colspan="6" class="empty-state">No guests found.</td></tr>`;
  }
  searchEl.addEventListener("input", render);
  render();
}

function initCreateGuest() {
  document.getElementById("create-guest-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const errEl = document.getElementById("guest-form-error");
    errEl.textContent = "";
    const email = document.getElementById("g-email").value.trim();
    if (!validateEmail(email)) { errEl.textContent = "Please enter a valid email address."; return; }
    try {
      await apiRequest("/guests", {
        method: "POST",
        body: JSON.stringify({
          FirstName: document.getElementById("g-first").value.trim(),
          LastName: document.getElementById("g-last").value.trim(),
          CNIC: document.getElementById("g-cnic").value.trim(),
          DateOfBirth: document.getElementById("g-dob").value,
          Gender: document.getElementById("g-gender").value,
          Nationality: document.getElementById("g-nat").value.trim(),
          Email: email,
          Address: document.getElementById("g-addr").value.trim(),
          Phones: [document.getElementById("g-phone").value.trim()]
        })
      });
      showToast("Guest registered successfully!");
      window.location.href = "index.html";
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}

function initGuestDetails() {
  const id = Number(getQueryParam("id"));
  const store = loadStore();
  let guest = guestCache.get(id);
  if (!guest) {
    guest = store.guests.find((g) => g.GuestID === id);
    if (guest) guestCache.set(id, guest);
  }
  if (!guest) {
    document.getElementById("guest-profile-card").innerHTML = `<div class="empty-state">Guest not found.</div>`;
    return;
  }
  document.getElementById("guest-name-title").textContent = `${guest.FirstName} ${guest.LastName}`;
  document.getElementById("guest-sub").textContent = `${guest.Email} • ${guest.Nationality}`;
  document.getElementById("guest-profile-card").innerHTML = `
    <div class="form-grid">
      <div><div class="text-xs text-muted">CNIC</div><div class="tabular">${escapeHtml(guest.CNIC)}</div></div>
      <div><div class="text-xs text-muted">Gender</div><div>${escapeHtml(guest.Gender)}</div></div>
      <div><div class="text-xs text-muted">Phones</div><div>${escapeHtml((guest.Phones || []).join(", ") || "—")}</div></div>
      <div><div class="text-xs text-muted">Address</div><div>${escapeHtml(guest.Address || "—")}</div></div>
    </div>
  `;
  const history = store.reservations.filter((r) => r.GuestID === id);
  document.getElementById("guest-history-tbody").innerHTML = history.length ? history.map((res) => {
    const room = store.rooms.find((r) => r.RoomID === res.RoomID);
    return `<tr><td class="tabular">#${res.ReservationID}</td><td>Room ${escapeHtml(room?.RoomNumber || "—")}</td><td>${formatDate(res.CheckInDate)}</td><td>${formatDate(res.CheckOutDate)}</td><td>${statusBadge(res.ReservationStatus)}</td></tr>`;
  }).join("") : `<tr><td colspan="5" class="empty-state">No reservations yet.</td></tr>`;
}
