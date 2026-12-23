/* ============================================================
   NuGene — PWA install + service worker helpers
   Registers the service worker and drives the top-right Install button.
   ============================================================ */

let deferredPrompt = null;
let installBtn = null;
let installModal = null;
let installInstructions = null;
let installCloseBtn = null;
let lastFocusedElement = null;

function isStandaloneMode() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: minimal-ui)").matches ||
    window.navigator.standalone === true
  );
}

function platformInstructions() {
  const ua = navigator.userAgent || "";
  const isIOS =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  if (isIOS) {
    return "On iPhone or iPad: tap the Share button (the square with an arrow), scroll down, tap “Add to Home Screen”, then tap “Add”.";
  }

  if (/Android/i.test(ua)) {
    return "On Android: open your browser menu (⋮ or ⋯), tap “Install app” or “Add to Home screen”, then confirm.";
  }

  return "In your browser: look for the install icon in the address bar, or open the browser menu and choose “Install NuGene” / “Install app”.";
}

function updateInstallButtonVisibility() {
  if (!installBtn) return;
  installBtn.hidden = isStandaloneMode();
}

function openInstallModal() {
  if (!installModal) return;
  lastFocusedElement = document.activeElement;
  if (installInstructions) {
    installInstructions.textContent = platformInstructions();
  }
  installModal.classList.add("visible");
  if (installCloseBtn) installCloseBtn.focus();
}

function closeInstallModal() {
  if (!installModal) return;
  installModal.classList.remove("visible");
  if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
    lastFocusedElement.focus();
  }
}

async function handleInstallClick() {
  if (deferredPrompt) {
    const promptEvent = deferredPrompt;
    deferredPrompt = null;
    promptEvent.prompt();
    try {
      const choice = await promptEvent.userChoice;
      if (choice && choice.outcome === "accepted") {
        if (installBtn) installBtn.hidden = true;
      }
    } catch (e) {
      console.warn("NuGene: install prompt failed", e);
    }
    return;
  }

  // iOS Safari and browsers without beforeinstallprompt: show clear steps.
  openInstallModal();
}

export function initPwa() {
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .catch((e) => console.warn("NuGene: service worker registration failed", e));
  }

  installBtn = document.getElementById("installBtn");
  installModal = document.getElementById("installModal");
  installInstructions = document.getElementById("installInstructions");
  installCloseBtn = document.getElementById("installCloseBtn");

  if (installBtn) {
    updateInstallButtonVisibility();
    installBtn.addEventListener("click", handleInstallClick);
  }

  if (installModal) {
    installModal.addEventListener("click", (event) => {
      if (event.target === installModal) closeInstallModal();
    });
  }

  if (installCloseBtn) {
    installCloseBtn.addEventListener("click", closeInstallModal);
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && installModal && installModal.classList.contains("visible")) {
      closeInstallModal();
    }
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    // Keep the browser's native install prompt ready for the top-right button.
    event.preventDefault();
    deferredPrompt = event;
    updateInstallButtonVisibility();
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    if (installBtn) installBtn.hidden = true;
    closeInstallModal();
  });

  const standaloneQuery = window.matchMedia("(display-mode: standalone)");
  if (standaloneQuery && standaloneQuery.addEventListener) {
    standaloneQuery.addEventListener("change", updateInstallButtonVisibility);
  }
}

initPwa();
