/* ============================================================
   NuGene — API: update-draw (Phase 6, B6 edit)
   ============================================================ */

import { updateStore } from "./_store.js";

function authOk(req) {
  const auth = req.headers.authorization || "";
  return auth === "Bearer builder-session";
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "PUT, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "PUT") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const id = req.query && req.query.id;
    const { date, numbers } = req.body || {};
    if (!id || !date || !Array.isArray(numbers) || numbers.length !== 5) {
      res.status(400).json({ error: "id, date and five numbers required" });
      return;
    }
    const nums = numbers.map(Number);
    if (!nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 50)) {
      res.status(400).json({ error: "numbers must be integers 1-50" });
      return;
    }
    if (new Set(nums).size !== 5) {
      res.status(400).json({ error: "no repeats" });
      return;
    }

    const updated = await updateStore((store) => {
      const draws = store.draws || [];
      const idx = draws.findIndex((d) => d.id === id);
      if (idx === -1) return false;
      const next = {
        ...draws[idx],
        date,
        numbers: nums.slice().sort((a, b) => a - b),
        updatedAt: new Date().toISOString(),
      };
      draws[idx] = next;
      store.draws = draws;
      return next;
    });

    if (updated === false) {
      res.status(404).json({ error: "draw not found" });
      return;
    }
    res.status(200).json(updated);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
