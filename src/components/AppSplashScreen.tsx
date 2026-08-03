import { useEffect } from "react";

/**
 * Dismisses the instant brand splash rendered in index.html.
 * The markup lives in index.html so it paints immediately on launch and
 * there is never a second/duplicate splash once React mounts.
 */
const AppSplashScreen = () => {
  useEffect(() => {
    const el = document.getElementById("app-splash");
    if (!el) return;

    const leaveTimer = window.setTimeout(() => el.classList.add("ks-leaving"), 1900);
    const removeTimer = window.setTimeout(() => el.remove(), 2500);

    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(removeTimer);
    };
  }, []);

  return null;
};

export default AppSplashScreen;
