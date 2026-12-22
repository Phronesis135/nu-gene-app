/* Unit checks for draw date parsing / sorting (js/dates.js). */
import { parseDrawDateMs, sortDrawsNewestFirst } from "../js/dates.js";

let failures = 0;
function check(cond, label) {
  if (cond) console.log("PASS:", label);
  else { failures++; console.log("FAIL:", label); }
}

check(parseDrawDateMs("2026-12-25") === Date.UTC(2026, 11, 25), "ISO date parsed");
check(parseDrawDateMs("31-Jul-26") === Date.UTC(2026, 6, 31), "DD-Mon-YY date parsed");
check(parseDrawDateMs("30-Oct-26") === Date.UTC(2026, 9, 30), "30-Oct-26 parsed");
check(parseDrawDateMs("31-Jul-2026") === Date.UTC(2026, 6, 31), "DD-Mon-YYYY parsed");
check(parseDrawDateMs("25/12/2026") === Date.UTC(2026, 11, 25), "DD/MM/YYYY parsed");
check(parseDrawDateMs("not a date") === -Infinity, "invalid date -> -Infinity");
check(parseDrawDateMs("") === -Infinity, "empty date -> -Infinity");

const sorted = sortDrawsNewestFirst([
  { id: "a", date: "31-Jul-26", createdAt: "2026-12-21T12:00:00Z" },
  { id: "b", date: "2026-12-25", createdAt: "2026-12-21T12:01:00Z" },
  { id: "c", date: "30-Oct-26", createdAt: "2026-12-21T12:02:00Z" },
  { id: "d", date: "2026-12-24", createdAt: "2026-12-21T12:03:00Z" },
  { id: "e", date: "garbage", createdAt: "2026-12-21T12:04:00Z" },
]);
check(sorted.map((d) => d.id).join(",") === "b,d,c,a,e", `mixed date formats sorted newest first (${sorted.map((d) => d.id).join(",")})`);
check(sortDrawsNewestFirst(null).length === 0, "null list handled");

console.log(failures === 0 ? "\nALL DATE CHECKS PASSED" : `\n${failures} DATE CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
