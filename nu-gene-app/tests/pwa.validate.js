/* ============================================================
   NuGene — PWA validation
   Run: node tests/pwa.validate.js
   Verifies the manifest, install entry point, service worker and icons.
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let failures = 0;

function check(cond, msg) {
  if (!cond) {
    failures++;
    console.error("FAIL:", msg);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), "utf8");
}

function exists(rel) {
  return fs.existsSync(path.join(root, rel));
}

// Manifest
const manifestPath = "manifest.webmanifest";
check(exists(manifestPath), "manifest.webmanifest is missing");
if (exists(manifestPath)) {
  let manifest = null;
  try {
    manifest = JSON.parse(read(manifestPath));
  } catch (e) {
    failures++;
    console.error("FAIL: manifest.webmanifest is not valid JSON");
  }
  if (manifest) {
    check(manifest.short_name === "NuGene", "manifest short_name should be NuGene");
    check(manifest.start_url === "/", "manifest start_url should be /");
    check(manifest.scope === "/", "manifest scope should be /");
    check(manifest.display === "standalone", "manifest display should be standalone");
    check(manifest.theme_color === "#0a0a0a", "manifest theme_color should be #0a0a0a");
    check(manifest.background_color === "#0a0a0a", "manifest background_color should be #0a0a0a");
    check(Array.isArray(manifest.icons) && manifest.icons.length >= 2, "manifest needs icons");
    for (const icon of manifest.icons || []) {
      const rel = String(icon.src || "").replace(/^\//, "");
      check(exists(rel), `manifest icon missing: ${icon.src}`);
      check(icon.type === "image/png", `manifest icon type should be image/png: ${icon.src}`);
    }
    const sizes = new Set((manifest.icons || []).map((i) => i.sizes));
    check(sizes.has("192x192"), "manifest needs a 192x192 icon");
    check(sizes.has("512x512"), "manifest needs a 512x512 icon");
    check(
      (manifest.icons || []).some((i) => String(i.purpose || "").includes("maskable")),
      "manifest needs a maskable icon"
    );
  }
}

// HTML install entry point + PWA metadata
const html = read("index.html");
check(html.includes('rel="manifest"'), "index.html must link the manifest");
check(html.includes('id="installBtn"'), "index.html must include the top-right install button");
check(/install-btn[\s\S]*?top:\s*0;[\s\S]*?right:/.test(read("css/player.css")), "install button must be pinned top-right");
check(html.includes('id="installModal"'), "index.html must include install fallback modal");
check(html.includes('rel="apple-touch-icon"'), "index.html must include apple-touch-icon");
check(html.includes('name="theme-color"'), "index.html must include theme-color");
check(html.includes("js/pwa.js"), "index.html must load js/pwa.js");

// Service worker
check(exists("sw.js"), "sw.js is missing");
if (exists("sw.js")) {
  const sw = read("sw.js");
  check(sw.includes('addEventListener("fetch"'), "sw.js needs a fetch handler");
  check(sw.includes('addEventListener("install"'), "sw.js needs an install handler");
  check(sw.includes('addEventListener("activate"'), "sw.js needs an activate handler");
  check(sw.includes('startsWith("/api/")'), "sw.js must not cache API calls");
  check(sw.includes('startsWith("/builder")'), "sw.js must not cache the builder");
  const urls = [...sw.matchAll(/"(\/[^"]+)"/g)].map((m) => m[1]);
  for (const url of urls) {
    if (url.startsWith("//")) continue;
    const rel = url === "/" ? "index.html" : url.slice(1);
    if (rel.includes(".")) check(exists(rel), `sw.js precache target missing: ${url}`);
  }
}

// Install helper
check(exists("js/pwa.js"), "js/pwa.js is missing");
if (exists("js/pwa.js")) {
  const pwa = read("js/pwa.js");
  check(pwa.includes('navigator.serviceWorker'), "js/pwa.js must register the service worker");
  check(pwa.includes('"/sw.js"'), "js/pwa.js must register /sw.js");
  check(pwa.includes('"beforeinstallprompt"'), "js/pwa.js must handle beforeinstallprompt");
  check(pwa.includes('"appinstalled"'), "js/pwa.js must handle appinstalled");
  check(pwa.includes("Add to Home Screen"), "js/pwa.js must include iOS install instructions");
}

// Android TWA Digital Asset Links
const assetLinksPath = ".well-known/assetlinks.json";
check(exists(assetLinksPath), ".well-known/assetlinks.json is missing (required for the Android TWA APK)");
if (exists(assetLinksPath)) {
  let links = null;
  try {
    links = JSON.parse(read(assetLinksPath));
  } catch (e) {
    failures++;
    console.error("FAIL: assetlinks.json is not valid JSON");
  }
  if (links) {
    check(Array.isArray(links) && links.length > 0, "assetlinks.json must be a non-empty array");
    const target = Array.isArray(links)
      ? links.map((l) => l.target).find((t) => t && t.namespace === "android_app")
      : null;
    check(!!target, "assetlinks.json must target an android_app");
    if (target) {
      check(target.package_name === "app.nugene.twa", "assetlinks.json package_name must match the APK package");
      check(
        Array.isArray(target.sha256_cert_fingerprints) && target.sha256_cert_fingerprints.length > 0,
        "assetlinks.json must include the APK signing certificate fingerprint"
      );
      for (const fp of target.sha256_cert_fingerprints || []) {
        check(/^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(fp), `assetlinks.json fingerprint format invalid: ${fp}`);
      }
    }
    check(
      Array.isArray(links) && links.some((l) => (l.relation || []).includes("delegate_permission/common.handle_all_urls")),
      "assetlinks.json must grant delegate_permission/common.handle_all_urls"
    );
  }
}

// Vercel headers
if (exists("vercel.json")) {
  let v = null;
  try {
    v = JSON.parse(read("vercel.json"));
  } catch (e) {
    failures++;
    console.error("FAIL: vercel.json is not valid JSON");
  }
  if (v) {
    const sources = (v.headers || []).map((h) => h.source);
    check(sources.includes("/manifest.webmanifest"), "vercel.json should set manifest headers");
    check(sources.includes("/sw.js"), "vercel.json should set no-cache headers for sw.js");
    check(sources.includes("/.well-known/assetlinks.json"), "vercel.json should set headers for assetlinks.json");
  }
}

// Android TWA project: android-browser-helper calls setComponentEnabledSetting on
// ManageDataLauncherActivity during launch, so it must be declared in the manifest.
const repoRoot = path.resolve(root, "..");
const androidManifestPath = path.join(repoRoot, "android", "app", "src", "main", "AndroidManifest.xml");
const twaManifestPath = path.join(repoRoot, "android", "twa-manifest.json");
check(fs.existsSync(androidManifestPath), "android/app/src/main/AndroidManifest.xml is missing");
if (fs.existsSync(androidManifestPath)) {
  const androidManifest = fs.readFileSync(androidManifestPath, "utf8");
  check(
    androidManifest.includes("com.google.androidbrowserhelper.trusted.ManageDataLauncherActivity"),
    "AndroidManifest.xml must declare ManageDataLauncherActivity to avoid an immediate TWA launch crash"
  );
  check(
    androidManifest.includes("android.support.customtabs.trusted.MANAGE_SPACE_URL"),
    "AndroidManifest.xml must set MANAGE_SPACE_URL metadata for ManageDataLauncherActivity"
  );
}
if (fs.existsSync(twaManifestPath)) {
  let twa = null;
  try {
    twa = JSON.parse(fs.readFileSync(twaManifestPath, "utf8"));
  } catch (e) {
    failures++;
    console.error("FAIL: android/twa-manifest.json is not valid JSON");
  }
  if (twa) {
    check(twa.enableSiteSettingsShortcut !== false, "twa-manifest.json must keep enableSiteSettingsShortcut enabled");
  }
}

if (failures === 0) {
  console.log("PASS: PWA manifest, install button, service worker, icons and headers are valid.");
  process.exit(0);
} else {
  console.log(`FAILURES: ${failures}`);
  process.exit(1);
}
