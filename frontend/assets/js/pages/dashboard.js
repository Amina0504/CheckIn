import { initShell } from "../layout.js";
import { loadStore, calculateReservationBill } from "../store.js";
import { statusBadge } from "../components.js";
import { PriorityQueue } from "../dsa.js";
import { formatCurrency, formatDate, escapeHtml } from "../utils.js";

initShell({ activeNav: "dashboard", title: "Overview", breadcrumb: "Checkin / Overview" });

const store = loadStore();

// KPIs
const totalRooms = store.rooms.length;
const availableRooms = store.rooms.filter((r) => r.RoomStatus === "Available").length;
const occupiedRooms = store.rooms.filter((r) => r.RoomStatus === "Occupied").length;
const maintenanceRooms = store.rooms.filter((r) => r.RoomStatus === "Maintenance").length;
const pendingBills = store.billing.filter((b) => b.PaymentStatus !== "Paid").length;

let totalRoomRev = 0, totalMealRev = 0, totalSrvRev = 0;
for (const res of store.reservations) {
  if (res.ReservationStatus === "Cancelled") continue;
  const calc = calculateReservationBill(store, res.ReservationID);
  totalRoomRev += calc.roomCharges;
  totalMealRev += calc.mealCharges;
  totalSrvRev += calc.serviceCharges;
}

document.getElementById("dashboard-kpis").innerHTML = `
  <div class="kpi-card spotlight-card"><div class="kpi-label">Total Rooms</div><div class="kpi-value tabular">${totalRooms}</div><div class="kpi-delta up">100% tracked</div></div>
  <div class="kpi-card spotlight-card"><div class="kpi-label">Available</div><div class="kpi-value tabular" style="color:var(--success-700);">${availableRooms}</div><div class="kpi-delta up">Ready for check-in</div></div>
  <div class="kpi-card spotlight-card"><div class="kpi-label">Occupied</div><div class="kpi-value tabular" style="color:var(--blue-600);">${occupiedRooms}</div><div class="kpi-delta up">${Math.round((occupiedRooms / Math.max(1, totalRooms)) * 100)}% occupancy</div></div>
  <div class="kpi-card spotlight-card"><div class="kpi-label">Pending / Overdue Bills</div><div class="kpi-value tabular" style="color:var(--amber-600);">${pendingBills}</div><div class="kpi-delta warn">Needs attention</div></div>
`;

// Recent reservations
document.getElementById("recent-reservations-body").innerHTML = store.reservations.slice(0, 6).map((res) => {
  const g = store.guests.find((x) => x.GuestID === res.GuestID);
  const r = store.rooms.find((x) => x.RoomID === res.RoomID);
  return `
    <tr>
      <td class="tabular">#${res.ReservationID}</td>
      <td>${escapeHtml(g ? `${g.FirstName} ${g.LastName}` : "Unknown")}</td>
      <td class="tabular">${escapeHtml(r?.RoomNumber || "—")}</td>
      <td class="tabular">${formatDate(res.CheckInDate)}</td>
      <td class="tabular">${formatDate(res.CheckOutDate)}</td>
      <td>${statusBadge(res.ReservationStatus)}</td>
    </tr>
  `;
}).join("");

// Priority Queue (Min-Heap)
const pq = new PriorityQueue((a, b) => a.priority - b.priority);
for (const b of store.billing) {
  if (b.PaymentStatus === "Paid") continue;
  const bill = calculateReservationBill(store, b.ReservationID);
  pq.push({
    priority: b.PaymentStatus === "Overdue" ? 1 : 2,
    title: `Reservation #${b.ReservationID} (${b.PaymentStatus})`,
    subtitle: `Amount due: ${formatCurrency(bill.total)}`,
    badge: b.PaymentStatus,
    href: `billing/details.html?id=${b.ReservationID}`
  });
}
for (const r of store.rooms) {
  if (r.RoomStatus === "Maintenance") {
    pq.push({
      priority: 3,
      title: `Room ${r.RoomNumber} Maintenance`,
      subtitle: "Excluded from availability",
      badge: "Maintenance",
      href: "rooms/index.html"
    });
  }
}

const pqEl = document.getElementById("priority-queue-list");
const items = pq.toArray();
pqEl.innerHTML = items.length ? items.map((item) => `
  <a href="${item.href}" style="display:flex;justify-content:space-between;align-items:center;padding:12px;border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
    <div>
      <div style="font-weight:600;font-size:0.9rem;">${escapeHtml(item.title)}</div>
      <div class="text-xs text-muted">${escapeHtml(item.subtitle)}</div>
    </div>
    ${statusBadge(item.badge)}
  </a>
`).join("") : `<div class="empty-state">All caught up!</div>`;

// Analytics Charts (Chart.js)
let revChart = null;
let roomChart = null;

function renderCharts() {
  if (typeof window.Chart === "undefined") return;
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  const textColor = isDark ? "#E2E8DF" : "#072F1F";
  const gridColor = isDark ? "rgba(226,232,223,0.12)" : "rgba(7,47,31,0.08)";

  revChart?.destroy();
  roomChart?.destroy();

  const revCtx = document.getElementById("revenue-chart")?.getContext("2d");
  if (revCtx) {
    revChart = new window.Chart(revCtx, {
      type: "bar",
      data: {
        labels: ["Room Charges", "Dining Orders", "Hotel Services"],
        datasets: [{
          label: "Calculated Revenue ($)",
          data: [totalRoomRev, totalMealRev, totalSrvRev],
          backgroundColor: isDark ? ["#B4F105", "#2DD4BF", "#D06012"] : ["#072F1F", "#1A3E30", "#D06012"],
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: textColor }, grid: { display: false } },
          y: { ticks: { color: textColor }, grid: { color: gridColor } }
        }
      }
    });
  }

  const roomCtx = document.getElementById("rooms-chart")?.getContext("2d");
  if (roomCtx) {
    roomChart = new window.Chart(roomCtx, {
      type: "doughnut",
      data: {
        labels: ["Available", "Occupied", "Maintenance"],
        datasets: [{
          data: [availableRooms, occupiedRooms, maintenanceRooms],
          backgroundColor: ["#B4F105", "#1A3E30", "#D06012"],
          borderWidth: 0
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { position: "bottom", labels: { color: textColor } } }
      }
    });
  }
}

window.addEventListener("load", renderCharts);
window.addEventListener("themechange", renderCharts);
