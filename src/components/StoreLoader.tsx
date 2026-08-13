import { memo, useEffect, useRef, useState } from "react";
import "./StoreLoader.css";

interface StoreLoaderProps {
  /** Flip to true once data + first-screen images are ready. */
  done: boolean;
  label?: string;
  subLabel?: string;
}

/**
 * Full-screen Kota Kings branded loader.
 * Covers the destination page while its data and critical images decode,
 * then fades out smoothly. If everything was already cached (resolved in
 * under ~150ms) it disappears instantly so there is no flash of chrome.
 */
const StoreLoader = memo(({ done, label = "Opening your store…", subLabel = "Kota Kings SA" }: StoreLoaderProps) => {
  const mountedAt = useRef(Date.now());
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (!done) return;
    if (Date.now() - mountedAt.current < 150) {
      setGone(true);
      return;
    }
    setLeaving(true);
    const t = window.setTimeout(() => setGone(true), 340);
    return () => window.clearTimeout(t);
  }, [done]);

  if (gone) return null;

  return (
    <div className={`ks-loader${leaving ? " ks-loader--out" : ""}`} role="status" aria-live="polite">
      <div className="ks-loader__stage">
        <span className="ks-loader__ring" />
        <span className="ks-loader__ring ks-loader__ring--delay" />
        <svg className="ks-loader__crown" viewBox="0 0 64 48" fill="none" aria-hidden="true">
          <path
            d="M4 14l12 10L32 4l16 20 12-10-6 32H10L4 14z"
            fill="#fff"
            stroke="#fff"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="12" y="40" width="40" height="5" rx="2.5" fill="#fff" />
        </svg>
        <span className="ks-loader__item ks-loader__item--a" aria-hidden="true">🥪</span>
        <span className="ks-loader__item ks-loader__item--b" aria-hidden="true">🥤</span>
      </div>
      <div className="ks-loader__bar">
        <span />
      </div>
      <p className="ks-loader__text">{label}</p>
      <p className="ks-loader__sub">{subLabel}</p>
    </div>
  );
});

StoreLoader.displayName = "StoreLoader";

export default StoreLoader;
