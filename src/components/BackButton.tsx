import { ArrowLeft } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * Floating back button shown on every non-tab (detail) page.
 * Positioned below the device status bar so it is never covered.
 */
const BackButton = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const goBack = () => {
    if (window.history.length > 1) navigate(-1);
    else navigate("/");
  };

  return (
    <button
      type="button"
      onClick={goBack}
      aria-label="Go back"
      key={location.pathname}
      className="fixed left-3 z-[1200] grid h-11 w-11 place-items-center rounded-full border border-border bg-card/95 text-foreground shadow-lg backdrop-blur transition-transform active:scale-95"
      style={{ top: "calc(env(safe-area-inset-top, 0px) + 12px)" }}
    >
      <ArrowLeft className="h-5 w-5" />
    </button>
  );
};

export default BackButton;
