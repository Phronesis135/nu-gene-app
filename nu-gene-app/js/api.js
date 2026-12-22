/* ============================================================
   NuGene — API client (Phase 7 & 2)
   Lightweight fetch wrapper for serverless endpoints.
   Anonymous daily totals only — no personal data.
   ============================================================ */

const BASE = ""; // same origin; serverless functions at /api/*

let lastPingTime = 0;
const PING_COOLDOWN_MS = 1500; // respect the refresh pause (P11)

async function request(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const opts = { method, headers, cache: "no-store" };
  if (body) opts.body = JSON.stringify(body);
  const res = await fetch(`${BASE}/api/${path}`, opts);
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    const error = new Error(err.error || `Request failed (${res.status})`);
    error.status = res.status;
    throw error;
  }
  return res.json();
}

/* Client pings when a set is generated or finished (anonymous daily totals, B8).
   Cooldown so rapid refreshes don't spam the endpoint (P11). */
export async function pingSet(event) {
  const now = Date.now();
  // Cooldown only guards refresh spam on "generated"; never drop "finished".
  if (event === "generated" && now - lastPingTime < PING_COOLDOWN_MS) return;
  lastPingTime = now;
  try {
    await request("ping-set", { method: "POST", body: { event, date: todayLocal() } });
  } catch (e) {
    // Totals are best-effort; never break the player experience (P15)
    console.warn("NuGene: totals ping failed", e);
  }
}

function todayLocal() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
}

/* ── Builder auth + endpoints (password-protected, PRD B1) ── */

/* Verify the builder password server-side; returns { token, expiresInMs }. */
export async function unlock(password) {
  return request("auth", { method: "POST", body: { password } });
}

/* List all draws (B6). Requires builder auth token. */
export async function listDraws(token) {
  return request("list-draws", { method: "GET", token });
}

/* Add one draw (B2, B4). Requires builder auth token. */
export async function addDraw(token, draw) {
  return request("add-draw", { method: "POST", body: draw, token });
}

/* Bulk upload draws (B3). Requires builder auth token. */
export async function uploadDraws(token, draws) {
  return request("upload-draws", { method: "POST", body: { draws }, token });
}

/* Delete a draw (B6). Requires builder auth token. */
export async function deleteDraw(token, id) {
  return request(`delete-draw?id=${encodeURIComponent(id)}`, { method: "DELETE", token });
}

/* Update a draw (B6 edit). Requires builder auth token. */
export async function updateDraw(token, id, draw) {
  return request(`update-draw?id=${encodeURIComponent(id)}`, { method: "PUT", body: draw, token });
}

/* Daily totals (B8). Requires builder auth token. */
export async function getTotals(token) {
  return request("totals", { method: "GET", token });
}
