/* ============================================================
   GitHub Actions helper: obtain a short-lived Vercel access token
   for the production deploy workflow.

   Vercel CLI OAuth refresh tokens rotate on every use, so the latest
   refresh token is kept in the project's private Vercel Blob store
   (key: ci/vercel-oauth.json). Each run reads it, refreshes it, writes
   the rotated token back, and exposes only the short-lived access
   token as a masked step output for `vercel deploy`.
   ============================================================ */

import fs from "node:fs";
import { get, put } from "@vercel/blob";

const STATE_KEY = "ci/vercel-oauth.json";
const TOKEN_ENDPOINT = "https://api.vercel.com/login/oauth/token";
const CLIENT_ID = "cl_HYyOPBNtFMfHhaUn9L4QPfTZz6TP47bp";

const blobToken = process.env.VERCEL_CI_BLOB_TOKEN;
if (!blobToken) throw new Error("VERCEL_CI_BLOB_TOKEN is not set");

async function readStoredRefreshToken() {
  const res = await get(STATE_KEY, {
    access: "private",
    useCache: false,
    token: blobToken,
  });
  if (!res) return null;
  const text = await new Response(res.stream).text();
  const data = JSON.parse(text);
  return data && typeof data.refreshToken === "string" ? data.refreshToken : null;
}

async function writeStoredRefreshToken(refreshToken) {
  await put(
    STATE_KEY,
    JSON.stringify({ refreshToken, updatedAt: new Date().toISOString() }),
    {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      token: blobToken,
    }
  );
}

const refreshToken =
  (await readStoredRefreshToken()) || process.env.VERCEL_REFRESH_TOKEN;
if (!refreshToken) {
  throw new Error("No Vercel refresh token found in Blob or VERCEL_REFRESH_TOKEN");
}

const form = new URLSearchParams({
  client_id: CLIENT_ID,
  grant_type: "refresh_token",
  refresh_token: refreshToken,
});
const response = await fetch(TOKEN_ENDPOINT, {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: form,
});
const body = await response.json().catch(() => ({}));
if (!response.ok || !body.access_token) {
  throw new Error(
    `Vercel token refresh failed (${response.status}): ${
      body.error_description || body.error || "unknown error"
    }`
  );
}

// Persist the rotated refresh token first so the workflow can rerun.
const nextRefreshToken = body.refresh_token || refreshToken;
let saved = false;
for (let attempt = 1; attempt <= 3 && !saved; attempt++) {
  try {
    await writeStoredRefreshToken(nextRefreshToken);
    saved = true;
  } catch (e) {
    if (attempt === 3) throw e;
    await new Promise((r) => setTimeout(r, 500 * attempt));
  }
}

if (process.env.GITHUB_OUTPUT) {
  console.log(`::add-mask::${body.access_token}`);
  fs.appendFileSync(process.env.GITHUB_OUTPUT, `token=${body.access_token}\n`);
  console.log("Vercel access token refreshed for CI deploy.");
} else {
  throw new Error("GITHUB_OUTPUT is not set; refusing to print the token");
}
