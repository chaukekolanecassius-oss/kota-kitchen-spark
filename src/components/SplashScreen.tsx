import { useEffect, useState } from "react";
import SplashLoader from "./SplashLoader";
import "./SplashScreen.css";

const SplashScreen = () => {
  const [isVisible, setIsVisible] = useState(true);
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    // Check if app is running in standalone mode (PWA/installed app)
    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
                      (window.navigator as any).standalone ||
                      document.referrer.includes('android-app://');
    
    setIsStandalone(standalone);

    if (standalone) {
      // Hide splash when the app is fully loaded
      const handleLoad = () => {
        // Add a small delay to ensure everything is rendered
        setTimeout(() => {
          setIsVisible(false);
        }, 500);
      };

      if (document.readyState === 'complete') {
        handleLoad();
      } else {
        window.addEventListener('load', handleLoad);
        return () => window.removeEventListener('load', handleLoad);
      }
    } else {
      // If not in standalone mode, don't show splash at all
      setIsVisible(false);
    }
  }, []);

  if (!isVisible || !isStandalone) return null;

  return (
    <div className="splash-screen">
      <div className="splash-content">
        <img 
          src="/splash-screen.png" 
          alt="Kota Kings" 
          className="splash-icon"
        />
        <SplashLoader />
      </div>
    </div>
  );
};

export default SplashScreen;
