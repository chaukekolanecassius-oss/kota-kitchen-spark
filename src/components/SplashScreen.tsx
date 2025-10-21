import { useEffect, useState } from "react";
import SplashLoader from "./SplashLoader";
import "./SplashScreen.css";

const SplashScreen = () => {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  if (!isVisible) return null;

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
