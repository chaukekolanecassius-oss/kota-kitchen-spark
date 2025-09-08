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
  const [mapCenter, setMapCenter] = useState({ lat: -26.2041, lng: 28.0473 }); // Johannesburg default
  const [isLoadingLocation, setIsLoadingLocation] = useState(false);

  const getCurrentLocation = () => {
    setIsLoadingLocation(true);
    
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setMapCenter({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
          toast({
            title: "Location Updated",
            description: "Map centered on your current location.",
          });
          setIsLoadingLocation(false);
        },
        (error) => {
          console.error('Geolocation error:', error);
          toast({
            title: "Location Error",
            description: "Unable to get your location. Using default center.",
            variant: "destructive",
          });
          setIsLoadingLocation(false);
        }
      );
    } else {
      toast({
        title: "Geolocation Not Supported",
        description: "Your browser doesn't support geolocation.",
        variant: "destructive",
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
            description: "Opened Google Maps as backup navigation for delivery area overview.",
          });
        }
      }, 1000);
    }
    
    toast({
      title: "Navigation Opened", 
      description: isNative ? "Opening Waze with overview of delivery area." : "Opening Waze web app with delivery area overview.",
    });
  };

  const openMultipleDestinations = () => {
    if (deliveryLocations.length === 0) {
      toast({
        title: "No Deliveries",
        description: "No active delivery locations to navigate to.",
        variant: "destructive",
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
      description: `Opening navigation for ${deliveryLocations.length} deliveries. ${!isNative && deliveryLocations.length > 1 ? 'Google Maps for multi-stop, Waze for first location.' : ''}`,
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Map Display Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Delivery Area Overview
            </CardTitle>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm"
                onClick={getCurrentLocation}
                disabled={isLoadingLocation}
              >
                {isLoadingLocation ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <MapPin className="h-4 w-4" />
                )}
                Center on Me
              </Button>
              <Button 
                variant="outline" 
                size="sm"
                onClick={openWazeOverview}
              >
                <Navigation className="h-4 w-4 mr-1" />
                Open Waze
                <ExternalLink className="h-3 w-3 ml-1" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Live Traffic Info Banner */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-600 rounded-full flex items-center justify-center">
                <Navigation className="h-4 w-4 text-white" />
              </div>
              <div>
                <h3 className="font-medium text-blue-900">Live Traffic Integration</h3>
                <p className="text-sm text-blue-700">
                  Click navigation buttons to open Waze with real-time traffic data and optimal routes.
                </p>
              </div>
            </div>
          </div>

          {/* Interactive Map Placeholder */}
          <div className="relative bg-gradient-to-br from-green-50 to-blue-50 border-2 border-dashed border-blue-200 rounded-lg h-64 flex items-center justify-center">
            <div className="text-center space-y-3">
              <div className="relative">
                <MapPin className="h-12 w-12 text-blue-600 mx-auto" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              </div>
              <div>
                <h3 className="font-medium text-gray-900">Live Map View</h3>
                <p className="text-sm text-gray-600 max-w-sm">
                  Interactive map showing delivery locations and real-time traffic. 
                  Click locations below to navigate with Waze.
                </p>
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Connected to Waze</span>
                <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                <span>Live Traffic</span>
              </div>
            </div>
            
            {/* Simulated location pins */}
            {deliveryLocations.slice(0, 3).map((location, index) => (
              <div 
                key={location.id}
                className={`absolute w-3 h-3 bg-red-500 rounded-full border-2 border-white shadow-lg animate-pulse`}
                style={{
                  top: `${30 + index * 15}%`,
                  left: `${40 + index * 10}%`,
                }}
                title={location.address}
              />
            ))}
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button 
              onClick={openMultipleDestinations}
              disabled={deliveryLocations.length === 0}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
            >
              <Navigation className="h-4 w-4 mr-2" />
              Plan Route for All Deliveries
              <ExternalLink className="h-3 w-3 ml-2" />
            </Button>
            
            <Button 
              variant="outline"
              onClick={() => {
                const coords = `${mapCenter.lat},${mapCenter.lng}`;
                navigator.clipboard.writeText(coords);
                toast({
                  title: "Coordinates Copied",
                  description: "Map center coordinates copied to clipboard.",
                });
              }}
            >
              <MapPin className="h-4 w-4 mr-2" />
              Copy Center Coordinates
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Active Deliveries List */}
      {deliveryLocations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Navigation className="h-5 w-5" />
              Active Delivery Locations ({deliveryLocations.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {deliveryLocations.map((location) => (
                <div key={location.id} className="flex items-center justify-between p-3 border rounded-lg hover:bg-muted/50 transition-colors">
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
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => {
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
                    }}
                    className="ml-3 flex-shrink-0"
                  >
                    <Navigation className="h-3 w-3 mr-1" />
                    Navigate
                  </Button>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default WazeMapDisplay;