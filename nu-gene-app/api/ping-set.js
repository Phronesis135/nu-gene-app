/* ============================================================
   NuGene — API: ping-set (Phase 7)
   Anonymous daily totals: client pings when a set is generated
   or finished. No personal data stored.
   ============================================================ */

import { updateStore } from "./_store.js";

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.status(204).end();
    return;
  }
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed" });
    return;
  }

  try {
    const { event, date } = req.body || {};
    if (!event || !date) {
      res.status(400).json({ error: "event and date required" });
      return;
    }
    if (!["generated", "finished"].includes(event)) {
      res.status(400).json({ error: "invalid event" });
      return;
    }
    if (typeof date !== "string" || !DATE_RE.test(date)) {
      res.status(400).json({ error: "date must be YYYY-MM-DD" });
      return;
    }

    const totals = await updateStore((store) => {
      const day = store.totals[date] || { generated: 0, finished: 0 };
      if (event === "generated") day.generated += 1;
      if (event === "finished") day.finished += 1;
      store.totals[date] = day;
      return day;
    });

    res.status(200).json({ ok: true, date, totals });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: "server error" });
  }
}
