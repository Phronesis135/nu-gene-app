/* ============================================================
   NuGene — Serverless data store helper (Phase 2/7)
   - On Vercel: persists state in a PRIVATE Vercel Blob store
     (NUGENE_READ_WRITE_TOKEN) so every function and every
     instance sees the same draws + daily totals.
     Reads use { access: "private", useCache: false } which
     bypasses the CDN and always returns the latest content.
     Writes use optimistic concurrency (ETag ifMatch + retry).
   - Locally: falls back to data/api-store.json.
   ============================================================ */

import fs from "fs/promises";
import path from "path";
import os from "os";

const PRIVATE_TOKEN = process.env.NUGENE_READ_WRITE_TOKEN || "";
const BLOB_TOKEN = PRIVATE_TOKEN || process.env.BLOB_READ_WRITE_TOKEN || "";
const BLOB_ACCESS = PRIVATE_TOKEN ? "private" : "public";
const HAS_BLOB = !!BLOB_TOKEN;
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

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableWriteError(e) {
  const name = e && (e.name || (e.constructor && e.constructor.name) || "");
  const msg = String((e && e.message) || "");
  return (
    name === "BlobPreconditionFailedError" ||
    /ETag mismatch|Precondition failed|already exists|conflict/i.test(msg)
  );
}

/* Read the store plus its ETag (null when it does not exist yet). */
async function readStoreWithEtag() {
  if (HAS_BLOB) {
    const { get } = await import("@vercel/blob");
    const result = await get(BLOB_PATHNAME, {
      access: BLOB_ACCESS,
      useCache: false,
      token: BLOB_TOKEN,
    });
    if (!result) return { store: null, etag: null };
    const text = await new Response(result.stream).text();
    // get() can return a weak ETag ("W/...") but put({ ifMatch }) needs the
    // strong ETag, otherwise every conditional write fails with a mismatch.
    const etag = result.blob.etag ? result.blob.etag.replace(/^W\//, "") : null;
    return { store: JSON.parse(text), etag };
  }

  try {
    const raw = await fs.readFile(STORE_PATH, "utf8");
    return { store: JSON.parse(raw), etag: null };
  } catch (e) {
    return { store: null, etag: null };
  }
}

/* Write the store. With an ETag, only overwrite if unchanged (ifMatch). */
async function writeStoreWithEtag(store, etag) {
  if (HAS_BLOB) {
    const { put } = await import("@vercel/blob");
    const opts = {
      access: BLOB_ACCESS,
      contentType: "application/json",
      addRandomSuffix: false,
      token: BLOB_TOKEN,
    };
    if (etag) {
      opts.ifMatch = etag; // implies allowOverwrite; fails on ETag mismatch
    } else {
      opts.allowOverwrite = false; // create only; fails if another request created it
    }
    await put(BLOB_PATHNAME, JSON.stringify(store), opts);
    return;
  }
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2));
}

/* Read the current store (never writes). */
async function readStore() {
  const { store } = await readStoreWithEtag();
  return store || freshStore();
}

/* Read-modify-write with retry on ETag conflict.
   mutator(store) mutates the store in place; it may return a value to send
   back. Return `false` to abort without writing. */
async function updateStore(mutator, maxAttempts = 8) {
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const { store, etag } = await readStoreWithEtag();
    const current = store || freshStore();
    const result = await mutator(current);
    if (result === false) return false;
    try {
      await writeStoreWithEtag(current, etag);
      return result === undefined ? true : result;
    } catch (e) {
      if (isRetryableWriteError(e) && attempt < maxAttempts - 1) {
        await sleep(40 + Math.floor(Math.random() * 80) * (attempt + 1));
        continue;
      }
      throw e;
    }
  }
  throw new Error("NuGene store: update failed after retries");
}

/* Plain write (used for one-off resets/scripts). */
async function writeStore(store) {
  const { etag } = await readStoreWithEtag();
  await writeStoreWithEtag(store, etag);
}

export { readStore, writeStore, updateStore, STORE_PATH, HAS_BLOB, freshStore };
