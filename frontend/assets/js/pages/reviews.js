import { initShell } from "../layout.js";
import { loadStore } from "../store.js";
import { formatDate, escapeHtml } from "../utils.js";

initShell({ activeNav: "reviews", title: "Reviews", breadcrumb: "Guest Experience / Reviews" });

const store = loadStore();
const avg = store.reviews.length
  ? (store.reviews.reduce((s, r) => s + r.Rating, 0) / store.reviews.length).toFixed(1)
  : "—";

document.getElementById("reviews-kpi").innerHTML = `
  <div class="kpi-card"><div class="kpi-label">Average Rating</div><div class="kpi-value tabular">${avg} / 5.0</div></div>
  <div class="kpi-card"><div class="kpi-label">Total Reviews</div><div class="kpi-value tabular">${store.reviews.length}</div></div>
`;

document.getElementById("reviews-tbody").innerHTML = store.reviews.map((rev) => {
  const g = store.guests.find((x) => x.GuestID === rev.GuestID);
  return `
    <tr>
      <td class="tabular">#${rev.ReviewID}</td>
      <td style="font-weight:600;">${escapeHtml(g ? `${g.FirstName} ${g.LastName}` : "Guest")}</td>
      <td class="tabular">Res #${rev.ReservationID}</td>
      <td class="tabular">${"★".repeat(rev.Rating)}${"☆".repeat(5 - rev.Rating)}</td>
      <td>${escapeHtml(rev.Comment)}</td>
      <td class="tabular">${formatDate(rev.ReviewDate)}</td>
    </tr>
  `;
}).join("");
