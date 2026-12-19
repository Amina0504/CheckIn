import { initShell } from "../layout.js";
import { loadStore, saveStore, calculateReservationBill } from "../store.js";
import { apiRequest } from "../api.js";
import { statusBadge, showToast, openModal } from "../components.js";
import { IntervalScheduler, mergeSort } from "../dsa.js";
import { formatDate, formatCurrency, daysBetween, getQueryParam, escapeHtml } from "../utils.js";
import { validateDateRange } from "../validation.js";

const path = window.location.pathname;

if (path.endsWith("create.html")) {
  initShell({ activeNav: "reservations", title: "Create Reservation", breadcrumb: "Reservations / Create" });
  initCreatePage();
} else if (path.endsWith("details.html")) {
  initShell({ activeNav: "reservations", title: "Reservation Details", breadcrumb: "Reservations / Details" });
  initDetailsPage();
} else {
  initShell({ activeNav: "reservations", title: "Reservations", breadcrumb: "Operations / Reservations" });
  initListPage();
}

function initListPage() {
  const tbody = document.getElementById("reservations-tbody");
  const searchEl = document.getElementById("res-search");
  const statusEl = document.getElementById("res-status-filter");
  const sortEl = document.getElementById("res-sort");

  function render() {
    const store = loadStore();
    const q = searchEl.value.toLowerCase().trim();
    const status = statusEl.value;
    let rows = store.reservations.map((res) => {
      const g = store.guests.find((x) => x.GuestID === res.GuestID);
      const r = store.rooms.find((x) => x.RoomID === res.RoomID);
      return { ...res, GuestName: g ? `${g.FirstName} ${g.LastName}` : "Unknown", RoomNumber: r?.RoomNumber || "—" };
    });

    if (q) rows = rows.filter((r) => r.GuestName.toLowerCase().includes(q) || r.RoomNumber.toLowerCase().includes(q) || String(r.ReservationID).includes(q));
    if (status) rows = rows.filter((r) => r.ReservationStatus === status);

    if (sortEl.value === "checkin") {
      rows = mergeSort(rows, (a, b) => new Date(a.CheckInDate) - new Date(b.CheckInDate));
    } else {
      rows = mergeSort(rows, (a, b) => b.ReservationID - a.ReservationID);
    }

    tbody.innerHTML = rows.length ? rows.map((r) => `
      <tr>
        <td class="tabular">#${r.ReservationID}</td>
        <td>${escapeHtml(r.GuestName)}</td>
        <td class="tabular">${escapeHtml(r.RoomNumber)}</td>
        <td class="tabular">${formatDate(r.CheckInDate)}</td>
        <td class="tabular">${formatDate(r.CheckOutDate)}</td>
        <td class="tabular">${r.NumberOfGuests}</td>
        <td>${statusBadge(r.ReservationStatus)}</td>
        <td class="table-actions">
          <a href="details.html?id=${r.ReservationID}" class="btn btn-secondary btn-sm">Details</a>
          ${r.ReservationStatus !== "Cancelled" ? `<button type="button" class="btn btn-danger btn-sm cancel-res-btn" data-id="${r.ReservationID}">Cancel</button>` : ""}
        </td>
      </tr>
    `).join("") : `<tr><td colspan="8" class="empty-state">No reservations match your filters.</td></tr>`;

    tbody.querySelectorAll(".cancel-res-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        openModal({
          title: `Cancel Reservation #${id}`,
          bodyHtml: `<p class="text-sm">Are you sure you want to cancel this reservation? This action cannot be undone.</p>`,
          confirmText: "Cancel Reservation",
          danger: true,
          onConfirm: async (close) => {
            await apiRequest(`/reservations/${id}/cancel`, { method: "POST" });
            showToast(`Reservation #${id} cancelled.`, "warning");
            close();
            render();
          }
        });
      });
    });
  }

  searchEl.addEventListener("input", render);
  statusEl.addEventListener("change", render);
  sortEl.addEventListener("change", render);
  render();
}

function initCreatePage() {
  const store = loadStore();
  const guestSel = document.getElementById("res-guest");
  const roomSel = document.getElementById("res-room");
  const checkInEl = document.getElementById("res-checkin");
  const checkOutEl = document.getElementById("res-checkout");
  const guestsCountEl = document.getElementById("res-guests-count");
  const estimateEl = document.getElementById("res-estimate");
  const errEl = document.getElementById("create-res-error");

  guestSel.innerHTML = store.guests.map((g) => `<option value="${g.GuestID}">${escapeHtml(g.FirstName)} ${escapeHtml(g.LastName)} (${escapeHtml(g.Email)})</option>`).join("");

  const today = new Date().toISOString().split("T")[0];
  const tomorrow = new Date(Date.now() + 86400000).toISOString().split("T")[0];
  checkInEl.value = today;
  checkOutEl.value = tomorrow;

  function refreshRooms() {
    const err = validateDateRange(checkInEl.value, checkOutEl.value);
    if (err) {
      roomSel.innerHTML = `<option value="">Invalid date range</option>`;
      estimateEl.textContent = err;
      return;
    }
    const available = IntervalScheduler.getAvailableRooms(store.rooms, store.reservations, checkInEl.value, checkOutEl.value);
    roomSel.innerHTML = available.length
      ? available.map((r) => {
          const rt = store.roomTypes.find((t) => t.RoomTypeID === r.RoomTypeID);
          return `<option value="${r.RoomID}" data-price="${rt?.BasePrice || 0}" data-max="${rt?.MaxOccupancy || 2}">Room ${r.RoomNumber} — ${rt?.TypeName} (${formatCurrency(rt?.BasePrice)}/night, max ${rt?.MaxOccupancy})</option>`;
        }).join("")
      : `<option value="">No rooms available for these dates</option>`;
    updateEstimate();
  }

  function updateEstimate() {
    const opt = roomSel.selectedOptions[0];
    if (!opt || !opt.value) {
      estimateEl.textContent = "No room selected.";
      return;
    }
    const nights = daysBetween(checkInEl.value, checkOutEl.value);
    const price = Number(opt.dataset.price || 0);
    estimateEl.textContent = `Estimated room charge: ${nights} night(s) × ${formatCurrency(price)} = ${formatCurrency(nights * price)}`;
  }

  checkInEl.addEventListener("change", refreshRooms);
  checkOutEl.addEventListener("change", refreshRooms);
  roomSel.addEventListener("change", updateEstimate);
  refreshRooms();

  document.getElementById("create-res-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    errEl.textContent = "";
    const dateErr = validateDateRange(checkInEl.value, checkOutEl.value);
    if (dateErr) { errEl.textContent = dateErr; return; }
    const opt = roomSel.selectedOptions[0];
    if (!opt || !opt.value) { errEl.textContent = "Please select an available room."; return; }
    if (Number(guestsCountEl.value) > Number(opt.dataset.max || 2)) {
      errEl.textContent = `Guest count exceeds room maximum occupancy (${opt.dataset.max}).`;
      return;
    }
    try {
      await apiRequest("/reservations", {
        method: "POST",
        body: JSON.stringify({
          GuestID: Number(guestSel.value),
          RoomID: Number(roomSel.value),
          CheckInDate: checkInEl.value,
          CheckOutDate: checkOutEl.value,
          NumberOfGuests: Number(guestsCountEl.value)
        })
      });
      showToast("Reservation created successfully!");
      window.location.href = "index.html";
    } catch (err) {
      errEl.textContent = err.message;
    }
  });
}

function initDetailsPage() {
  const id = Number(getQueryParam("id"));
  const store = loadStore();
  const res = store.reservations.find((r) => r.ReservationID === id);
  const container = document.getElementById("res-detail-content");
  if (!res) {
    container.innerHTML = `<div class="empty-state">Reservation not found.</div>`;
    return;
  }
  const g = store.guests.find((x) => x.GuestID === res.GuestID);
  const r = store.rooms.find((x) => x.RoomID === res.RoomID);
  const bill = calculateReservationBill(store, id);
  document.getElementById("res-detail-title").textContent = `Reservation #${id}`;
  document.getElementById("res-detail-sub").textContent = `${g ? g.FirstName + " " + g.LastName : "Guest"} • Room ${r?.RoomNumber || "—"}`;
  document.getElementById("res-bill-link").href = `../billing/details.html?id=${id}`;

  container.innerHTML = `
    <div class="form-grid">
      <div><div class="text-xs text-muted">Status</div><div style="margin-top:4px;">${statusBadge(res.ReservationStatus)}</div></div>
      <div><div class="text-xs text-muted">Check-in</div><div class="tabular" style="font-weight:600;">${formatDate(res.CheckInDate)}</div></div>
      <div><div class="text-xs text-muted">Check-out</div><div class="tabular" style="font-weight:600;">${formatDate(res.CheckOutDate)}</div></div>
      <div><div class="text-xs text-muted">Estimated Total</div><div class="tabular" style="font-weight:700;color:var(--forest-700);">${formatCurrency(bill.total)}</div></div>
    </div>
  `;
}
