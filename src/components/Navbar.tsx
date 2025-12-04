import { Link, useLocation } from "react-router-dom";
import { useState } from "react";
import { Menu, X, User, LogOut, Crown, Package, Settings, Store } from "lucide-react";
import { usePWAInstalled } from "@/hooks/usePWAInstalled";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import CartDrawer from "./CartDrawer";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import AnimatedHamburger from "./AnimatedHamburger";
import { Capacitor } from "@capacitor/core";

// ONLY this email can access vendor management
const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

const Navbar = () => {
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const { user, profile, signOut, isAdmin, loading } = useAuth();
  const isInstalled = usePWAInstalled();
  const isNativeApp = Capacitor.isNativePlatform();
  
  // Check if user is the super admin for vendor management
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  const navigation = [
    { name: "Home", href: "/" },
    { name: "Menu", href: "/menu" },
    { name: "Order", href: "/order" },
    { name: "Contact", href: "/contact" },
    { name: "Settings", href: "/settings" },
  ];

  return (
    <>
      <nav className="sticky top-0 z-[1000] bg-gradient-to-r from-kota-red to-kota-yellow backdrop-blur-sm min-h-[60px] pt-[env(safe-area-inset-top)]" style={{ background: 'linear-gradient(to right, hsl(var(--kota-red)), hsl(var(--kota-yellow)))' }}>
        {/* Desktop Navigation */}
        <div className="hidden md:flex justify-center py-3">
          <div className="relative w-full max-w-md h-[60px]">
            <div className="absolute inset-0 bg-gradient-to-r from-kota-red to-kota-yellow backdrop-blur-sm navbar-container">
              <div className="flex flex-row justify-between items-center px-4 h-full">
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
                          index === 3 ? '0 34.7 6.9 10.2 6.9 76' :
                          '0 45 6 5 6 88'
                      } as React.CSSProperties}
                    >
                      {item.name}
                    </Link>
                  ))}
                </div>
                <div className="ml-2 flex items-center gap-2">
                  {/* Desktop Auth Dropdown - Only show if user is logged in */}
                  {!loading && user && (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="text-white hover:bg-white/20 px-3 py-2 min-h-[44px] flex items-center">
                          <User className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                       <DropdownMenuContent align="end" className="min-w-[200px] z-[1001] bg-background">
                        <DropdownMenuItem asChild>
                          <Link to="/orders" className="flex items-center gap-2">
                            <Package className="h-4 w-4" />
                            {isAdmin ? 'Orders Management' : 'My Orders'}
                          </Link>
                        </DropdownMenuItem>
                        {isAdmin && (
                          <>
                      <DropdownMenuItem asChild>
                              <Link to="/admin" className="flex items-center gap-2">
                                <Crown className="h-4 w-4" />
                                Admin Panel
                              </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                              <Link to="/push-notifications" className="flex items-center gap-2">
                                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                                </svg>
                                Send Notifications
                              </Link>
                            </DropdownMenuItem>
                             <DropdownMenuSeparator />
                          </>
                        )}
                        {isSuperAdmin && (
                          <DropdownMenuItem asChild>
                            <Link to="/vendors" className="flex items-center gap-2">
                              <Store className="h-4 w-4" />
                              Vendor Management
                            </Link>
                          </DropdownMenuItem>
                        )}
                        <DropdownMenuItem asChild>
                          <Link to="/settings" className="flex items-center gap-2">
                            <Settings className="h-4 w-4" />
                            Settings
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={signOut}
                          className="flex items-center gap-2 text-red-600 focus:text-red-600 focus:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" />
                          Sign Out
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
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
        <div className="md:hidden flex items-center justify-between px-3 py-2 min-h-[60px] w-full relative z-[1000]">
          {/* Hamburger Menu - ALWAYS on the left, regardless of auth status */}
          <div className="relative z-[1000] min-w-[44px] min-h-[44px] flex items-center justify-center flex-shrink-0">
            <AnimatedHamburger 
              isOpen={mobileMenuOpen}
              onToggle={() => setMobileMenuOpen(!mobileMenuOpen)}
            />
          </div>
          
          {/* Right side controls - only show when logged in */}
          {!loading && user && (
            <div className="flex items-center gap-1 flex-shrink-0 relative">
              {/* Cart in navbar for mobile */}
              <CartDrawer />
              
              {/* Mobile Auth Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="!text-white hover:bg-white/20 !bg-transparent p-2 min-h-[40px] min-w-[40px] border-0 relative z-[1000]"
                    style={{ color: 'white !important' }}
                  >
                    <User className="h-4 w-4" style={{ color: 'white !important' }} />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-background border border-border z-[1001]">
                  <DropdownMenuItem asChild>
                    <Link to="/orders" className="flex items-center gap-2">
                      <Package className="h-4 w-4" />
                      {isAdmin ? 'Orders Management' : 'My Orders'}
                    </Link>
                  </DropdownMenuItem>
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
                  {isSuperAdmin && (
                    <DropdownMenuItem asChild>
                      <Link to="/vendors" className="flex items-center gap-2">
                        <Store className="h-4 w-4" />
                        Vendor Management
                      </Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <Link to="/settings" className="flex items-center gap-2">
                      <Settings className="h-4 w-4" />
                      Settings
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={signOut}
                    className="flex items-center gap-2 text-red-600 focus:text-red-600 focus:bg-red-50"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          )}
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
              
              {/* Mobile Auth Section - Only show for logged in users */}
              {!loading && user && (
                <div className="border-t border-white/20 pt-2 mt-2">
                  <div className="space-y-1">
                    <Link
                      to="/orders"
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px]"
                    >
                      <Package className="h-4 w-4" />
                      {isAdmin ? 'Orders Management' : 'My Orders'}
                    </Link>
                    {isAdmin && (
                      <>
                      <Link
                          to="/admin"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px]"
                        >
                          <Crown className="h-4 w-4" />
                          Admin Panel
                        </Link>
                        <Link
                          to="/push-notifications"
                          onClick={() => setMobileMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px]"
                        >
                          <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                          </svg>
                          Send Notifications
                        </Link>
                      </>
                    )}
                    {isSuperAdmin && (
                      <Link
                        to="/vendors"
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-3 text-white rounded-lg hover:bg-white/10 min-h-[44px]"
                      >
                        <Store className="h-4 w-4" />
                        Vendor Management
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        signOut();
                        setMobileMenuOpen(false);
                      }}
                      className="flex items-center gap-2 px-4 py-3 text-red-300 rounded-lg hover:bg-white/10 min-h-[44px] w-full text-left"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>
      
      {/* Welcome Banner - Dismissible */}
      {!loading && user && !bannerDismissed && (
        <div className="bg-gradient-to-r from-kota-red/10 to-kota-yellow/10 border-b border-border">
          <div className="container mx-auto px-3 py-2 flex items-center justify-between">
            <div className="text-foreground text-sm font-medium">
              Welcome, {profile?.full_name || user.email?.split('@')[0]}
            </div>
            <button
              onClick={() => setBannerDismissed(true)}
              className="p-1 hover:bg-foreground/10 rounded-full transition-colors"
              aria-label="Dismiss welcome banner"
            >
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      )}
      
      {/* Cart positioned outside navbar on the right - Only on desktop */}
      {!loading && user && (
        <div className="hidden md:block fixed top-[calc(env(safe-area-inset-top)+12px)] right-4 z-[1000]">
          <CartDrawer />
        </div>
      )}
    </>
  );
};

export default Navbar;