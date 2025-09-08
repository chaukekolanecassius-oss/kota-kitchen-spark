import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Navigation, MapPin, ExternalLink, Smartphone, Map } from "lucide-react";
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

  const openGoogleMapsNavigation = async () => {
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
        // Mobile: Try Google Maps app first, fallback to web
        const mobileGoogleMapsUrl = `comgooglemaps://?q=${encodedAddress}&directionsmode=driving`;
        const googleMapsWebUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
        
        try {
          // Try to open Google Maps app
          window.open(mobileGoogleMapsUrl, '_system');
          
          // Fallback to web version after a short delay
          setTimeout(() => {
            window.open(googleMapsWebUrl, '_system');
          }, 1000);
          
        } catch (error) {
          // Fallback to web Google Maps
          window.open(googleMapsWebUrl, '_system');
        }
      } else {
        // PC/Web: Use Google Maps
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
        
        // Open Google Maps navigation
        const mapsWindow = window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
        
        if (mapsWindow) {
          toast({
            title: "Navigation Opened",
            description: "Opened Google Maps navigation in new tab.",
          });
        } else {
          toast({
            title: "Popup Blocked",
            description: "Please allow popups for this site and try again.",
            variant: "destructive",
          });
        }
        
        return; // Skip the general success message
      }

      toast({
        title: "Navigation Started",
        description: `Opening Google Maps navigation to ${customerName ? `${customerName}'s location` : 'delivery address'}.`,
      });

    } catch (error) {
      console.error('Google Maps navigation error:', error);
      toast({
        title: "Navigation Failed",
        description: "Unable to open Google Maps navigation. Please check if Google Maps is available.",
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
          onClick={openGoogleMapsNavigation}
          disabled={isNavigating || !address}
          className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200"
        >
          {isNavigating ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Opening...</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Map className="h-4 w-4" />
              <span>Navigate with Google Maps</span>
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
            ? "Will open Google Maps app or web fallback" 
            : "Opens Google Maps in new tab"}
        </span>
      </div>
    </div>
  );
};

export default WazeNavigation;