/* ============================================================
   NuGene — API: totals (Phase 7, B8)
   Anonymous daily totals for the builder.
   ============================================================ */

import { readStore } from "./_store.js";
import { authOk } from "./_auth.js";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "GET") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const store = await readStore();
    const totals = Object.entries(store.totals || {})
      .map(([date, day]) => ({ date, generated: day.generated || 0, finished: day.finished || 0 }))
      .sort((a, b) => b.date.localeCompare(a.date)); // newest first
    res.status(200).json(totals);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
