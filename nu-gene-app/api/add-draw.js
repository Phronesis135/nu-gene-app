/* ============================================================
   NuGene — API: add-draw (Phase 6)
   Builder adds one draw. Validated server-side too (defense in depth).
   ============================================================ */

import { updateStore } from "./_store.js";
import { authOk } from "./_auth.js";

function sorted(nums) {
  return nums.slice().sort((a, b) => a - b);
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const { date, numbers } = req.body || {};
    const dateStr = typeof date === "string" ? date.trim() : "";
    if (!dateStr || !Array.isArray(numbers) || numbers.length !== 5) {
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

    const draw = await updateStore((store) => {
      store.draws = store.draws || [];
      const target = sorted(nums);
      const dup = store.draws.some(
        (d) => d.date === dateStr && arraysEqual(sorted(d.numbers), target)
      );
      if (dup) return false;

      const created = {
        id: `${dateStr}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: dateStr,
        numbers: target,
        createdAt: new Date().toISOString(),
      };
      store.draws.unshift(created); // newest first
      return created;
    });

    if (draw === false) {
      res.status(409).json({ error: "This draw already exists in the list." });
      return;
    }
    res.status(200).json(draw);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
