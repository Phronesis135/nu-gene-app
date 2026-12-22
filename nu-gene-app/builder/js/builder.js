/* ============================================================
   NuGene — Builder back-end (Phases 6, 7)
   Password-protected page for the builder: add/upload/edit/delete
   draws, view daily totals. One shared password (v1).
   ============================================================ */

import { unlock, listDraws, addDraw, uploadDraws, deleteDraw, updateDraw, getTotals } from "../../js/api.js";
import { sortDrawsNewestFirst } from "../../js/dates.js";

// ── DOM refs ──
const gate = document.getElementById("passwordGate");
const app = document.getElementById("builderApp");
const unlockBtn = document.getElementById("builderUnlockBtn");
const passwordInput = document.getElementById("builderPassword");
const gateError = document.getElementById("gateError");
const logoutBtn = document.getElementById("builderLogoutBtn");

const addForm = document.getElementById("addDrawForm");
const numInputs = ["n1","n2","n3","n4","n5"].map((id) => document.getElementById(id));
const dateInput = document.getElementById("drawDate");
const saveBtn = document.getElementById("saveDrawBtn");
const builderMsg = document.getElementById("builderMsg");

const bulkUpload = document.getElementById("bulkUpload");
const uploadMsg = document.getElementById("uploadMsg");

const drawListContainer = document.getElementById("drawListContainer");
const totalsContainer = document.getElementById("totalsContainer");

// ── State ──
const TOKEN_KEY = "nugene_builder_token";
let token = sessionStorage.getItem(TOKEN_KEY) || null;
let draws = [];

/* ── Password gate (B1): the password is verified server-side and
   exchanged for a short-lived signed session token. ── */
function showGateError(text) {
  gateError.textContent = text;
  gateError.hidden = false;
  passwordInput.value = "";
  passwordInput.focus();
}

function lockBuilder() {
  token = null;
  draws = [];
  sessionStorage.removeItem(TOKEN_KEY);
  app.hidden = true;
  gate.hidden = false;
  gateError.hidden = true;
  passwordInput.focus();
}

async function tryUnlock(pw) {
  if (!pw) {
    showGateError("Enter the builder password.");
    return;
  }
  unlockBtn.disabled = true;
  try {
    const res = await unlock(pw);
    token = res.token;
    sessionStorage.setItem(TOKEN_KEY, token);
    gateError.hidden = true;
    passwordInput.value = "";
    gate.hidden = true;
    app.hidden = false;
    await loadAll();
  } catch (err) {
    showGateError(
      err.status === 401
        ? "Incorrect password"
        : "Unable to unlock right now. Please try again."
    );
  } finally {
    unlockBtn.disabled = false;
  }
}

unlockBtn.addEventListener("click", () => tryUnlock(passwordInput.value));

passwordInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") unlockBtn.click();
});

logoutBtn.addEventListener("click", lockBuilder);

/* Resume an unlocked session within the same browser tab/session. */
if (token) {
  gate.hidden = true;
  app.hidden = false;
  loadAll();
}

// ── Helper: show message ──
function showMsg(el, text, kind = "ok") {
  el.textContent = text;
  el.className = `msg ${kind}`;
  el.hidden = false;
  setTimeout(() => { el.hidden = true; }, 5000);
}

function clearMsg(el) { el.hidden = true; }

// ── Validation (B4): five different numbers 1-50 ──
function validateDraw(nums, dateStr) {
  const errors = [];
  if (!dateStr) errors.push("Date is required.");
  if (nums.length !== 5) errors.push("Enter exactly five numbers.");
  const inRange = nums.every((n) => n >= 1 && n <= 50);
  if (!inRange) errors.push("Each number must be between 1 and 50.");
  const unique = new Set(nums).size === 5;
  if (!unique) errors.push("Numbers must be different (no repeats).");
  const allNums = nums.every((n) => Number.isInteger(n));
  if (!allNums) errors.push("Please enter whole numbers only.");
  return errors;
}

/* Check if an identical draw (same numbers + date) already exists (B5). */
function isDuplicate(nums, dateStr, excludeId) {
  return draws.some((d) => {
    if (excludeId && d.id === excludeId) return false;
    if (d.date !== dateStr) return false;
    const sortedA = [...nums].sort((a,b)=>a-b);
    const sortedB = [...d.numbers].sort((a,b)=>a-b);
    return sortedA.every((v,i) => v === sortedB[i]);
  });
}

// ── Load all data ──
async function loadAll() {
  try {
    const [d, t] = await Promise.all([listDraws(token), getTotals(token)]);
    draws = d;
    renderDrawList(draws);
    renderTotals(t);
  } catch (e) {
    if (e.status === 401) {
      lockBuilder();
      return;
    }
    showMsg(builderMsg, "Unable to load data. Please unlock again.", "error");
    console.error(e);
  }
}

// ── Add one draw (B2, B4, B5, B7) ──
addForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearMsg(builderMsg);
  const nums = numInputs.map((i) => parseInt(i.value, 10));
  const dateStr = dateInput.value;

  const errors = validateDraw(nums, dateStr);
  if (errors.length) {
    showMsg(builderMsg, errors.join(" "), "error");
    return;
  }
  if (isDuplicate(nums, dateStr)) {
    showMsg(builderMsg, "This draw already exists in the list.", "warn");
    return;
  }

  saveBtn.disabled = true;
  try {
    const created = await addDraw(token, {
      date: dateStr,
      numbers: nums,
    });
    draws = sortDrawsNewestFirst([created, ...draws]); // newest first
    renderDrawList(draws);
    addForm.reset();
    showMsg(builderMsg, "Draw saved. Weighting updated for future sets.", "ok");
  } catch (err) {
    if (err.status === 401) { lockBuilder(); return; }
    showMsg(builderMsg, err.message || "Failed to save draw.", "error");
  } finally {
    saveBtn.disabled = false;
  }
});

// ── Bulk upload (B3, B4) ──
function showUploadReport(added, invalid) {
  uploadMsg.innerHTML = "";
  const summary = document.createElement("p");
  summary.textContent = invalid.length
    ? `Added ${added} draw(s). ${invalid.length} invalid row(s) skipped.`
    : `Added ${added} draw(s).`;
  uploadMsg.appendChild(summary);
  if (invalid.length) {
    const ul = document.createElement("ul");
    ul.className = "invalid-rows";
    for (const line of invalid.slice(0, 20)) {
      const li = document.createElement("li");
      li.textContent = line;
      ul.appendChild(li);
    }
    if (invalid.length > 20) {
      const li = document.createElement("li");
      li.textContent = `…and ${invalid.length - 20} more.`;
      ul.appendChild(li);
    }
    uploadMsg.appendChild(ul);
  }
  uploadMsg.className = `msg ${invalid.length ? "warn" : "ok"}`;
  uploadMsg.hidden = false;
}

bulkUpload.addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  clearMsg(uploadMsg);

  const text = await file.text();
  const rows = text.split(/\r?\n/).filter((l) => l.trim());
  const drawsToAdd = [];
  const invalid = [];

  for (const line of rows) {
    const parts = line.split(/[,;\t]/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 6) { invalid.push(`${line} — expected date + 5 numbers`); continue; }
    const dateStr = parts[0];
    const nums = parts.slice(1, 6).map((s) => parseInt(s, 10));
    const errors = validateDraw(nums, dateStr);
    if (errors.length) { invalid.push(`${line} — ${errors.join(", ")}`); continue; }
    if (isDuplicate(nums, dateStr)) { invalid.push(`${line} — duplicate`); continue; }
    drawsToAdd.push({ date: dateStr, numbers: nums });
  }

  if (drawsToAdd.length === 0) {
    showUploadReport(0, invalid.length ? invalid : ["No rows found."]);
    bulkUpload.value = "";
    return;
  }

  try {
    const result = await uploadDraws(token, drawsToAdd);
    await loadAll();
    const added = typeof result.added === "number" ? result.added : drawsToAdd.length;
    const serverInvalid = Array.isArray(result.invalid)
      ? result.invalid.map((r) => `${typeof r.row === "string" ? r.row : JSON.stringify(r.row)} — ${r.error}`)
      : [];
    showUploadReport(added, [...invalid, ...serverInvalid]);
  } catch (err) {
    if (err.status === 401) { lockBuilder(); return; }
    showMsg(uploadMsg, err.message || "Upload failed.", "error");
  } finally {
    bulkUpload.value = "";
  }
});

// ── Render draw list newest first (B6) ──
function renderDrawList(list) {
  drawListContainer.innerHTML = "";
  if (!list || list.length === 0) {
    drawListContainer.innerHTML = '<p class="empty-list">No draws yet. Add your first draw above.</p>';
    return;
  }

  const frag = document.createDocumentFragment();
  for (const draw of list) {
    const item = document.createElement("div");
    item.className = "draw-item";
    item.innerHTML = `
      <div>
        <div class="draw-numbers">
          ${draw.numbers.map((n) => `<div class="draw-num" style="background:var(--ball-${((n-1)%5)+1})">${n}</div>`).join("")}
        </div>
        <div class="draw-meta">${draw.date} ${draw.source ? `• ${draw.source}` : ""}</div>
      </div>
      <div class="draw-actions">
        <button type="button" class="icon-btn" title="Edit" data-action="edit" data-id="${draw.id}">✏</button>
        <button type="button" class="icon-btn delete" title="Delete" data-action="delete" data-id="${draw.id}">🗑</button>
      </div>
    `;
    frag.appendChild(item);
  }
  drawListContainer.appendChild(frag);
}

// Edit / delete delegation (attached once)
drawListContainer.addEventListener("click", (ev) => {
  const editBtn = ev.target.closest('[data-action="edit"]');
  const delBtn = ev.target.closest('[data-action="delete"]');
  if (editBtn) handleEdit(editBtn.dataset.id);
  if (delBtn) handleDelete(delBtn.dataset.id);
});

async function handleEdit(id) {
  const draw = draws.find((d) => d.id === id);
  if (!draw) return;
  const numsStr = draw.numbers.join(",");
  const input = prompt("Edit draw numbers (comma-separated, 1-50):", numsStr);
  if (input === null) return;
  const nums = input.split(",").map((s) => parseInt(s.trim(), 10));
  const errors = validateDraw(nums, draw.date);
  if (errors.length) {
    alert(errors.join(" "));
    return;
  }
  if (isDuplicate(nums, draw.date, id)) {
    alert("This draw already exists.");
    return;
  }
  try {
    const updated = await updateDraw(token, id, { date: draw.date, numbers: nums });
    draws = sortDrawsNewestFirst(draws.map((d) => (d.id === id ? updated : d)));
    renderDrawList(draws);
    showMsg(builderMsg, "Draw updated. Weighting updated for future sets.", "ok");
  } catch (err) {
    if (err.status === 401) { lockBuilder(); return; }
    showMsg(builderMsg, err.message || "Update failed.", "error");
  }
}

async function handleDelete(id) {
  if (!confirm("Delete this draw?")) return;
  try {
    await deleteDraw(token, id);
    draws = draws.filter((d) => d.id !== id);
    renderDrawList(draws);
    showMsg(builderMsg, "Draw deleted. Weighting updated for future sets.", "ok");
  } catch (err) {
    if (err.status === 401) { lockBuilder(); return; }
    showMsg(builderMsg, err.message || "Delete failed.", "error");
  }
}

// ── Daily totals (B8) ──
function renderTotals(totals) {
  totalsContainer.innerHTML = "";
  if (!totals || totals.length === 0) {
    totalsContainer.innerHTML = '<p class="empty-totals">No totals recorded yet.</p>';
    return;
  }
  const table = document.createElement("table");
  table.className = "totals-table";
  table.innerHTML = `
    <thead>
      <tr><th>Date</th><th>Sets generated</th><th>Sets finished</th><th>Finish rate</th></tr>
    </thead>
    <tbody>
      ${totals.map((t) => `
        <tr>
          <td>${t.date}</td>
          <td class="value">${t.generated || 0}</td>
          <td class="value">${t.finished || 0}</td>
          <td class="rate">${t.generated ? Math.round((t.finished / t.generated) * 100) : 0}%</td>
        </tr>
      `).join("")}
    </tbody>
  `;
  totalsContainer.appendChild(table);
}
