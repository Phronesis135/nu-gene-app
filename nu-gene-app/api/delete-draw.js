/* ============================================================
   NuGene — API: delete-draw (Phase 6, B6)
   ============================================================ */

import { updateStore } from "./_store.js";

function authOk(req) {
  const auth = req.headers.authorization || "";
  return auth === "Bearer builder-session";
}

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "DELETE, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Authorization");

  if (req.method === "OPTIONS") { res.status(204).end(); return; }
  if (req.method !== "DELETE") { res.status(405).json({ error: "Method not allowed" }); return; }
  if (!authOk(req)) { res.status(401).json({ error: "Unauthorized" }); return; }

  try {
    const id = req.query && req.query.id;
    if (!id) { res.status(400).json({ error: "id required" }); return; }

    const outcome = await updateStore((store) => {
      const before = (store.draws || []).length;
      store.draws = (store.draws || []).filter((d) => d.id !== id);
      if (store.draws.length === before) return false;
      return { ok: true, id };
    });

    if (outcome === false) {
      res.status(404).json({ error: "draw not found" });
      return;
    }
    res.status(200).json(outcome);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
