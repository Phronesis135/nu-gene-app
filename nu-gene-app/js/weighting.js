/* ============================================================
   NuGene — Weighting Engine (Phase 3)
   Builds a set of 5 unique numbers (1-50) weighted toward
   frequently drawn numbers, while preserving variety:
     - every number 1-50 can still appear
     - mix of low/high and odd/even (mirrors past winning sets)
     - no repeats within a set
     - each refresh feels different
   ============================================================ */

/* Raw draw counts keyed by number -> count.
   Shape: { 42: 113, 35: 107, 44: 104, ... } (supplied data) */
let drawCounts = {};
/* Past winning sets (50 sets) used for spread seeding. */
let pastSets = [];
/* Builder-added draws fold into counts. */
let builderDraws = [];

/* Load the supplied data. Call this once at startup with JSON objects. */
export function loadWeightingData({ counts = {}, sets = [], builder = [] } = {}) {
  drawCounts = { ...counts };
  pastSets = sets || [];
  builderDraws = builder || [];
}

/* Return base counts with builder-added draws folded in (P9, B7).
   Computed fresh each time so repeated generation never double-counts. */
function mergedCounts() {
  const merged = { ...drawCounts };
  for (const draw of builderDraws) {
    for (const n of draw.numbers) {
      merged[n] = (merged[n] || 0) + 1;
    }
  }
  return merged;
}

/* Normalize counts into weights. Numbers never drawn get a small base weight
   so every number 1-50 remains possible (P9). */
function buildWeights() {
  const counts = mergedCounts();
  const weights = {};
  const allNumbers = Array.from({ length: 50 }, (_, i) => i + 1);
  const maxCount = Math.max(...Object.values(counts), 1);

  for (const n of allNumbers) {
    const count = counts[n] || 0;
    // Weight in [0.2, 1.2]: never-drawn numbers still possible; frequent numbers favored
    weights[n] = 0.2 + (count / maxCount);
  }
  return weights;
}

/* Weighted random pick without replacement. */
function weightedPick(weights, available) {
  const total = available.reduce((sum, n) => sum + weights[n], 0);
  let r = Math.random() * total;
  for (const n of available) {
    r -= weights[n];
    if (r <= 0) return n;
  }
  return available[available.length - 1];
}

/* Check spread constraints mirroring past winning sets:
   - at least one low (1-25) and one high (26-50)
   - at least one odd and one even */
function passesSpread(nums) {
  const low = nums.some((n) => n <= 25);
  const high = nums.some((n) => n >= 26);
  const odd = nums.some((n) => n % 2 === 1);
  const even = nums.some((n) => n % 2 === 0);
  return low && high && odd && even;
}

/* Occasional seeding from a random past set to preserve real-draw "feel". */
function seedFromPastSet(rng) {
  if (pastSets.length === 0) return null;
  const set = pastSets[Math.floor(Math.random() * pastSets.length)];
  return set.numbers[Math.floor(Math.random() * 5)];
}

/* Generate a full set of 5 numbers in order (Ball 1..5).
   Created in full at set start — numbers never change once shown. */
export function generateSetNumbers() {
  const weights = buildWeights();
  const nums = [];
  const available = Array.from({ length: 50 }, (_, i) => i + 1);

  const MAX_ATTEMPTS = 50;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    nums.length = 0;
    const remaining = available.slice();

    // 5 picks without replacement
    for (let i = 0; i < 5; i++) {
      const pick = weightedPick(weights, remaining);
      nums.push(pick);
      const idx = remaining.indexOf(pick);
      remaining.splice(idx, 1);
    }

    // Sort ascending so Ball 1 is lowest, etc. (clean, readable set)
    nums.sort((a, b) => a - b);

    // Occasionally swap in a past-set number for realism
    if (Math.random() < 0.25 && pastSets.length > 0) {
      const seed = seedFromPastSet();
      if (seed && !nums.includes(seed)) {
        nums[Math.floor(Math.random() * 5)] = seed;
        nums.sort((a, b) => a - b);
      }
    }

    if (passesSpread(nums)) return nums;
  }

  // Fallback: return best-effort unique numbers even if spread not perfect
  if (nums.length === 5 && new Set(nums).size === 5) return nums;

  // Last resort: uniform random 5 unique numbers
  const fallback = [];
  const pool = Array.from({ length: 50 }, (_, i) => i + 1);
  for (let i = 0; i < 5; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    fallback.push(pool.splice(idx, 1)[0]);
  }
  return fallback.sort((a, b) => a - b);
}

/* Generate a short unique code: 3 or 4 uppercase letters (P8). */
export function generateSetCode() {
  const len = Math.random() < 0.5 ? 3 : 4;
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // omit confusing chars
  let code = "";
  for (let i = 0; i < len; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/* Public: generate a complete set payload { code, numbers[] }. */
export function generateSetPayload() {
  return {
    code: generateSetCode(),
    numbers: generateSetNumbers(),
  };
}

/* For testing: expose internals. */
export function __testingOnly() {
  return { drawCounts, pastSets, builderDraws, buildWeights, passesSpread };
}
