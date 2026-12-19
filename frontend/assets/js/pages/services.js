import { initShell } from "../layout.js";
import { loadStore, saveStore, nextId } from "../store.js";
import { showToast } from "../components.js";
import { formatCurrency, formatDate, escapeHtml } from "../utils.js";

const isUsage = window.location.pathname.endsWith("usage.html");
initShell({ activeNav: "services", title: isUsage ? "Service Usage" : "Services", breadcrumb: isUsage ? "Services / Usage" : "Guest Experience / Services" });

const store = loadStore();

if (!isUsage) {
  document.getElementById("services-tbody").innerHTML = store.services.map((s) => `
    <tr>
      <td class="tabular">#${s.ServiceID}</td>
      <td style="font-weight:600;">${escapeHtml(s.ServiceName)}</td>
      <td class="text-muted">${escapeHtml(s.Description)}</td>
      <td class="tabular">${formatCurrency(s.Price)}</td>
    </tr>
  `).join("");
} else {
  const resSel = document.getElementById("su-res");
  const srvSel = document.getElementById("su-srv");
  resSel.innerHTML = store.reservations.filter((r) => r.ReservationStatus !== "Cancelled").map((r) => {
    const g = store.guests.find((x) => x.GuestID === r.GuestID);
    return `<option value="${r.ReservationID}">#${r.ReservationID} — ${escapeHtml(g ? g.FirstName + " " + g.LastName : "Guest")}</option>`;
  }).join("");
  srvSel.innerHTML = store.services.map((s) => `<option value="${s.ServiceID}">${escapeHtml(s.ServiceName)} (${formatCurrency(s.Price)})</option>`).join("");

  function renderUsage() {
    const s = loadStore();
    document.getElementById("service-usage-tbody").innerHTML = s.serviceUsage.map((su) => {
      const srv = s.services.find((x) => x.ServiceID === su.ServiceID) || {};
      return `
        <tr>
          <td class="tabular">#${su.ServiceUsageID}</td>
          <td class="tabular">Res #${su.ReservationID}</td>
          <td>${escapeHtml(srv.ServiceName || "—")}</td>
          <td class="tabular" style="font-weight:600;">${formatCurrency(srv.Price || 0)}</td>
          <td class="tabular">${formatDate(su.UsageDate)}</td>
        </tr>
      `;
    }).join("");
  }

  document.getElementById("service-usage-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const s = loadStore();
    s.serviceUsage.unshift({
      ServiceUsageID: nextId(s.serviceUsage, "ServiceUsageID"),
      ReservationID: Number(resSel.value),
      ServiceID: Number(srvSel.value),
      UsageDate: new Date().toISOString()
    });
    saveStore(s);
    showToast("Service usage recorded.");
    renderUsage();
  });
  renderUsage();
}
