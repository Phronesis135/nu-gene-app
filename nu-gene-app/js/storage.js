/* ============================================================
   NuGene — localStorage helpers (Phase 5)
   Client-side player state only. No accounts, no personal data.
   ============================================================ */

const STORAGE_KEY = "nugene_current_set";
const SOUND_KEY = "nugene_sound_on";

/* Returns today's date in the player's local time zone (YYYY-MM-DD).
   Midnight reset uses local time per PRD P12. */
export function todayLocal() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/* Shape of the persisted current set. */
export function emptySet() {
  return {
    code: "",
    numbers: [],
    revealed: 0,
    date: todayLocal(),
    finished: false,
  };
}

/* Load the current set from localStorage. Returns emptySet if none or if
   the stored date is not today (midnight reset handled by caller). */
export function loadCurrentSet() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptySet();
    const parsed = JSON.parse(raw);
    // Validate shape minimally
    if (
      parsed &&
      Array.isArray(parsed.numbers) &&
      typeof parsed.revealed === "number"
    ) {
      return parsed;
    }
  } catch (e) {
    // Corrupt storage — treat as empty
    console.warn("NuGene: failed to read localStorage", e);
  }
  return emptySet();
}

/* Persist the current set to localStorage. */
export function saveCurrentSet(set) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(set));
  } catch (e) {
    console.warn("NuGene: failed to write localStorage", e);
  }
}

/* Clear the current set (midnight reset / new set). */
export function clearCurrentSet() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (e) {
    console.warn("NuGene: failed to clear localStorage", e);
  }
}

/* Sound preference (off by default per P13). */
export function loadSoundPref() {
  try {
    const raw = localStorage.getItem(SOUND_KEY);
    return raw === null ? false : raw === "true";
  } catch (e) {
    return false;
  }
}

export function saveSoundPref(on) {
  try {
    localStorage.setItem(SOUND_KEY, String(!!on));
  } catch (e) {
    console.warn("NuGene: failed to write sound pref", e);
  }
}
