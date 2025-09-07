import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { Menu, X, User, LogOut, Crown } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import CartDrawer from "./CartDrawer";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";

const Navbar = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { user, signOut, isAdmin, loading } = useAuth();

  const navigation = [
    { name: "Home", href: "/" },
    { name: "Menu", href: "/menu" },
    { name: "Order", href: "/order" },
    { name: "Contact", href: "/contact" },
  ];

  return (
    <>
      <nav className="sticky top-0 z-50 bg-gradient-to-r from-kota-red to-kota-yellow backdrop-blur-sm">
        {/* Desktop Navigation */}
        <div className="hidden md:flex justify-center py-3">
          <div className="relative w-full max-w-md h-[60px]">
            <div className="absolute inset-0 bg-gradient-to-r from-kota-red to-kota-yellow backdrop-blur-sm navbar-container">
              <div className="flex flex-row justify-center items-center px-4 h-full">
                <div className="flex flex-row justify-center items-center space-x-1 lg:space-x-2 flex-1">
                  {navigation.map((item, index) => (
                    <Link
                      key={item.name}
                      to={item.href}
                      data-nav={item.name.toLowerCase()}
                      className={`px-2 lg:px-4 py-2 text-white cursor-pointer transition-all duration-100 hover:bg-white/20 relative text-sm lg:text-base min-h-[44px] flex items-center ${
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
                <div className="ml-2 flex items-center gap-2">
                  <ThemeToggle />
                  
                  {/* Desktop Auth Section */}
                  {!loading && (
                    <>
                      {user ? (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="text-white hover:bg-white/20 flex items-center gap-2 min-h-[44px]">
                              <User className="h-4 w-4" />
                              <span className="hidden lg:inline text-sm">{user.email}</span>
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {isAdmin && (
                              <>
                                <DropdownMenuItem asChild>
                                  <Link to="/admin" className="flex items-center gap-2">
                                    <Crown className="h-4 w-4" />
                                    Admin Panel
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                              </>
                            )}
                            <DropdownMenuItem onClick={signOut} className="flex items-center gap-2">
                              <LogOut className="h-4 w-4" />
                              Sign Out
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ) : (
                        <Button asChild variant="ghost" size="sm" className="text-white hover:bg-white/20 min-h-[44px]">
                          <Link to="/auth">Sign In</Link>
                        </Button>
                      )}
                    </>
                  )}
                </div>
                <div className="absolute inset-0 pointer-events-none">
                  <svg 
                    className="w-full h-full" 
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
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden flex items-center justify-between px-4 py-3">
          <h1 className="text-white font-bold text-lg">Kota Kings</h1>
          <div className="flex items-center space-x-3">
            <ThemeToggle />
            
            {/* Mobile Auth Button */}
            {!loading && user && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-white hover:bg-white/20 p-2 min-h-[44px] min-w-[44px]">
                    <User className="h-5 w-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {isAdmin && (
                    <>
                      <DropdownMenuItem asChild>
                        <Link to="/admin" className="flex items-center gap-2">
                          <Crown className="h-4 w-4" />
                          Admin Panel
                        </Link>
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                    </>
                  )}
                  <DropdownMenuItem onClick={signOut} className="flex items-center gap-2">
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
            
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-white hover:bg-white/20 p-2 min-h-[44px] min-w-[44px]"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-gradient-to-r from-kota-red to-kota-yellow border-t border-white/20">
            <div className="px-4 py-2 space-y-1">
              {navigation.map((item) => (
                <Link
                  key={item.name}
                  to={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block px-4 py-3 text-white rounded-lg transition-colors min-h-[44px] flex items-center ${
                    location.pathname === item.href 
                      ? 'bg-white/20' 
                      : 'hover:bg-white/10'
                  }`}
                >
                  {item.name}
                </Link>
              ))}
              
              {/* Mobile Auth Section */}
              {!loading && (
                <div className="border-t border-white/20 pt-2 mt-2">
                  {user ? (
                    <div className="space-y-1">
                      <div className="px-4 py-2 text-white/70 text-sm">
                        {user.email}
                      </div>
                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px]"
                        >
                          <Crown className="h-4 w-4" />
                          Admin Panel
                        </Link>
                      )}
                      <button
                        onClick={() => { signOut(); setMobileMenuOpen(false); }}
                        className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 w-full text-left min-h-[44px]"
                      >
                        <LogOut className="h-4 w-4" />
                        Sign Out
                      </button>
                    </div>
                  ) : (
                    <Link
                      to="/auth"
                      onClick={() => setMobileMenuOpen(false)}
                      className="block px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px] flex items-center"
                    >
                      Sign In
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
      
      {/* Cart positioned outside navbar on the right */}
      <div className="fixed top-3 right-3 md:top-4 md:right-4 z-50">
        <CartDrawer />
      </div>
    </>
  );
};

export default Navbar;