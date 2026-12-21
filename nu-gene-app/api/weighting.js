/* ============================================================
   NuGene — API: weighting (public, read-only)
   Returns builder-added draws so the player's weighting engine
   can fold them into future sets (PRD B7).
   ============================================================ */

import { readStore } from "./_store.js";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const store = await readStore();
    const draws = (store.draws || []).map((d) => ({
      date: d.date,
      numbers: d.numbers,
    }));
    res.status(200).json(draws);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
