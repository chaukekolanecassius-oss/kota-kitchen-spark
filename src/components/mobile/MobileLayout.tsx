import { ReactNode } from "react";
import MobileHeader from "./MobileHeader";
import MobileBottomNav from "./MobileBottomNav";
import { useIsMobile } from "@/hooks/use-mobile";

interface MobileLayoutProps {
  children: ReactNode;
  title?: string;
  showBack?: boolean;
  showCart?: boolean;
  showMenu?: boolean;
  showBottomNav?: boolean;
}

const MobileLayout = ({ 
  children, 
  title,
  showBack = true,
  showCart = true,
  showMenu = true,
  showBottomNav = true
}: MobileLayoutProps) => {
  const isMobile = useIsMobile();

  // Only apply mobile layout on mobile devices
  if (!isMobile) {
    return <>{children}</>;
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <MobileHeader 
        title={title}
        showBack={showBack}
        showCart={showCart}
        showMenu={showMenu}
      />
      <main 
        className="flex-1 overflow-y-auto"
        style={{ 
          paddingBottom: showBottomNav ? 'calc(4rem + env(safe-area-inset-bottom))' : 'env(safe-area-inset-bottom)'
        }}
      >
        {children}
      </main>
      {showBottomNav && <MobileBottomNav />}
    </div>
  );
};

export default MobileLayout;
