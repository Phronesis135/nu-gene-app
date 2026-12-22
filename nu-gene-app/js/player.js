/* ============================================================
   NuGene — Player app (Phases 4, 5, 8, 9)
   Core player experience: ball reveals, codes, refresh,
   same-day resume, midnight reset, sound, offline handling.
   ============================================================ */

import { loadCurrentSet, saveCurrentSet, clearCurrentSet, emptySet, todayLocal, loadSoundPref, saveSoundPref } from "./storage.js";
import { loadWeightingData, generateSetPayload } from "./weighting.js";
import { pingSet } from "./api.js";

// ── DOM refs ──
const ballStrip = document.getElementById("ballStrip");
const balls = Array.from({ length: 5 }, (_, i) => document.getElementById(`ball-${i + 1}`));
const codeText = document.getElementById("codeText");
const copiedToast = document.getElementById("copiedToast");
const readyMessage = document.getElementById("readyMessage");
const revealAllBtn = document.getElementById("revealAllBtn");
const refreshBtn = document.getElementById("refreshBtn");
const soundToggle = document.getElementById("soundToggle");
const firstVisitPrompt = document.getElementById("firstVisitPrompt");
const connectionError = document.getElementById("connectionError");
const retryConnBtn = document.getElementById("retryConnBtn");
const refreshModal = document.getElementById("refreshModal");
const refreshConfirmBtn = document.getElementById("refreshConfirmBtn");
const refreshCancelBtn = document.getElementById("refreshCancelBtn");

// ── State ──
let state = emptySet();        // { code, numbers[], revealed, date, finished }
let soundOn = false;
let refreshCooldown = false;
let isOnline = typeof navigator !== "undefined" ? navigator.onLine : true;
let suppliedCounts = {};
let suppliedSets = [];
let builderDraws = [];

/* Load supplied data (counts + 50 past sets) and builder-added draws.
   Builder draws come from the public weighting endpoint and fold into the
   weighting for future sets (PRD B7). */
async function loadWeighting() {
  try {
    const [countsRes, setsRes, builderRes] = await Promise.all([
      fetch("data/draw-counts.json").then((r) => r.json()).catch(() => suppliedCounts),
      fetch("data/past-sets.json").then((r) => r.json()).catch(() => suppliedSets),
      fetch("api/weighting", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : builderDraws))
        .catch(() => builderDraws),
    ]);
    if (countsRes && Object.keys(countsRes).length) suppliedCounts = countsRes;
    if (Array.isArray(setsRes) && setsRes.length) suppliedSets = setsRes;
    if (Array.isArray(builderRes)) builderDraws = builderRes;
  } catch (e) {
    console.warn("NuGene: could not load weighting data", e);
  }
  loadWeightingData({ counts: suppliedCounts, sets: suppliedSets, builder: builderDraws });
}

/* ── Init ── */
async function init() {
  await loadWeighting();

  soundOn = loadSoundPref();
  updateSoundToggle();

  // Restore or start a set (Phase 5: same-day resume / midnight reset)
  const stored = loadCurrentSet();
  if (stored && stored.date === todayLocal() && stored.numbers.length === 5) {
    state = stored;
  } else {
    state = await startNewSet();
  }

  render();
  bindEvents();

  // Announce to screen reader
  announce(`NuGene ready. Tap Ball 1 to begin.`);
}

/* ── Set lifecycle ── */

/* Start a brand new set. Generate in full; numbers never change once shown. */
async function startNewSet() {
  if (refreshCooldown) return state;
  await loadWeighting(); // pick up any newly added builder draws
  const payload = generateSetPayload();
  const next = {
    code: payload.code,
    numbers: payload.numbers,
    revealed: 0,
    date: todayLocal(),
    finished: false,
  };
  state = next;
  saveCurrentSet(state);
  await pingSet("generated");
  // first-visit prompt handled by CSS/JS on first tap
  return next;
}

/* Reveal balls up to and including index n (1-based). P3, P4, P5. */
function revealUpTo(n) {
  if (state.finished) return;
  if (n < 1 || n > 5) return;
  // reveal 1..n together
  state.revealed = Math.max(state.revealed, n);
  if (state.revealed >= 5) {
    state.finished = true;
    saveCurrentSet(state);
    pingSet("finished");
    playRevealFeedback();
    announce("Your set is ready");
    setTimeout(() => {
      balls.forEach((b) => b.classList.add("pulse"));
    }, 50);
  } else {
    playRevealFeedback();
  }
  saveCurrentSet(state);
  render();
}

/* Reveal all remaining hidden balls (P6). */
function revealAll() {
  if (state.finished) return;
  state.revealed = 5;
  state.finished = true;
  saveCurrentSet(state);
  pingSet("finished");
  playRevealFeedback();
  announce("Your set is ready");
  setTimeout(() => {
    balls.forEach((b) => b.classList.add("pulse"));
  }, 50);
  render();
}

/* Full refresh. Prompt if partly revealed (P10), immediate if complete. */
function requestRefresh() {
  if (refreshCooldown) return;
  const partlyRevealed = state.revealed > 0 && !state.finished;
  if (partlyRevealed) {
    openRefreshModal();
  } else {
    doRefresh();
    setRefreshCooldown();
  }
}

function doRefresh() {
  if (refreshCooldown) return;
  startNewSet().then(render);
  balls.forEach((b) => b.classList.remove("pulse"));
  announce("New set started");
}

/* ── Rendering ── */

function render() {
  // Connection-error overlay
  if (!isOnline) {
    connectionError.classList.add("visible");
    document.body.classList.add("connection-error-dimmed");
  } else {
    connectionError.classList.remove("visible");
    document.body.classList.remove("connection-error-dimmed");
  }

  // Ball strip
  balls.forEach((ball, i) => {
    const n = i + 1;
    const revealed = n <= state.revealed;
    const number = state.numbers[i] ?? "";

    ball.classList.toggle("hidden", !revealed);
    ball.classList.toggle("revealed", revealed);
    ball.classList.toggle("pulse", state.finished && n <= state.revealed);
    ball.classList.toggle("next", !revealed && n === state.revealed + 1);
    ball.setAttribute("aria-label", `Ball ${n}, ${revealed ? `revealed: ${number}` : "not yet revealed"}`);
    ball.setAttribute("aria-pressed", String(revealed));
    ball.textContent = revealed ? number : "";
    ball.style.setProperty("--ball-bg", `var(--ball-${n})`);
    // fixed bright color per ball (P47 style guide)
    ball.style.background = revealed ? `var(--ball-${n})` : "var(--ball-dim)";
    ball.style.color = revealed ? "#0a0a0a" : "transparent";
    ball.style.borderColor = revealed ? "var(--color-text-primary)" : (n === state.revealed + 1 ? "var(--color-accent)" : "var(--ball-dim-border)");
  });

  // Code badge (P8) + completion message (P7)
  codeText.textContent = state.finished ? state.code : "----";
  readyMessage.classList.toggle("hidden", !state.finished);

  // First-visit prompt (P14): hide after first ball tapped
  // Handled via data attribute set on first reveal
  if (state.revealed > 0) {
    firstVisitPrompt.classList.add("hidden");
  }

  // Reveal-all button state
  revealAllBtn.disabled = state.finished || state.revealed === 5;
  revealAllBtn.textContent = state.finished ? "Set complete" : "Reveal all 5";

  // Refresh button cooldown visual
  refreshBtn.disabled = refreshCooldown;
}

// Announce to screen readers (Phase 8 accessibility)
function announce(message) {
  const live = document.getElementById("sr-live") || createSrLive();
  live.textContent = "";
  live.textContent = message;
}

function createSrLive() {
  const el = document.createElement("div");
  el.id = "sr-live";
  el.setAttribute("aria-live", "polite");
  el.className = "sr-only";
  document.body.appendChild(el);
  return el;
}

// ── Sound & vibration (P13) ──
function playRevealFeedback() {
  if (!soundOn) return;
  // Soft chime via Web Audio API
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch (e) {
    console.warn("NuGene: audio failed", e);
  }
  // Light vibration on phones
  if (navigator.vibrate) navigator.vibrate([40]);
}

function toggleSound() {
  soundOn = !soundOn;
  saveSoundPref(soundOn);
  updateSoundToggle();
  announce(soundOn ? "Sound on" : "Sound off");
}

function updateSoundToggle() {
  const icon = soundToggle.querySelector("span:first-child");
  const label = soundToggle.querySelector("span:last-child");
  if (soundOn) {
    soundToggle.classList.add("on");
    soundToggle.setAttribute("aria-pressed", "true");
    icon.textContent = "🔊";
    label.textContent = "Sound on";
  } else {
    soundToggle.classList.remove("on");
    soundToggle.setAttribute("aria-pressed", "false");
    icon.textContent = "🔇";
    label.textContent = "Sound off";
  }
}

// ── Code copy (P8) ──
async function copyCode() {
  if (!state.finished) return;
  const code = state.code;
  try {
    await navigator.clipboard.writeText(code);
    showCopiedToast();
  } catch (e) {
    // Fallback: select text so user can copy manually
    codeText.focus();
    document.execCommand("copy");
    showCopiedToast();
  }
}

function showCopiedToast() {
  copiedToast.classList.remove("hidden");
  setTimeout(() => copiedToast.classList.add("hidden"), 1500);
}

// ── Refresh modal (P10) ──
function openRefreshModal() {
  refreshModal.classList.add("visible");
  refreshConfirmBtn.focus();
}
function closeRefreshModal() {
  refreshModal.classList.remove("visible");
}

// ── Cooldown (P11): pause between refreshes ──
function setRefreshCooldown(ms = 1500) {
  refreshCooldown = true;
  refreshBtn.disabled = true;
  setTimeout(() => {
    refreshCooldown = false;
    refreshBtn.disabled = false;
  }, ms);
}

// ── Connection handling (P15) ──
function updateOnlineState() {
  isOnline = navigator.onLine;
  render();
  if (isOnline) announce("Connection restored");
  else announce("You appear to be offline. Balls stay visible; tap to retry when reconnected.");
}

// ── Event bindings ──
function bindEvents() {
  // Ball taps — reveal up to and including the tapped ball (P3, P5)
  balls.forEach((ball, i) => {
    ball.addEventListener("click", () => {
      // first tap dismisses first-visit prompt
      if (state.revealed === 0) {
        firstVisitPrompt.classList.add("hidden");
      }
      revealUpTo(i + 1);
    });
    ball.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        revealUpTo(i + 1);
      }
    });
  });

  // Reveal all 5 (P6)
  revealAllBtn.addEventListener("click", revealAll);

  // Refresh (P10, P11)
  refreshBtn.addEventListener("click", requestRefresh);

  // Refresh modal
  refreshConfirmBtn.addEventListener("click", () => {
    closeRefreshModal();
    doRefresh();
    setRefreshCooldown();
  });
  refreshCancelBtn.addEventListener("click", closeRefreshModal);

  // Code copy (P8)
  codeText.addEventListener("click", copyCode);
  codeText.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      copyCode();
    }
  });

  // Sound toggle (P13)
  soundToggle.addEventListener("click", toggleSound);

  // Connection retry
  retryConnBtn.addEventListener("click", () => {
    updateOnlineState();
    if (isOnline) render();
  });

  // Online/offline events
  window.addEventListener("online", updateOnlineState);
  window.addEventListener("offline", updateOnlineState);

  // Visibility change: re-check date on return (midnight reset, P12)
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      const stored = loadCurrentSet();
      if (stored && stored.date !== todayLocal()) {
        // new local day -> fresh set
        startNewSet().then(render);
      } else if (stored) {
        state = stored;
        render();
      }
    }
  });

  // Also catch the local-midnight rollover while the page stays open (P12)
  setInterval(() => {
    if (document.hidden) return;
    const stored = loadCurrentSet();
    if (stored && stored.date !== todayLocal()) {
      startNewSet().then(render);
    }
  }, 30000);
}

// ── Boot ──
init();
