/* ============================================================
   NuGene — API: auth (PRD B1)
   Verifies the builder password server-side and returns a
   short-lived signed session token for the builder endpoints.
   ============================================================ */

import { checkPassword, issueToken, SESSION_TTL_MS } from "./_auth.js";

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "POST") { res.status(405).json({ error: "Method not allowed" }); return; }

  try {
    const { password } = req.body || {};
    if (!checkPassword(password)) {
      // Slow down brute-force attempts a little.
      await new Promise((resolve) => setTimeout(resolve, 400));
      res.status(401).json({ error: "Incorrect password" });
      return;
    }
    const token = issueToken();
    res.status(200).json({ token, expiresInMs: SESSION_TTL_MS });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
