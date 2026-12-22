/* ============================================================
   NuGene — Server-side builder auth helper (PRD B1)
   The builder password lives in the BUILDER_PASSWORD env var
   (never shipped to the browser). A correct password returns a
   short-lived HMAC-signed session token; every builder API
   endpoint verifies that token.
   ============================================================ */

import crypto from "node:crypto";

const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getPassword() {
  if (process.env.BUILDER_PASSWORD) return process.env.BUILDER_PASSWORD;
  // Local dev fallback only (never used on Vercel without the env var).
  return process.env.VERCEL ? "" : "nugene-builder";
}

function getSecret() {
  if (process.env.BUILDER_SESSION_SECRET) return process.env.BUILDER_SESSION_SECRET;
  return `nugene-builder-session:${getPassword()}`;
}

function sign(data) {
  return crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
}

/* Constant-time password comparison. */
function checkPassword(password) {
  const expected = getPassword();
  if (!expected) return false;
  const a = Buffer.from(String(password ?? ""), "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function issueToken(now = Date.now()) {
  const payload = Buffer.from(
    JSON.stringify({ sub: "builder", iat: now, exp: now + SESSION_TTL_MS }),
    "utf8"
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

function verifyToken(token) {
  if (!token || typeof token !== "string") return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [payload, signature] = parts;
  const expected = sign(payload);
  const a = Buffer.from(signature, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return data && data.sub === "builder" && typeof data.exp === "number" && data.exp > Date.now();
  } catch {
    return false;
  }
}

/* True when the request carries a valid, unexpired builder token. */
function authOk(req) {
  const header = (req.headers && req.headers.authorization) || "";
  const match = String(header).match(/^Bearer\s+(.+)$/i);
  return !!match && verifyToken(match[1].trim());
}

export { checkPassword, issueToken, verifyToken, authOk, SESSION_TTL_MS };
