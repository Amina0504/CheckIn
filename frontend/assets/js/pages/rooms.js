import { initShell } from "../layout.js";
import { loadStore } from "../store.js";
import { apiRequest } from "../api.js";
import { statusBadge, showToast, openModal } from "../components.js";
import { formatCurrency, escapeHtml } from "../utils.js";

const isTypes = window.location.pathname.endsWith("types.html");
initShell({ activeNav: "rooms", title: isTypes ? "Room Types" : "Rooms", breadcrumb: isTypes ? "Rooms / Types" : "Operations / Rooms" });

if (isTypes) {
  const store = loadStore();
  document.getElementById("room-types-tbody").innerHTML = store.roomTypes.map((rt) => `
    <tr>
      <td class="tabular">#${rt.RoomTypeID}</td>
      <td style="font-weight:600;">${escapeHtml(rt.TypeName)}</td>
      <td class="tabular">${rt.MaxOccupancy} guests</td>
      <td class="tabular">${formatCurrency(rt.BasePrice)}</td>
      <td class="text-muted">${escapeHtml(rt.Description)}</td>
    </tr>
  `).join("");
} else {
  const grid = document.getElementById("rooms-grid");
  const searchEl = document.getElementById("room-search");
  const statusEl = document.getElementById("room-status-filter");

  function render() {
    const store = loadStore();
    const q = searchEl.value.toLowerCase().trim();
    const st = statusEl.value;
    let rooms = store.rooms.map((r) => {
      const rt = store.roomTypes.find((t) => t.RoomTypeID === r.RoomTypeID) || {};
      return { ...r, TypeName: rt.TypeName, MaxOccupancy: rt.MaxOccupancy, BasePrice: rt.BasePrice };
    });
    if (q) rooms = rooms.filter((r) => r.RoomNumber.toLowerCase().includes(q));
    if (st) rooms = rooms.filter((r) => r.RoomStatus === st);

    grid.innerHTML = rooms.map((r) => `
      <div class="room-card">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <h3 class="tabular">Room ${escapeHtml(r.RoomNumber)}</h3>
          ${statusBadge(r.RoomStatus)}
        </div>
        <div class="text-sm text-muted">${escapeHtml(r.TypeName)} • Max ${r.MaxOccupancy}</div>
        <div class="tabular" style="font-weight:700;font-size:1.1rem;">${formatCurrency(r.BasePrice)} <span class="text-xs text-muted">/ night</span></div>
        <button type="button" class="btn btn-secondary btn-sm update-room-btn" data-id="${r.RoomID}" data-status="${r.RoomStatus}">Update Status</button>
      </div>
    `).join("");

    grid.querySelectorAll(".update-room-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = Number(btn.dataset.id);
        openModal({
          title: `Update Room Status`,
          bodyHtml: `
            <div class="form-group">
              <label class="form-label" for="new-room-status">New Status</label>
              <select id="new-room-status" class="form-control">
                <option value="Available" ${btn.dataset.status === "Available" ? "selected" : ""}>Available</option>
                <option value="Occupied" ${btn.dataset.status === "Occupied" ? "selected" : ""}>Occupied</option>
                <option value="Maintenance" ${btn.dataset.status === "Maintenance" ? "selected" : ""}>Maintenance</option>
              </select>
            </div>
          `,
          onConfirm: async (close) => {
            const newStatus = document.getElementById("new-room-status").value;
            await apiRequest(`/rooms/${id}/status`, { method: "PATCH", body: JSON.stringify({ status: newStatus }) });
            showToast(`Room status updated to ${newStatus}.`);
            close();
            render();
          }
        });
      });
    });
  }

  searchEl.addEventListener("input", render);
  statusEl.addEventListener("change", render);
  render();
}
