import React, { Suspense, lazy, memo } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route, useLocation } from "react-router-dom";
import Navbar from "./components/Navbar";
import { AccountStatusBlocker } from "./components/AccountStatusBlocker";
import MobileTabBar from "./components/MobileTabBar";


// Lazy load pages for code splitting
const Index = lazy(() => import("./pages/Index"));
const Menu = lazy(() => import("./pages/Menu"));
const Order = lazy(() => import("./pages/Order"));
const Contact = lazy(() => import("./pages/Contact"));
const Download = lazy(() => import("./pages/Download"));
const Auth = lazy(() => import("./pages/Auth"));
const Admin = lazy(() => import("./pages/Admin"));
const OrdersManagement = lazy(() => import("./pages/OrdersManagement"));
const ReceiptHistory = lazy(() => import("./pages/ReceiptHistory"));
const Settings = lazy(() => import("./pages/Settings"));
const PushNotifications = lazy(() => import("./pages/PushNotifications"));
const TermsAndConditions = lazy(() => import("./pages/TermsAndConditions"));
const PrivacyPolicy = lazy(() => import("./pages/PrivacyPolicy"));
const About = lazy(() => import("./pages/About"));
const VendorManagement = lazy(() => import("./pages/VendorManagement"));
const VendorMenu = lazy(() => import("./pages/VendorMenu"));
const VendorContact = lazy(() => import("./pages/VendorContact"));
const VendorMessages = lazy(() => import("./pages/VendorMessages"));
const NotFound = lazy(() => import("./pages/NotFound"));
const VerifyEmail = lazy(() => import("./pages/VerifyEmail"));
const PaymentSuccess = lazy(() => import("./pages/PaymentSuccess"));
const AdminRewards = lazy(() => import("./pages/AdminRewards"));
const RedeemReward = lazy(() => import("./pages/RedeemReward"));
const RegisterBusiness = lazy(() => import("./pages/RegisterBusiness"));
const ApplicationStatus = lazy(() => import("./pages/ApplicationStatus"));
const VendorDashboard = lazy(() => import("./pages/VendorDashboard"));

// Lazy load non-critical components
const PWAInstallPrompt = lazy(() => import("./components/PWAInstallPrompt").then(m => ({ default: m.PWAInstallPrompt })));
const AutoPushNotifications = lazy(() => import("./components/AutoPushNotifications").then(m => ({ default: m.AutoPushNotifications })));
const OneSignalInit = lazy(() => import("./components/OneSignalInit").then(m => ({ default: m.OneSignalInit })));
// AppUpdatePrompt moved to Settings page
// Rufus disabled for now - uncomment when ready to re-enable
// const RufusVoiceAgent = lazy(() => import("./components/RufusVoiceAgent").then(m => ({ default: m.RufusVoiceAgent })));

import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./components/ThemeProvider";
import { AuthProvider } from "./hooks/useAuth";
import { MaintenanceBlocker } from "./components/MaintenanceBlocker";
import Loader from "./components/Loader";
import AppSplashScreen from "./components/AppSplashScreen";


// Optimized QueryClient with better caching
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      gcTime: 1000 * 60 * 30, // 30 minutes
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Memoized loader for better performance
const PageLoader = memo(() => (
  <div className="flex items-center justify-center min-h-[50vh]">
    <Loader />
  </div>
));
PageLoader.displayName = 'PageLoader';

const AppLayout = () => {
  const { pathname } = useLocation();
  const hideTabBar = pathname === "/order";

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className={`flex-1 ${hideTabBar ? "" : "pb-32 md:pb-0"}`}>
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/menu" element={<Menu />} />
            <Route path="/order" element={<Order />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/download" element={<Download />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/admin" element={<Admin />} />
            <Route path="/orders" element={<OrdersManagement />} />
            <Route path="/receipts" element={<ReceiptHistory />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/push-notifications" element={<PushNotifications />} />
            <Route path="/terms" element={<TermsAndConditions />} />
            <Route path="/privacy" element={<PrivacyPolicy />} />
            <Route path="/about" element={<About />} />
            <Route path="/vendors" element={<VendorManagement />} />
            <Route path="/vendor/:slug/menu" element={<VendorMenu />} />
            <Route path="/vendor/:slug/contact" element={<VendorContact />} />
            <Route path="/vendor/messages" element={<VendorMessages />} />
            <Route path="/payment-success" element={<PaymentSuccess />} />
            <Route path="/admin/rewards" element={<AdminRewards />} />
            <Route path="/redeem-reward" element={<RedeemReward />} />
            <Route path="/register-business" element={<RegisterBusiness />} />
            <Route path="/application-status" element={<ApplicationStatus />} />
            <Route path="/vendor-dashboard" element={<VendorDashboard />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      {!hideTabBar && <MobileTabBar />}
    </div>
  );
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider defaultTheme="light" storageKey="kota-theme">
        <AppSplashScreen />

        <AuthProvider>
          <CartProvider>
            {/* Defer non-critical components - outside router */}
            <Suspense fallback={null}>
              <PWAInstallPrompt />
              <AutoPushNotifications />
              <OneSignalInit />
            </Suspense>
            <Toaster />
            <Sonner />
            <HashRouter>
              <MaintenanceBlocker>
              <AccountStatusBlocker>
                {/* Rufus disabled for now - uncomment when ready to re-enable */}
                {/* <Suspense fallback={null}>
                  <RufusVoiceAgent />
                </Suspense> */}
                <div className="flex flex-col min-h-screen">
                  <Navbar />
                  <main className="flex-1 pb-32 md:pb-0">

                    <Suspense fallback={<PageLoader />}>
                      <Routes>
                        <Route path="/" element={<Index />} />
                        <Route path="/menu" element={<Menu />} />
                        <Route path="/order" element={<Order />} />
                        <Route path="/contact" element={<Contact />} />
                        <Route path="/download" element={<Download />} />
                        <Route path="/auth" element={<Auth />} />
                        <Route path="/verify-email" element={<VerifyEmail />} />
                        <Route path="/admin" element={<Admin />} />
                        <Route path="/orders" element={<OrdersManagement />} />
                        <Route path="/receipts" element={<ReceiptHistory />} />
                        <Route path="/settings" element={<Settings />} />
                        <Route path="/push-notifications" element={<PushNotifications />} />
                        <Route path="/terms" element={<TermsAndConditions />} />
                        <Route path="/privacy" element={<PrivacyPolicy />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/vendors" element={<VendorManagement />} />
                        <Route path="/vendor/:slug/menu" element={<VendorMenu />} />
                        <Route path="/vendor/:slug/contact" element={<VendorContact />} />
                        <Route path="/vendor/messages" element={<VendorMessages />} />
                        <Route path="/payment-success" element={<PaymentSuccess />} />
                        <Route path="/admin/rewards" element={<AdminRewards />} />
                        <Route path="/redeem-reward" element={<RedeemReward />} />
                        <Route path="/register-business" element={<RegisterBusiness />} />
                        <Route path="/application-status" element={<ApplicationStatus />} />
                        <Route path="/vendor-dashboard" element={<VendorDashboard />} />
                        {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                        <Route path="*" element={<NotFound />} />
                      </Routes>
                    </Suspense>
                  </main>
                  <MobileTabBar />
                </div>

              </AccountStatusBlocker>
              </MaintenanceBlocker>
            </HashRouter>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
