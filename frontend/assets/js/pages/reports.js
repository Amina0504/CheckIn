import { initShell } from "../layout.js";
import { loadStore, calculateReservationBill } from "../store.js";
import { statusBadge, showToast } from "../components.js";
import { formatCurrency, escapeHtml } from "../utils.js";

initShell({ activeNav: "reports", title: "Reports", breadcrumb: "Finance & Team / Reports" });

const store = loadStore();
let totalCalculated = 0;
let totalPaid = 0;

const rows = store.reservations.map((res) => {
  const g = store.guests.find((x) => x.GuestID === res.GuestID);
  const b = store.billing.find((x) => x.ReservationID === res.ReservationID);
  const calc = calculateReservationBill(store, res.ReservationID);
  totalCalculated += calc.total;
  if (b?.PaymentStatus === "Paid") totalPaid += calc.total;
  return {
    id: res.ReservationID,
    guest: g ? `${g.FirstName} ${g.LastName}` : "Unknown",
    room: calc.roomCharges,
    meals: calc.mealCharges,
    services: calc.serviceCharges,
    total: calc.total,
    status: b?.PaymentStatus || "Pending"
  };
});

document.getElementById("reports-kpi").innerHTML = `
  <div class="kpi-card"><div class="kpi-label">Total Calculated Charges</div><div class="kpi-value tabular">${formatCurrency(totalCalculated)}</div></div>
  <div class="kpi-card"><div class="kpi-label">Confirmed Paid</div><div class="kpi-value tabular" style="color:var(--success-700);">${formatCurrency(totalPaid)}</div></div>
  <div class="kpi-card"><div class="kpi-label">Outstanding</div><div class="kpi-value tabular" style="color:var(--amber-600);">${formatCurrency(totalCalculated - totalPaid)}</div></div>
`;

document.getElementById("reports-tbody").innerHTML = rows.map((r) => `
  <tr>
    <td class="tabular">#${r.id}</td>
    <td>${escapeHtml(r.guest)}</td>
    <td class="tabular">${formatCurrency(r.room)}</td>
    <td class="tabular">${formatCurrency(r.meals)}</td>
    <td class="tabular">${formatCurrency(r.services)}</td>
    <td class="tabular" style="font-weight:700;">${formatCurrency(r.total)}</td>
    <td>${statusBadge(r.status)}</td>
  </tr>
`).join("");

document.getElementById("export-csv-btn").addEventListener("click", () => {
  const header = "ReservationID,Guest,RoomCharges,MealCharges,ServiceCharges,Total,PaymentStatus\n";
  const csv = header + rows.map((r) => `${r.id},"${r.guest}",${r.room},${r.meals},${r.services},${r.total},${r.status}`).join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "checkin-hms-report.csv";
  a.click();
  showToast("CSV report exported.");
});
