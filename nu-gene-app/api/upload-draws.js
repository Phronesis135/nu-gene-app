/* ============================================================
   NuGene — API: upload-draws (Phase 6, B3)
   Bulk upload: valid rows added, invalid rows reported.
   ============================================================ */

import { updateStore } from "./_store.js";
import { authOk } from "./_auth.js";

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
    const { draws } = req.body || {};
    if (!Array.isArray(draws)) {
      res.status(400).json({ error: "draws array required" });
      return;
    }
    if (draws.length > 1000) {
      res.status(400).json({ error: "Too many rows (max 1000 per upload)" });
      return;
    }

    const outcome = await updateStore((store) => {
      store.draws = store.draws || [];
      const added = [];
      const invalid = [];
      const seen = new Set(store.draws.map((d) => `${d.date}|${sortedKey(d.numbers)}`));

      for (const d of draws) {
        const dateStr = d && typeof d.date === "string" ? d.date.trim() : "";
        if (!d || !dateStr || !Array.isArray(d.numbers) || d.numbers.length !== 5) {
          invalid.push({ row: d, error: "invalid shape" });
          continue;
        }
        const nums = d.numbers.map(Number);
        if (!nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 50)) {
          invalid.push({ row: d, error: "numbers 1-50" });
          continue;
        }
        if (new Set(nums).size !== 5) {
          invalid.push({ row: d, error: "no repeats" });
          continue;
        }
        const target = nums.slice().sort((a, b) => a - b);
        const key = `${dateStr}|${sortedKey(target)}`;
        if (seen.has(key)) {
          invalid.push({ row: d, error: "duplicate" });
          continue;
        }
        seen.add(key);
        const created = {
          id: `${dateStr}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          date: dateStr,
          numbers: target,
          createdAt: new Date().toISOString(),
        };
        added.push(created);
        store.draws.unshift(created);
      }

      return { added: added.length, invalid };
    });

    res.status(200).json(outcome);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

function sortedKey(nums) {
  return nums.slice().sort((a, b) => a - b).join(",");
}
