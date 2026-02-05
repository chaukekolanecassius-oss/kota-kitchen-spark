import { ChevronLeft, MoreVertical, User, Package, LogOut, Crown, Store, Gift, Ticket, Settings } from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import CartDrawer from "@/components/CartDrawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

// ONLY this email can access vendor management
const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

interface MobileHeaderProps {
  title?: string;
  showBack?: boolean;
  showCart?: boolean;
  showMenu?: boolean;
}

const routeTitles: Record<string, string> = {
  "/": "Kota Kings",
  "/menu": "Menu",
  "/order": "Order",
  "/contact": "Contact",
  "/settings": "Settings",
  "/auth": "Sign In",
  "/orders": "My Orders",
  "/admin": "Admin Panel",
  "/vendors": "Vendors",
  "/admin/rewards": "Rewards",
  "/redeem-reward": "Redeem Reward",
  "/receipts": "Receipts",
  "/download": "Download",
  "/about": "About",
  "/terms": "Terms & Conditions",
  "/privacy": "Privacy Policy",
  "/push-notifications": "Notifications",
  "/verify-email": "Verify Email",
  "/payment-success": "Payment Success",
};

const MobileHeader = ({ 
  title, 
  showBack = true, 
  showCart = true,
  showMenu = true 
}: MobileHeaderProps) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut, isAdmin, isVendorOwner, loading } = useAuth();
  
  const canAccessVendorManagement = (user?.email ?? '').toLowerCase() === SUPER_ADMIN_EMAIL;
  const canAccessAdminPanel = (user?.email ?? '').toLowerCase() === SUPER_ADMIN_EMAIL;
  
  // Determine the title based on the current route
  const pageTitle = title || routeTitles[location.pathname] || "Kota Kings";
  
  // Check if we're on a root page (don't show back on main nav pages)
  const mainPages = ["/", "/menu", "/order", "/contact", "/settings"];
  const isMainPage = mainPages.includes(location.pathname);
  const shouldShowBack = showBack && !isMainPage;

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate("/");
    }
  };

  return (
    <header 
      className="md:hidden sticky top-0 z-[1000] bg-background border-b border-border"
      style={{ paddingTop: 'env(safe-area-inset-top)' }}
    >
      <div className="flex items-center justify-between h-14 px-4">
        {/* Left: Back button or spacer */}
        <div className="w-10 flex items-center">
          {shouldShowBack ? (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBack}
              className="h-10 w-10 rounded-full"
            >
              <ChevronLeft className="h-6 w-6" />
            </Button>
          ) : null}
        </div>

        {/* Center: Title */}
        <h1 className="text-lg font-semibold text-foreground truncate max-w-[200px]">
          {pageTitle}
        </h1>

        {/* Right: Actions */}
        <div className="flex items-center gap-1">
          {showCart && !loading && user && (
            <CartDrawer />
          )}
          
          {showMenu && !loading && user && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="h-10 w-10 rounded-full">
                  <MoreVertical className="h-5 w-5" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="min-w-[200px] z-[1001] bg-background">
                <DropdownMenuItem asChild>
                  <Link to="/orders" className="flex items-center gap-3 py-3">
                    <Package className="h-5 w-5" />
                    <span>{isAdmin ? 'Orders Management' : 'My Orders'}</span>
                  </Link>
                </DropdownMenuItem>
                {canAccessAdminPanel && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/admin" className="flex items-center gap-3 py-3">
                        <Crown className="h-5 w-5" />
                        <span>Admin Panel</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                  </>
                )}
                {canAccessVendorManagement && (
                  <>
                    <DropdownMenuItem asChild>
                      <Link to="/vendors" className="flex items-center gap-3 py-3">
                        <Store className="h-5 w-5" />
                        <span>Vendor Management</span>
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link to="/admin/rewards" className="flex items-center gap-3 py-3">
                        <Gift className="h-5 w-5" />
                        <span>Loyalty Rewards</span>
                      </Link>
                    </DropdownMenuItem>
                  </>
                )}
                {isVendorOwner && (
                  <DropdownMenuItem asChild>
                    <Link to="/redeem-reward" className="flex items-center gap-3 py-3">
                      <Ticket className="h-5 w-5" />
                      <span>Redeem Reward</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <Link to="/settings" className="flex items-center gap-3 py-3">
                    <Settings className="h-5 w-5" />
                    <span>Settings</span>
                  </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={signOut}
                  className="flex items-center gap-3 py-3 text-destructive focus:text-destructive"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Sign Out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
          
          {/* Placeholder for alignment when no menu */}
          {(!showMenu || loading || !user) && <div className="w-10" />}
        </div>
      </div>
    </header>
  );
};

export default MobileHeader;
