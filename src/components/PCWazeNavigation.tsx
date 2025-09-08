import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Navigation, 
  ExternalLink, 
  MapPin, 
  Monitor,
  Smartphone,
  Globe,
  Map
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Capacitor } from "@capacitor/core";

interface PCWazeNavigationProps {
  address: string;
  customerName?: string;
  orderId?: string;
  className?: string;
}

export const PCWazeNavigation = ({ 
  address, 
  customerName, 
  orderId, 
  className = "" 
}: PCWazeNavigationProps) => {
  const [isNavigating, setIsNavigating] = useState(false);
  
  const isNative = Capacitor.isNativePlatform();

  const openWaze = async () => {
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
      const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
      
      // Open Waze in a properly sized popup window for PC
      const wazeWindow = window.open(
        wazeUrl, 
        'waze-navigation', 
        'width=1200,height=800,scrollbars=yes,resizable=yes,location=yes'
      );
      
      if (wazeWindow) {
        toast({
          title: "Waze Navigation",
          description: `Opened Waze web navigation for ${customerName || 'delivery address'}.`,
        });
      } else {
        toast({
          title: "Popup Blocked",
          description: "Please allow popups and try again, or copy the address manually.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Waze navigation error:', error);
      toast({
        title: "Navigation Failed",
        description: "Unable to open Waze navigation.",
        variant: "destructive",
      });
    } finally {
      setIsNavigating(false);
    }
  };

  const openGoogleMaps = () => {
    const encodedAddress = encodeURIComponent(address.trim());
    const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
    
    window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
    
    toast({
      title: "Google Maps Opened",
      description: `Opening Google Maps navigation to ${customerName || 'delivery address'}.`,
    });
  };

  const openAppleMaps = () => {
    const encodedAddress = encodeURIComponent(address.trim());
    const appleMapsUrl = `https://maps.apple.com/?daddr=${encodedAddress}`;
    
    window.open(appleMapsUrl, '_blank', 'noopener,noreferrer');
    
    toast({
      title: "Apple Maps Opened",
      description: `Opening Apple Maps navigation to ${customerName || 'delivery address'}.`,
    });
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

  if (isNative) {
    // On mobile, use the simpler component
    return null;
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Address Display */}
      <div className="bg-muted/50 rounded-lg p-4 border border-border/50">
        <div className="flex items-start gap-3">
          <MapPin className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground leading-relaxed">
              {address}
            </p>
            {customerName && (
              <p className="text-xs text-muted-foreground mt-1">
                Deliver to: {customerName}
              </p>
            )}
            {orderId && (
              <Badge variant="outline" className="text-xs mt-2">
                Order #{orderId.slice(-8)}
              </Badge>
            )}
          </div>
        </div>
      </div>

      {/* PC Navigation Options */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Monitor className="h-4 w-4" />
            Desktop Navigation Options
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {/* Primary Navigation - Waze */}
          <Button 
            onClick={openWaze}
            disabled={isNavigating || !address}
            className="w-full bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white border-0 shadow-md hover:shadow-lg transition-all duration-200"
          >
            {isNavigating ? (
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Opening Waze...</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4" />
                <span>Navigate with Waze Web</span>
                <ExternalLink className="h-3 w-3 opacity-70" />
              </div>
            )}
          </Button>

          {/* Alternative Navigation Options */}
          <div className="grid grid-cols-2 gap-2">
            <Button 
              variant="outline" 
              onClick={openGoogleMaps}
              disabled={!address}
              className="flex items-center gap-2"
            >
              <Globe className="h-4 w-4" />
              Google Maps
            </Button>

            <Button 
              variant="outline"
              onClick={openAppleMaps}
              disabled={!address}
              className="flex items-center gap-2"
            >
              <Map className="h-4 w-4" />
              Apple Maps
            </Button>
          </div>

          {/* Utility Actions */}
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="sm"
              onClick={copyAddressToClipboard}
              className="flex-1"
            >
              <MapPin className="h-4 w-4 mr-2" />
              Copy Address
            </Button>
          </div>

          {/* Platform Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
            <div className="flex items-center gap-2 text-xs text-blue-700">
              <Monitor className="h-3 w-3" />
              <span>
                <strong>Desktop Navigation:</strong> Waze opens in popup window. Google Maps and Apple Maps open in new tabs.
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PCWazeNavigation;