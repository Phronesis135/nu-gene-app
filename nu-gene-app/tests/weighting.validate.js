/* ============================================================
   NuGene — Weighting engine validation (Phase 10)
   Run: node tests/weighting.validate.js
   Verifies generateSetNumbers() produces valid, varied sets.
   ============================================================ */

import { loadWeightingData, generateSetNumbers } from "../js/weighting.js";

loadWeightingData({
  counts: { 42: 113, 35: 107, 44: 104, 48: 104, 1: 78, 22: 61 },
  sets: [
    { numbers: [3, 14, 22, 35, 48] },
    { numbers: [7, 19, 28, 41, 49] },
    { numbers: [11, 22, 30, 37, 44] },
  ],
});

let failures = 0;
const seenCodes = new Set();
const allNumbers = new Set();

function check(cond, msg) {
  if (!cond) {
    failures++;
    console.error("FAIL:", msg);
  }
}

const N = 1000;
for (let i = 0; i < N; i++) {
  const nums = generateSetNumbers();

  check(nums.length === 5, `set ${i} length ${nums.length}`);
  check(new Set(nums).size === 5, `set ${i} has repeats: ${nums.join(",")}`);
  check(nums.every((n) => Number.isInteger(n) && n >= 1 && n <= 50), `set ${i} out of range: ${nums.join(",")}`);

  // sorted ascending
  for (let j = 1; j < nums.length; j++) check(nums[j] > nums[j - 1], `set ${i} not sorted`);

  // spread: low + high + odd + even
  const low = nums.some((n) => n <= 25);
  const high = nums.some((n) => n >= 26);
  const odd = nums.some((n) => n % 2 === 1);
  const even = nums.some((n) => n % 2 === 0);
  check(low && high, `set ${i} missing low/high: ${nums.join(",")}`);
  check(odd && even, `set ${i} missing odd/even: ${nums.join(",")}`);

  nums.forEach((n) => allNumbers.add(n));
}

// Variety: across 1000 sets we should see many different numbers
check(allNumbers.size > 20, `only ${allNumbers.size} distinct numbers seen across 1000 sets`);

// All 50 numbers should be possible over many samples
let all50 = true;
for (let n = 1; n <= 50; n++) {
  let seen = false;
  for (let i = 0; i < 2000 && !seen; i++) {
    if (generateSetNumbers().includes(n)) seen = true;
  }
  if (!seen) { all50 = false; console.error("FAIL: number", n, "never appeared"); }
}
check(all50, "not all numbers 1-50 appeared");

if (failures === 0 && all50) {
  console.log(`PASS: ${N} sets generated — all valid, varied, full range 1-50 reachable.`);
  process.exit(0);
} else {
  console.log(`FAILURES: ${failures}`);
  process.exit(1);
}
