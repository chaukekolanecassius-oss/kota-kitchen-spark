import { useEffect } from "react";
import { useLocation } from "react-router-dom";

export const ACTIVITY_KEY = "kota-last-activity-v1";

export interface TrackedActivity {
  path: string;
  label: string;
  at: number;
  scrollY?: number;
}

const LABELS: Array<{ match: RegExp; label: string }> = [
  { match: /^\/menu/, label: "Browsing the menu" },
  { match: /^\/order/, label: "Your checkout" },
  { match: /^\/receipts/, label: "Your orders" },
  { match: /^\/vendor\/[^/]+\/menu/, label: "A store's menu" },
  { match: /^\/vendor\/[^/]+\/contact/, label: "A store's contact page" },
  { match: /^\/register-business/, label: "Your business application" },
  { match: /^\/application-status/, label: "Your application status" },
  { match: /^\/vendors/, label: "Store management" },
  { match: /^\/orders/, label: "Order management" },
  { match: /^\/admin\/rewards/, label: "Loyalty rewards" },
  { match: /^\/redeem-reward/, label: "Reward redemption" },
  { match: /^\/settings/, label: "Your settings" },
  { match: /^\/contact/, label: "Contact page" },
  { match: /^\/about/, label: "About page" },
];

// Routes that should never be offered as a "continue where you left off" target
const IGNORED = [/^\/$/, /^\/auth/, /^\/verify-email/, /^\/payment-success/, /^\/download/];

export const labelForPath = (path: string) =>
  LABELS.find((l) => l.match.test(path))?.label ?? "Where you left off";

export const readLastActivity = (): TrackedActivity | null => {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TrackedActivity;
    if (!parsed?.path || IGNORED.some((r) => r.test(parsed.path))) return null;
    // Ignore anything older than 7 days
    if (Date.now() - (parsed.at || 0) > 7 * 24 * 60 * 60 * 1000) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const clearLastActivity = () => {
  try {
    localStorage.removeItem(ACTIVITY_KEY);
  } catch {
    /* ignore */
  }
};

const write = (path: string, scrollY: number) => {
  if (IGNORED.some((r) => r.test(path))) return;
  try {
    localStorage.setItem(
      ACTIVITY_KEY,
      JSON.stringify({ path, label: labelForPath(path), at: Date.now(), scrollY } as TrackedActivity)
    );
  } catch {
    /* ignore */
  }
};

/**
 * Monitors navigation + app exit so the home screen can offer to resume
 * exactly where the user stopped.
 */
export const useActivityTracker = () => {
  const location = useLocation();
  const path = location.pathname + location.search;

  useEffect(() => {
    write(path, 0);

    const save = () => write(path, window.scrollY);
    const onVisibility = () => {
      if (document.visibilityState === "hidden") save();
    };

    window.addEventListener("pagehide", save);
    window.addEventListener("beforeunload", save);
    document.addEventListener("visibilitychange", onVisibility);
    const interval = window.setInterval(save, 15000);

    return () => {
      save();
      window.removeEventListener("pagehide", save);
      window.removeEventListener("beforeunload", save);
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(interval);
    };
  }, [path]);
};

export const ActivityTracker = () => {
  useActivityTracker();
  return null;
};
