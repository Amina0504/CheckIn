import { initShell } from "../layout.js";
import { loadStore, saveStore, nextId } from "../store.js";
import { showToast } from "../components.js";
import { formatCurrency, formatDate, escapeHtml } from "../utils.js";

const isOrders = window.location.pathname.endsWith("orders.html");
initShell({ activeNav: "dining", title: isOrders ? "Meal Orders" : "Dining", breadcrumb: isOrders ? "Dining / Orders" : "Guest Experience / Dining" });

const store = loadStore();

if (!isOrders) {
  document.getElementById("meals-tbody").innerHTML = store.meals.map((m) => `
    <tr>
      <td class="tabular">#${m.MealID}</td>
      <td style="font-weight:600;">${escapeHtml(m.MealName)}</td>
      <td><span class="badge badge-neutral">${escapeHtml(m.MealType)}</span></td>
      <td class="tabular">${formatCurrency(m.Price)}</td>
    </tr>
  `).join("");
} else {
  const resSel = document.getElementById("mo-res");
  const mealSel = document.getElementById("mo-meal");
  resSel.innerHTML = store.reservations.filter((r) => r.ReservationStatus !== "Cancelled").map((r) => {
    const g = store.guests.find((x) => x.GuestID === r.GuestID);
    return `<option value="${r.ReservationID}">#${r.ReservationID} — ${escapeHtml(g ? g.FirstName + " " + g.LastName : "Guest")}</option>`;
  }).join("");
  mealSel.innerHTML = store.meals.map((m) => `<option value="${m.MealID}">${escapeHtml(m.MealName)} (${formatCurrency(m.Price)})</option>`).join("");

  function renderOrders() {
    const s = loadStore();
    document.getElementById("meal-orders-tbody").innerHTML = s.mealOrders.map((mo) => {
      const m = s.meals.find((x) => x.MealID === mo.MealID) || {};
      return `
        <tr>
          <td class="tabular">#${mo.MealOrderID}</td>
          <td class="tabular">Res #${mo.ReservationID}</td>
          <td>${escapeHtml(m.MealName || "—")}</td>
          <td class="tabular">${mo.Quantity}</td>
          <td class="tabular" style="font-weight:600;">${formatCurrency(mo.Quantity * (m.Price || 0))}</td>
          <td class="tabular">${formatDate(mo.OrderDate)}</td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("meal-order-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const s = loadStore();
    s.mealOrders.unshift({
      MealOrderID: nextId(s.mealOrders, "MealOrderID"),
      ReservationID: Number(resSel.value),
      MealID: Number(mealSel.value),
      Quantity: Number(document.getElementById("mo-qty").value),
      OrderDate: new Date().toISOString()
    });
    saveStore(s);
    showToast("Meal order added.");
    renderOrders();
  });
  renderOrders();
}
