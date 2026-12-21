/* ============================================================
   NuGene — Serverless data store helper (Phase 2/7)
   File-based JSON store for the v1 prototype.
   On Vercel the project filesystem is read-only; serverless
   functions can only write to the OS temp dir (/tmp), which is
   ephemeral. For durable production data, swap this helper for
   a small DB / Vercel KV integration.
   ============================================================ */

import fs from "fs/promises";
import path from "path";
import os from "os";

const IS_SERVERLESS = !!process.env.VERCEL;

const STORE_PATH = IS_SERVERLESS
  ? path.join(os.tmpdir(), "nugene-api-store.json")
  : path.join(process.cwd(), "data", "api-store.json");

function freshStore() {
  return {
    draws: [],
    totals: {}, // { "2026-11-23": { generated: 5, finished: 3 } }
    builderPasswordHash: null,
  };
}

async function readStore() {
  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return JSON.parse(raw);
  } catch (e) {
    const fresh = freshStore();
    try {
      await writeStore(fresh);
    } catch (err) {
      console.warn("NuGene store: initial write failed", err);
    }
    return fresh;
  }
}

async function writeStore(store) {
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export { readStore, writeStore, STORE_PATH };
