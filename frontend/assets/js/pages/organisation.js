import { initShell } from "../layout.js";
import { loadStore } from "../store.js";
import { escapeHtml } from "../utils.js";

initShell({ activeNav: "organisation", title: "Departments & Positions", breadcrumb: "Team / Organisation" });

const store = loadStore();
const thead = document.getElementById("org-thead");
const tbody = document.getElementById("org-tbody");

function renderTab(tab) {
  if (tab === "departments") {
    thead.innerHTML = `<tr><th>ID</th><th>Department Name</th></tr>`;
    tbody.innerHTML = store.departments.map((d) => `<tr><td class="tabular">#${d.DepartmentID}</td><td style="font-weight:600;">${escapeHtml(d.DepartmentName)}</td></tr>`).join("");
  } else if (tab === "positions") {
    thead.innerHTML = `<tr><th>ID</th><th>Position Title</th></tr>`;
    tbody.innerHTML = store.positions.map((p) => `<tr><td class="tabular">#${p.PositionID}</td><td style="font-weight:600;">${escapeHtml(p.Title)}</td></tr>`).join("");
  } else {
    thead.innerHTML = `<tr><th>Manager ID</th><th>Staff Member</th><th>Assigned Department</th></tr>`;
    tbody.innerHTML = store.managers.map((m) => {
      const s = store.staff.find((x) => x.StaffID === m.StaffID);
      const d = store.departments.find((x) => x.DepartmentID === m.DepartmentID);
      return `<tr><td class="tabular">#${m.ManagerID}</td><td style="font-weight:600;">${escapeHtml(s ? `${s.FirstName} ${s.LastName}` : "—")}</td><td>${escapeHtml(d?.DepartmentName || "—")}</td></tr>`;
    }).join("");
  }
}

document.querySelectorAll(".tab-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderTab(btn.dataset.tab);
  });
});

renderTab("departments");
