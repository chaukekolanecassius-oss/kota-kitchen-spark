import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation, MapPin, ExternalLink, Smartphone } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Capacitor } from "@capacitor/core";

interface WazeNavigationProps {
  address: string;
  customerName?: string;
  orderId?: string;
  className?: string;
}

export const WazeNavigation = ({ 
  address, 
  customerName, 
  orderId, 
  className = "" 
}: WazeNavigationProps) => {
  const [isNavigating, setIsNavigating] = useState(false);

  const openWazeNavigation = async () => {
    if (!address) {
      toast({
        title: "No Address",
        description: "No delivery address provided for this order.",
        variant: "destructive",
      });
      return;
    }

    setIsNavigating(true);
    
    try {
      const encodedAddress = encodeURIComponent(address.trim());
      const isNative = Capacitor.isNativePlatform();
      
      if (isNative) {
        // Mobile: Try native app first, fallback to web
        const mobileWazeUrl = `waze://?q=${encodedAddress}&navigate=yes`;
        const wazeWebUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
        
        try {
          // Try to open native Waze app
          window.open(mobileWazeUrl, '_system');
          
          // Fallback to web version after a short delay
          setTimeout(() => {
            window.open(wazeWebUrl, '_system');
          }, 1000);
          
        } catch (error) {
          // Fallback to web Waze
          window.open(wazeWebUrl, '_system');
        }
      } else {
        // PC/Web: Enhanced options for desktop users
        const wazeWebUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
        
        // Primary: Open Waze Web
        const wazeWindow = window.open(wazeWebUrl, '_blank', 'noopener,noreferrer,width=1200,height=800');
        
        // If Waze doesn't open, provide Google Maps as backup
        if (!wazeWindow) {
          window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
          toast({
            title: "Navigation Opened",
            description: "Opened Google Maps as backup navigation.",
          });
        } else {
          toast({
            title: "Waze Navigation",
            description: "Opened Waze web navigation in new window. For best experience, install Waze desktop app.",
          });
        }
        
        return; // Skip the general success message
      }

      toast({
        title: "Navigation Started",
        description: `Opening Waze navigation to ${customerName ? `${customerName}'s location` : 'delivery address'}.`,
      });

    } catch (error) {
      console.error('Waze navigation error:', error);
      toast({
        title: "Navigation Failed",
        description: "Unable to open Waze navigation. Please check if Waze is installed.",
        variant: "destructive",
      });
    } finally {
      setIsNavigating(false);
    }
  };

  const copyAddressToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(address);
      toast({
        title: "Address Copied",
        description: "Delivery address copied to clipboard.",
      });
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Unable to copy address to clipboard.",
        variant: "destructive",
      });
    }
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Address Display */}
      <div className="bg-muted/50 rounded-lg p-3 border border-border/50">
        <div className="flex items-start gap-2">
          <MapPin className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-relaxed">
              {address}
            </p>
            {customerName && (
              <p className="text-xs text-muted-foreground mt-1">
                Deliver to: {customerName}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Navigation Buttons */}
      <div className="flex gap-2">
        <Button 
          onClick={openWazeNavigation}
          disabled={isNavigating || !address}
          className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200"
        >
          {isNavigating ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Opening...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Navigation className="h-4 w-4" />
              <span>Navigate with Waze</span>
              <ExternalLink className="h-3 w-3 opacity-70" />
            </div>
          )}
        </Button>

        <Button 
          variant="outline" 
          size="sm"
          onClick={copyAddressToClipboard}
          className="px-3 hover:bg-muted/50 border-border/50"
        >
          <MapPin className="h-4 w-4" />
        </Button>
      </div>

      {/* Platform Info */}
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Smartphone className="h-3 w-3" />
        <span>
          {Capacitor.isNativePlatform() 
            ? "Will open Waze app or web fallback" 
            : "Opens Waze in new tab"}
        </span>
      </div>
    </div>
  );
};

export default WazeNavigation;