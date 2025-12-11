import React, { Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";

// Lazy load pages for code splitting
const Index = React.lazy(() => import("./pages/Index"));
const Menu = React.lazy(() => import("./pages/Menu"));
const Order = React.lazy(() => import("./pages/Order"));
const Contact = React.lazy(() => import("./pages/Contact"));
const Download = React.lazy(() => import("./pages/Download"));
const Auth = React.lazy(() => import("./pages/Auth"));
const Admin = React.lazy(() => import("./pages/Admin"));
const OrdersManagement = React.lazy(() => import("./pages/OrdersManagement"));
const ReceiptHistory = React.lazy(() => import("./pages/ReceiptHistory"));
const Settings = React.lazy(() => import("./pages/Settings"));
const PushNotifications = React.lazy(() => import("./pages/PushNotifications"));
const TermsAndConditions = React.lazy(() => import("./pages/TermsAndConditions"));
const PrivacyPolicy = React.lazy(() => import("./pages/PrivacyPolicy"));
const About = React.lazy(() => import("./pages/About"));
const VendorManagement = React.lazy(() => import("./pages/VendorManagement"));
const VendorMenu = React.lazy(() => import("./pages/VendorMenu"));
const VendorContact = React.lazy(() => import("./pages/VendorContact"));
const NotFound = React.lazy(() => import("./pages/NotFound"));
const VerifyEmail = React.lazy(() => import("./pages/VerifyEmail"));
import { CartProvider } from "./context/CartContext";
import { ThemeProvider } from "./components/ThemeProvider";
import { AuthProvider } from "./hooks/useAuth";
import Loader from "./components/Loader";
import { PWAInstallPrompt } from "./components/PWAInstallPrompt";
import { AutoPushNotifications } from "./components/AutoPushNotifications";
import { OneSignalInit } from "./components/OneSignalInit";
import { Footer } from "./components/Footer";
import { VoiceAssistant } from "./components/VoiceAssistant";
const queryClient = new QueryClient();
const App = () => <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <ThemeProvider defaultTheme="light" storageKey="kota-theme">
        <AuthProvider>
          <CartProvider>
            <PWAInstallPrompt />
            <AutoPushNotifications />
            <OneSignalInit />
            <Toaster />
            <Sonner />
            <HashRouter>
              <div className="flex flex-col min-h-screen">
                <Navbar />
                <main className="flex-1">
                  <Suspense fallback={<div className="flex items-center justify-center min-h-[50vh]"><Loader /></div>}>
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
                      {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                  </Suspense>
                </main>
                <VoiceAssistant />
              </div>
            </HashRouter>
          </CartProvider>
        </AuthProvider>
      </ThemeProvider>
    </TooltipProvider>
  </QueryClientProvider>;
export default App;