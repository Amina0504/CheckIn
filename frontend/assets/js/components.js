import { escapeHtml } from "./utils.js";

export function statusBadge(status) {
  const map = {
    Available: "badge-success",
    Confirmed: "badge-success",
    Paid: "badge-success",
    Occupied: "badge-info",
    Pending: "badge-warning",
    Maintenance: "badge-warning",
    Cancelled: "badge-danger",
    Overdue: "badge-danger"
  };
  const cls = map[status] || "badge-neutral";
  return `<span class="badge ${cls}">${escapeHtml(status)}</span>`;
}

export function showToast(message, type = "success") {
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    container.setAttribute("aria-live", "polite");
    document.body.appendChild(container);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), 3500);
}

export function openModal({ title, bodyHtml, onConfirm, confirmText = "Confirm", danger = false }) {
  let backdrop = document.getElementById("app-modal-backdrop");
  if (!backdrop) {
    backdrop = document.createElement("div");
    backdrop.id = "app-modal-backdrop";
    backdrop.className = "modal-backdrop";
    document.body.appendChild(backdrop);
  }
  backdrop.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="card-header">
        <h2 id="modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="btn btn-secondary btn-sm" id="modal-close-btn" aria-label="Close">✕</button>
      </div>
      <div id="modal-body">${bodyHtml}</div>
      <div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;">
        <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
        <button type="button" class="btn ${danger ? "btn-danger" : "btn-primary"}" id="modal-confirm-btn">${escapeHtml(confirmText)}</button>
      </div>
    </div>
  `;
  backdrop.classList.add("open");

  const close = () => backdrop.classList.remove("open");
  backdrop.querySelector("#modal-close-btn").onclick = close;
  backdrop.querySelector("#modal-cancel-btn").onclick = close;
  backdrop.querySelector("#modal-confirm-btn").onclick = async () => {
    if (onConfirm) await onConfirm(close);
    else close();
  };
}
