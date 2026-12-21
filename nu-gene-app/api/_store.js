/* ============================================================
   NuGene — Serverless data store helper (Phase 2/7)
   - On Vercel (BLOB_READ_WRITE_TOKEN present): persists state
     in Vercel Blob so every function and every instance sees
     the same draws + daily totals.
   - Locally: falls back to data/api-store.json.
   ============================================================ */

import fs from "fs/promises";
import path from "path";
import os from "os";

const HAS_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;
const BLOB_PATHNAME = "nugene/state.json";

const STORE_PATH = process.env.VERCEL
  ? path.join(os.tmpdir(), "nugene-api-store.json")
  : path.join(process.cwd(), "data", "api-store.json");

function freshStore() {
  return {
    draws: [],
    totals: {}, // { "2026-11-23": { generated: 5, finished: 3 } }
    builderPasswordHash: null,
  };
}

async function readStoreFromBlob() {
  const { get } = await import("@vercel/blob");
  const result = await get(BLOB_PATHNAME, { access: "public", useCache: false });
  if (!result) return null;
  const text = await new Response(result.stream).text();
  return JSON.parse(text);
}

async function writeStoreToBlob(store) {
  const { put } = await import("@vercel/blob");
  await put(BLOB_PATHNAME, JSON.stringify(store), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

async function readStore() {
  if (HAS_BLOB) {
    try {
      const store = await readStoreFromBlob();
      if (store) return store;
    } catch (e) {
      console.warn("NuGene store: blob read failed", e);
    }
    const fresh = freshStore();
    try {
      await writeStore(fresh);
    } catch (err) {
      console.warn("NuGene store: blob init failed", err);
    }
    return fresh;
  }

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
  if (HAS_BLOB) {
    await writeStoreToBlob(store);
    return;
  }
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

export { readStore, writeStore, STORE_PATH, HAS_BLOB };
