import { useEffect, useState } from "react";

export type DayPart = "morning" | "afternoon" | "evening";

const partFor = (d: Date): DayPart => {
  const h = d.getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
};

/**
 * Live time-of-day greeting. Re-evaluates every minute and whenever the app
 * regains focus, so the header updates without a refresh.
 */
export const useGreeting = () => {
  const [part, setPart] = useState<DayPart>(() => partFor(new Date()));

  useEffect(() => {
    const tick = () => setPart(partFor(new Date()));
    const id = window.setInterval(tick, 60_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
    };
  }, []);

  return {
    dayPart: part,
    greeting:
      part === "morning" ? "Good morning" : part === "afternoon" ? "Good afternoon" : "Good evening",
    /** Label for the time-sensitive promo section. */
    dealsLabel:
      part === "morning" ? "Breakfast deals" : part === "afternoon" ? "Lunch deals" : "Dinner deals",
  };
};
