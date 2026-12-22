/* ============================================================
   NuGene — API: list-draws (Phase 6, B6)
   Returns all draws newest first (by draw date).
   ============================================================ */

import { readStore } from "./_store.js";
import { authOk } from "./_auth.js";
import { sortDrawsNewestFirst } from "../js/dates.js";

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
    res.status(200).json(sortDrawsNewestFirst(store.draws || []));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
