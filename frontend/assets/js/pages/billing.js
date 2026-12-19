import { initShell } from "../layout.js";
import { loadStore, saveStore, calculateReservationBill } from "../store.js";
import { statusBadge, showToast } from "../components.js";
import { formatCurrency, getQueryParam, escapeHtml } from "../utils.js";

const isDetails = window.location.pathname.endsWith("details.html");
initShell({ activeNav: "billing", title: isDetails ? "Bill Details" : "Billing", breadcrumb: isDetails ? "Billing / Invoice" : "Finance / Billing" });

if (!isDetails) {
  const store = loadStore();
  document.getElementById("billing-tbody").innerHTML = store.billing.map((b) => {
    const res = store.reservations.find((r) => r.ReservationID === b.ReservationID);
    const g = store.guests.find((x) => x.GuestID === res?.GuestID);
    const calc = calculateReservationBill(store, b.ReservationID);
    return `
      <tr>
        <td class="tabular">#${b.BillingID}</td>
        <td class="tabular">Res #${b.ReservationID}</td>
        <td>${escapeHtml(g ? `${g.FirstName} ${g.LastName}` : "Unknown")}</td>
        <td class="tabular" style="font-weight:700;">${formatCurrency(calc.total)}</td>
        <td>${statusBadge(b.PaymentStatus)}</td>
        <td>${escapeHtml(b.PaymentMethod || "—")}</td>
        <td><a href="details.html?id=${b.ReservationID}" class="btn btn-secondary btn-sm">View / Pay</a></td>
      </tr>
    `;
  }).join("");
} else {
  const resId = Number(getQueryParam("id"));
  const store = loadStore();
  const bill = store.billing.find((b) => b.ReservationID === resId);
  const calc = calculateReservationBill(store, resId);
  const card = document.getElementById("bill-detail-card");
  if (!bill) {
    card.innerHTML = `<div class="empty-state">Billing record not found.</div>`;
  } else {
    document.getElementById("bill-title").textContent = `Invoice — Reservation #${resId}`;
    document.getElementById("bill-sub").textContent = `Billing ID #${bill.BillingID}`;
    card.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div style="display:flex;justify-content:space-between;"><span>Room Charges (${calc.nights} nights)</span><strong class="tabular">${formatCurrency(calc.roomCharges)}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Meal Charges</span><strong class="tabular">${formatCurrency(calc.mealCharges)}</strong></div>
        <div style="display:flex;justify-content:space-between;"><span>Service Charges</span><strong class="tabular">${formatCurrency(calc.serviceCharges)}</strong></div>
        <hr style="border:none;border-top:1px solid var(--sand-200);" />
        <div style="display:flex;justify-content:space-between;font-size:1.15rem;"><strong>Total Amount</strong><strong class="tabular" style="color:var(--forest-700);">${formatCurrency(calc.total)}</strong></div>
        <div style="margin-top:8px;">Status: ${statusBadge(bill.PaymentStatus)}</div>
        ${bill.PaymentStatus !== "Paid" ? `
          <form id="pay-form" style="margin-top:16px;display:flex;gap:10px;flex-wrap:wrap;">
            <select id="pay-method" class="form-control" style="width:auto;">
              <option value="Credit Card">Credit Card</option>
              <option value="Cash">Cash</option>
              <option value="Online Transfer">Online Transfer</option>
            </select>
            <button type="submit" class="btn btn-primary">Mark as Paid</button>
          </form>
        ` : `<div class="text-sm text-muted">Paid via ${escapeHtml(bill.PaymentMethod)} on ${escapeHtml(bill.PaymentDate)}</div>`}
      </div>
    `;
    document.getElementById("pay-form")?.addEventListener("submit", (e) => {
      e.preventDefault();
      bill.PaymentStatus = "Paid";
      bill.PaymentMethod = document.getElementById("pay-method").value;
      bill.PaymentDate = new Date().toISOString().split("T")[0];
      saveStore(store);
      showToast("Payment recorded!");
      window.location.reload();
    });
  }
}
