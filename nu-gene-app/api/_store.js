/* ============================================================
   NuGene — Serverless data store helper (Phase 2/7)
   File-based JSON store for v1 prototype. On Vercel/Netlify
   this would be replaced by a small DB (Supabase/PlanetScale/etc).
   ============================================================ */

import fs from "fs/promises";
import path from "path";

const STORE_PATH = path.join(process.cwd(), "data", "api-store.json");

const DEFAULTS = {
  draws: [],
  totals: {}, // { "2026-11-23": { generated: 5, finished: 3 } }
  builderPasswordHash: null,
};

async function readStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    await writeStore(DEFAULTS);
    return { ...DEFAULTS };
  }
}

async function writeStore(store) {
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export { readStore, writeStore, STORE_PATH };
