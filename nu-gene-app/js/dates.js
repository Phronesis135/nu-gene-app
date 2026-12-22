/* ============================================================
   NuGene — Draw date parsing/sorting helpers
   Draw dates can arrive as ISO (YYYY-MM-DD) from the date picker
   or as DD-Mon-YY (e.g. 31-Jul-26) from uploaded spreadsheets.
   ============================================================ */

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};

/* Parse a draw date string into a UTC timestamp (ms). Returns -Infinity
   when the date cannot be understood so unknown dates sort last. */
export function parseDrawDateMs(value) {
  if (!value || typeof value !== "string") return -Infinity;
  const s = value.trim();
  if (!s) return -Infinity;

  // ISO: YYYY-MM-DD (also YYYY/MM/DD)
  let m = s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (m) {
    const ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return Number.isFinite(ms) ? ms : -Infinity;
  }

  // DD-Mon-YY or DD-Mon-YYYY, e.g. 31-Jul-26
  m = s.match(/^(\d{1,2})[-/\s]([A-Za-z]{3,})[-/\s](\d{2,4})$/);
  if (m) {
    const month = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (month === undefined) return -Infinity;
    let year = +m[3];
    if (m[3].length === 2) year += year >= 70 ? 1900 : 2000;
    const ms = Date.UTC(year, month, +m[1]);
    return Number.isFinite(ms) ? ms : -Infinity;
  }

  // DD/MM/YYYY or MM/DD/YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) {
    let day = +m[1];
    let month = +m[2];
    if (month > 12 && day <= 12) {
      [day, month] = [month, day];
    }
    const ms = Date.UTC(+m[3], month - 1, day);
    return Number.isFinite(ms) ? ms : -Infinity;
  }

  // Fallback: let the runtime try.
  const t = Date.parse(s);
  return Number.isFinite(t) ? t : -Infinity;
}

/* Return a new array sorted newest draw date first; ties go to the most
   recently added record. Unknown dates sort last. */
export function sortDrawsNewestFirst(list) {
  return [...(list || [])].sort((a, b) => {
    const ta = parseDrawDateMs(a && a.date);
    const tb = parseDrawDateMs(b && b.date);
    if (tb !== ta) return tb - ta;
    return new Date((b && b.createdAt) || 0) - new Date((a && a.createdAt) || 0);
  });
}
