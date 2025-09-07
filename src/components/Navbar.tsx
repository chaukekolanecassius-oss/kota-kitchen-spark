import { Link, useLocation } from "react-router-dom";
import CartDrawer from "./CartDrawer";
import { ThemeToggle } from "./ThemeToggle";

const Navbar = () => {
  const location = useLocation();

  const navigation = [
    { name: "Home", href: "/" },
    { name: "Menu", href: "/menu" },
    { name: "Order", href: "/order" },
    { name: "Contact", href: "/contact" },
  ];

  return (
    <>
      <nav className="sticky top-0 z-50 flex justify-center py-4 bg-kota-red/90 backdrop-blur-sm">
        <div className="relative w-[400px] h-[60px]">
          {/* Container with background */}
          <div className="absolute inset-0 bg-gradient-to-r from-kota-red to-kota-yellow backdrop-blur-sm navbar-container">
            <div className="flex flex-row justify-center items-center px-4 h-full">
              {/* Navigation items in center */}
              <div className="flex flex-row justify-center items-center space-x-2 flex-1">
                {navigation.map((item, index) => (
                  <Link
                    key={item.name}
                    to={item.href}
                    data-nav={item.name.toLowerCase()}
                    className={`px-4 py-2 text-white cursor-pointer transition-all duration-100 hover:bg-white/20 relative ${
                      location.pathname === item.href ? 'bg-white/20' : ''
                    }`}
                    style={{
                      '--hover-dash-array': 
                        index === 0 ? '0 2 8 73.3 8 10.7' :
                        index === 1 ? '0 12.6 9.5 49.3 9.5 31.6' :
                        index === 2 ? '0 24.5 8.5 27.5 8.5 55.5' :
                        '0 34.7 6.9 10.2 6.9 76'
                    } as React.CSSProperties}
                  >
                    {item.name}
                  </Link>
                ))}
              </div>

              {/* Theme Toggle */}
              <div className="ml-2">
                <ThemeToggle />
              </div>
              
              {/* Animated SVG Outline */}
              <div className="absolute inset-0 pointer-events-none">
                <svg 
                  className="w-full h-full" 
                  width={400} 
                  height={60} 
                  viewBox="0 0 400 60" 
                  xmlns="http://www.w3.org/2000/svg"
                  preserveAspectRatio="none"
                >
                  <rect 
                    className="outline-rect transition-all duration-500 ease-in-out"
                    x={1.5} 
                    y={1.5} 
                    width={397} 
                    height={57} 
                    fill="transparent" 
                    stroke="hsl(var(--kota-cream))" 
                    strokeWidth={3}
                    strokeDashoffset="5"
                    strokeDasharray="0 0 10 40 10 40"
                    pathLength={100}
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </nav>
      
      {/* Cart positioned outside navbar on the right */}
      <div className="fixed top-4 right-4 z-50">
        <CartDrawer />
      </div>
    </>
  );
};

export default Navbar;