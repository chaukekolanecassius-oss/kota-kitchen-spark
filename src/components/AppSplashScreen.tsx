import { useEffect, useState } from "react";
import { Crown } from "lucide-react";

/**
 * Animated brand splash screen shown on app launch (web + PWA + native webview).
 * White backdrop, radiating rings and an animated KOTA KINGS wordmark.
 */
const AppSplashScreen = () => {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const leaveTimer = window.setTimeout(() => setLeaving(true), 2000);
    const hideTimer = window.setTimeout(() => setVisible(false), 2600);
    return () => {
      window.clearTimeout(leaveTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[9999] flex items-center justify-center bg-background transition-all duration-500 ${
        leaving ? "opacity-0 scale-105 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Radiating rings */}
      <div className="absolute inset-0 flex items-center justify-center overflow-hidden">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="absolute rounded-full border border-kota-red/25"
            style={{
              width: "18rem",
              height: "18rem",
              animation: `splash-ripple 2.6s cubic-bezier(0.2, 0.6, 0.2, 1) ${i * 0.5}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Logo lockup */}
      <div className="relative flex flex-col items-center">
        <Crown
          className="h-9 w-9 text-kota-red"
          style={{ animation: "splash-crown 900ms cubic-bezier(0.2, 1.2, 0.4, 1) both" }}
          strokeWidth={2.5}
          fill="currentColor"
        />
        <div className="mt-1 flex flex-col items-center leading-[0.9]">
          <span
            className="text-5xl font-extrabold tracking-tight text-kota-red"
            style={{ animation: "splash-rise 700ms ease-out 150ms both" }}
          >
            KOTA
          </span>
          <span
            className="text-5xl font-extrabold tracking-tight text-foreground"
            style={{ animation: "splash-rise 700ms ease-out 300ms both" }}
          >
            KINGS
          </span>
        </div>
        <div
          className="mt-5 h-1 w-24 overflow-hidden rounded-full bg-kota-red/15"
          style={{ animation: "splash-rise 700ms ease-out 450ms both" }}
        >
          <div
            className="h-full w-1/3 rounded-full bg-kota-red"
            style={{ animation: "splash-bar 1.2s ease-in-out infinite" }}
          />
        </div>
      </div>

      <style>{`
        @keyframes splash-ripple {
          0% { transform: scale(0.35); opacity: 0.7; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes splash-crown {
          0% { transform: translateY(14px) scale(0.6) rotate(-12deg); opacity: 0; }
          100% { transform: translateY(0) scale(1) rotate(0deg); opacity: 1; }
        }
        @keyframes splash-rise {
          0% { transform: translateY(16px); opacity: 0; letter-spacing: 0.15em; }
          100% { transform: translateY(0); opacity: 1; letter-spacing: -0.01em; }
        }
        @keyframes splash-bar {
          0% { transform: translateX(-120%); }
          100% { transform: translateX(320%); }
        }
        @media (prefers-reduced-motion: reduce) {
          [aria-hidden="true"] [style*="splash-"] { animation: none !important; }
        }
      `}</style>
    </div>
  );
};

export default AppSplashScreen;
