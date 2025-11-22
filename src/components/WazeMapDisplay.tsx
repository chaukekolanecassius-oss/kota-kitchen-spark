import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MapPin, Navigation, ExternalLink, RefreshCw } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Capacitor } from "@capacitor/core";
interface DeliveryLocation {
  id: string;
  address: string;
  customerName: string;
  status: string;
  orderId: string;
}
interface WazeMapDisplayProps {
  deliveryLocations: DeliveryLocation[];
  className?: string;
}
export const WazeMapDisplay = ({
  deliveryLocations,
  className = ""
}: WazeMapDisplayProps) => {
  const [mapCenter, setMapCenter] = useState({
    lat: -26.2041,
    lng: 28.0473
  }); // Johannesburg default
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);
  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(position => {
        setMapCenter({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        toast({
          title: "Location Updated",
          description: "Map centered on your current location."
        });
        setIsLoadingLocation(false);
      }, error => {
        console.error('Geolocation error:', error);
        toast({
          title: "Location Error",
          description: "Unable to get your location. Using default center.",
          variant: "destructive"
        });
        setIsLoadingLocation(false);
      });
    } else {
      toast({
        title: "Geolocation Not Supported",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive"
      });
      setIsLoadingLocation(false);
    }
  };
  const openWazeOverview = () => {
    const isNative = Capacitor.isNativePlatform();
    if (isNative) {
      // Mobile: Open Waze with general view
      const wazeUrl = `https://waze.com/ul?ll=${mapCenter.lat},${mapCenter.lng}&navigate=yes`;
      window.open(wazeUrl, '_blank', 'noopener,noreferrer');
    } else {
      // PC: Open both Waze and Google Maps for better coverage
      const wazeUrl = `https://waze.com/ul?ll=${mapCenter.lat},${mapCenter.lng}&navigate=yes`;
      const googleMapsUrl = `https://www.google.com/maps/@${mapCenter.lat},${mapCenter.lng},15z`;

      // Open Waze Web in a popup window
      const wazeWindow = window.open(wazeUrl, 'waze', 'width=1200,height=800,scrollbars=yes,resizable=yes');

      // Also provide Google Maps option
      setTimeout(() => {
        if (!wazeWindow || wazeWindow.closed) {
          window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
          toast({
            title: "Maps Opened",
            description: "Opened Google Maps as backup navigation for delivery area overview."
          });
        }
      }, 1000);
    }
    toast({
      title: "Navigation Opened",
      description: isNative ? "Opening Waze with overview of delivery area." : "Opening Waze web app with delivery area overview."
    });
  };
  const openMultipleDestinations = () => {
    if (deliveryLocations.length === 0) {
      toast({
        title: "No Deliveries",
        description: "No active delivery locations to navigate to.",
        variant: "destructive"
      });
      return;
    }
    const isNative = Capacitor.isNativePlatform();
    if (isNative) {
      // Mobile: Simple approach - open first location
      const firstLocation = deliveryLocations[0];
      const encodedAddress = encodeURIComponent(firstLocation.address);
      const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
      window.open(wazeUrl, '_blank', 'noopener,noreferrer');
    } else {
      // PC: Enhanced multi-destination planning
      if (deliveryLocations.length === 1) {
        // Single destination
        const encodedAddress = encodeURIComponent(deliveryLocations[0].address);
        const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
        const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
        window.open(wazeUrl, 'waze', 'width=1200,height=800');

        // Backup with Google Maps
        setTimeout(() => {
          window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
        }, 2000);
      } else {
        // Multiple destinations - create waypoints for Google Maps
        const waypoints = deliveryLocations.map(loc => encodeURIComponent(loc.address)).join('|');
        const googleMapsMultiUrl = `https://www.google.com/maps/dir/?api=1&waypoints=${waypoints}&travelmode=driving`;

        // Open Google Maps for multi-stop routing (Waze web doesn't support this well)
        window.open(googleMapsMultiUrl, '_blank', 'noopener,noreferrer');

        // Also open Waze for the first location
        const firstAddress = encodeURIComponent(deliveryLocations[0].address);
        const wazeFirstUrl = `https://waze.com/ul?q=${firstAddress}&navigate=yes`;
        setTimeout(() => {
          window.open(wazeFirstUrl, 'waze', 'width=1200,height=800');
        }, 1000);
      }
    }
    toast({
      title: "Route Planning",
      description: `Opening navigation for ${deliveryLocations.length} deliveries. ${!isNative && deliveryLocations.length > 1 ? 'Google Maps for multi-stop, Waze for first location.' : ''}`
    });
  };
  return <div className={`space-y-4 ${className}`}>
      {/* Map Display Card */}
      

      {/* Active Deliveries List */}
      {deliveryLocations.length > 0 && <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Navigation className="h-5 w-5" />
              Active Delivery Locations ({deliveryLocations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deliveryLocations.map(location => <div key={location.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm">{location.customerName}</h4>
                      <Badge variant="outline" className="text-xs">
                        Order #{location.orderId.slice(-6)}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">
                      {location.address}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => {
              const encodedAddress = encodeURIComponent(location.address);
              const isNative = Capacitor.isNativePlatform();
              if (isNative) {
                const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
                window.open(wazeUrl, '_blank', 'noopener,noreferrer');
              } else {
                // PC: Open both Waze and Google Maps
                const wazeUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
                const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodedAddress}`;
                const wazeWindow = window.open(wazeUrl, 'waze', 'width=1200,height=800');
                if (!wazeWindow) {
                  window.open(googleMapsUrl, '_blank', 'noopener,noreferrer');
                }
              }
            }} className="ml-3 flex-shrink-0">
                    <Navigation className="h-3 w-3 mr-1" />
                    Navigate
                  </Button>
                </div>)}
            </div>
          </CardContent>
        </Card>}
    </div>;
};
export default WazeMapDisplay;