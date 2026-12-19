import { initShell } from "../layout.js";
import { loadStore, saveStore } from "../store.js";
import { OrgGraph } from "../dsa.js";
import { showToast } from "../components.js";
import { formatDate, getQueryParam, escapeHtml } from "../utils.js";

const isDetails = window.location.pathname.endsWith("details.html");
initShell({ activeNav: "staff", title: isDetails ? "Staff Profile" : "Staff", breadcrumb: isDetails ? "Staff / Profile" : "Team / Staff" });

const store = loadStore();

if (!isDetails) {
  document.getElementById("staff-tbody").innerHTML = store.staff.map((s) => {
    const dept = store.departments.find((d) => d.DepartmentID === s.DepartmentID);
    const pos = store.positions.find((p) => p.PositionID === s.PositionID);
    const sup = store.staff.find((x) => x.StaffID === s.SupervisorID);
    return `
      <tr>
        <td class="tabular">#${s.StaffID}</td>
        <td style="font-weight:600;">${escapeHtml(s.FirstName)} ${escapeHtml(s.LastName)}</td>
        <td>${escapeHtml(pos?.Title || "—")}</td>
        <td>${escapeHtml(dept?.DepartmentName || "—")}</td>
        <td>${escapeHtml(s.Email)}</td>
        <td>${escapeHtml(sup ? `${sup.FirstName} ${sup.LastName}` : "None")}</td>
        <td><a href="details.html?id=${s.StaffID}" class="btn btn-secondary btn-sm">Profile</a></td>
      </tr>
    `;
  }).join("");
} else {
  const id = Number(getQueryParam("id"));
  const member = store.staff.find((s) => s.StaffID === id);
  const card = document.getElementById("staff-detail-card");
  if (!member) {
    card.innerHTML = `<div class="empty-state">Staff member not found.</div>`;
  } else {
    document.getElementById("staff-name").textContent = `${member.FirstName} ${member.LastName}`;
    document.getElementById("staff-sub").textContent = member.Email;
    const otherStaff = store.staff.filter((s) => s.StaffID !== id);
    card.innerHTML = `
      <div class="form-grid">
        <div><div class="text-xs text-muted">Hire Date</div><div>${formatDate(member.HireDate)}</div></div>
        <div><div class="text-xs text-muted">Phones</div><div>${escapeHtml((member.Phones || []).join(", ") || "—")}</div></div>
      </div>
      <form id="sup-form" style="margin-top:20px;">
        <div class="form-group">
          <label class="form-label" for="sup-select">Supervisor (Graph Cycle-Checked)</label>
          <select id="sup-select" class="form-control">
            <option value="">None</option>
            ${otherStaff.map((o) => `<option value="${o.StaffID}" ${o.StaffID === member.SupervisorID ? "selected" : ""}>${escapeHtml(o.FirstName)} ${escapeHtml(o.LastName)}</option>`).join("")}
          </select>
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:12px;">Update Supervisor</button>
      </form>
    `;
    document.getElementById("sup-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const newSupId = document.getElementById("sup-select").value ? Number(document.getElementById("sup-select").value) : null;
      const graph = new OrgGraph(store.staff);
      if (graph.wouldCreateCycle(id, newSupId)) {
        showToast("Cannot assign supervisor: circular reporting hierarchy detected!", "error");
        return;
      }
      member.SupervisorID = newSupId;
      saveStore(store);
      showToast("Supervisor updated.");
    });
  }
}
