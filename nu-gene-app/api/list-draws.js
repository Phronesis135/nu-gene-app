/* ============================================================
   NuGene — API: list-draws (Phase 6, B6)
   Returns all draws newest first.
   ============================================================ */

import { readStore } from "./_store.js";

function authOk(req) {
  const auth = req.headers.authorization || "";
  return auth === "Bearer builder-session";
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "GET") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const store = await readStore();
    // newest draw date first; ties broken by most recently added
    const draws = [...(store.draws || [])].sort(
      (a, b) =>
        String(b.date || "").localeCompare(String(a.date || "")) ||
        new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
    );
    res.status(200).json(draws);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
