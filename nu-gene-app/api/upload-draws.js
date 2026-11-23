/* ============================================================
   NuGene — API: upload-draws (Phase 6, B3)
   Bulk upload: valid rows added, invalid rows reported.
   ============================================================ */

import { readStore, writeStore } from "./_store.js";

function authOk(req) {
  const auth = req.headers.authorization || "";
  return auth === "Bearer builder-session";
}

function validateRow(parts) {
  if (parts.length < 6) return { valid: false, error: "need date + 5 numbers" };
  const date = parts[0];
  const nums = parts.slice(1, 6).map((s) => Number(s));
  if (!date) return { valid: false, error: "missing date" };
  if (!nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 50)) {
    return { valid: false, error: "numbers must be integers 1-50" };
  }
  if (new Set(nums).size !== 5) return { valid: false, error: "no repeats" };
  return { valid: true, draw: { date, numbers: nums.slice().sort((a, b) => a - b) } };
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
    const { draws } = req.body || {};
    if (!Array.isArray(draws)) {
      res.status(400).json({ error: "draws array required" });
      return;
    }

    const store = await readStore();
    const added = [];
    const invalid = [];

    for (const d of draws) {
      if (!d.date || !Array.isArray(d.numbers) || d.numbers.length !== 5) {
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
      // duplicate check (same numbers + date)
      const exists = store.draws.some((e) => e.date === d.date && arraysEqual(e.numbers, nums.slice().sort((a, b) => a - b)));
      if (exists) {
        invalid.push({ row: d, error: "duplicate" });
        continue;
      }
      added.push({
        id: `${d.date}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: d.date,
        numbers: nums.slice().sort((a, b) => a - b),
        createdAt: new Date().toISOString(),
      });
    }

    store.draws.unshift(...added); // newest first
    await writeStore(store);

    res.status(200).json({ added: added.length, invalid });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}

function arraysEqual(a, b) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
