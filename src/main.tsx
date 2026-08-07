import React from "react";
import { createRoot } from "react-dom/client";
import { Capacitor } from "@capacitor/core";
import { StatusBar, Style } from "@capacitor/status-bar";
import App from "./App.tsx";
import "./index.css";

if (Capacitor.isNativePlatform()) {
  void StatusBar.setOverlaysWebView({ overlay: true });
  void StatusBar.setBackgroundColor({ color: "#0f9b63" });
  void StatusBar.setStyle({ style: Style.Dark });
  // Fully immersive: hide the clock/battery/signal indicators
  void StatusBar.hide();
}


// Register service worker (push + offline fallback) and keep it fresh.
// Skipped inside the native Capacitor shell: files are already local there and
// a SW cache would only serve stale bundles after an app update.
if (!Capacitor.isNativePlatform() && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' })
    .then((registration) => {
      // Check for a new deploy right away and whenever the tab regains focus
      void registration.update();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') void registration.update();
      });
      setInterval(() => void registration.update(), 60 * 60 * 1000);
    })
    .catch((error) => {
      console.error('Service Worker registration failed:', error);
    });
}

// If a stale cached chunk fails to load after a new deploy, recover automatically
const handleChunkError = (message: string) => {
  if (!/dynamically imported module|Importing a module script failed|ChunkLoadError/i.test(message)) return;
  const key = 'kk-chunk-reload';
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  void (async () => {
    if ('caches' in window) {
      const keys = await caches.keys();
      await Promise.all(keys.map((k) => caches.delete(k)));
    }
    window.location.reload();
  })();
};

window.addEventListener('error', (e) => handleChunkError(String(e.message || '')));
window.addEventListener('unhandledrejection', (e) =>
  handleChunkError(String((e.reason && (e.reason.message || e.reason)) || ''))
);


// Disable context menu, copy, paste, cut on mobile
const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
if (isMobile) {
  document.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('copy', (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault();
    }
  });
  document.addEventListener('cut', (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault();
    }
  });
  document.addEventListener('selectstart', (e) => {
    if (!(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      e.preventDefault();
    }
  });
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
