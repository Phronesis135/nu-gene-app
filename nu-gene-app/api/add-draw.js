/* ============================================================
   NuGene — API: add-draw (Phase 6)
   Builder adds one draw. Validated server-side too (defense in depth).
   ============================================================ */

import { readStore, writeStore } from "./_store.js";

function authOk(req) {
  const auth = req.headers.authorization || "";
  return auth === "Bearer builder-session";
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const { date, numbers } = req.body || {};
    if (!date || !Array.isArray(numbers) || numbers.length !== 5) {
      res.status(400).json({ error: "Provide date and five numbers" });
      return;
    }
    const nums = numbers.map(Number);
    if (!nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 50)) {
      res.status(400).json({ error: "Numbers must be integers 1-50" });
      return;
    }
    if (new Set(nums).size !== 5) {
      res.status(400).json({ error: "Numbers must be different" });
      return;
    }

    const store = await readStore();
    const id = `${date}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const draw = { id, date, numbers: nums.slice().sort((a, b) => a - b), createdAt: new Date().toISOString() };
    store.draws.unshift(draw); // newest first
    await writeStore(store);

    res.status(200).json(draw);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
