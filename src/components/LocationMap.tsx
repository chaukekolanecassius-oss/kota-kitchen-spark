import { useEffect, useRef, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, ExternalLink, Navigation } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface LocationMapProps {
  coordinates: { lat: number; lng: number };
  address?: string;
  isLiveLocation?: boolean;
  className?: string;
}

export const LocationMap = ({ 
  coordinates, 
  address, 
  isLiveLocation = false, 
  className = "" 
}: LocationMapProps) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [showingRoute, setShowingRoute] = useState(false);
  const [gettingLocation, setGettingLocation] = useState(false);
  const { isAdmin } = useAuth();

  // Normalize destination strings by stripping labels and extracting coordinates
  const sanitizeDestination = (input?: string) => {
    const raw = (input || '').trim();
    // If coordinates are present anywhere, normalize to "lat,lng"
    const coordMatch = raw.match(/([-+]?\d{1,3}\.\d+)[,\s]+([-+]?\d{1,3}\.\d+)/);
    if (coordMatch) {
      return `${coordMatch[1]},${coordMatch[2]}`;
    }
    // Remove common labels like "Live Location:", "Delivery Location:", etc.
    return raw.replace(/^(live|delivery|customer)?\s*location\s*:\s*/i, '').trim();
  };

  const getUserLocation = async () => {
    setGettingLocation(true);
    try {
      if (!navigator.geolocation) {
        toast({
          title: "Location not supported",
          description: "Your browser doesn't support location services",
          variant: "destructive"
        });
        return;
      }

      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000
        });
      });

      const userLoc = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      setUserLocation(userLoc);
      
      toast({
        title: "Location found",
        description: isAdmin 
          ? "Ready to show route to customer" 
          : "Ready to show route to destination"
      });
    } catch (error) {
      toast({
        title: "Location error",
        description: "Could not get your current location",
        variant: "destructive"
      });
    } finally {
      setGettingLocation(false);
    }
  };

  const showRoute = () => {
    if (!userLocation) {
      getUserLocation();
      return;
    }
    setShowingRoute(true);
    updateMapWithRoute();
  };

  const updateMapWithRoute = () => {
    if (!mapRef.current) return;

    const dest = sanitizeDestination(address) || `${coordinates.lat},${coordinates.lng}`;

    // Public Google Maps embed without API key using saddr/daddr
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.google.com/maps?saddr=Current+Location&daddr=${encodeURIComponent(dest)}&output=embed`;
    iframe.width = '100%';
    iframe.height = '300';
    iframe.style.border = '0';
    iframe.style.borderRadius = '8px';
    iframe.loading = 'lazy';
    iframe.title = 'Route Map';

    // Clear previous map and add route map
    mapRef.current.innerHTML = '';
    mapRef.current.appendChild(iframe);
  };

  const openInGoogleMapsRoute = () => {
    if (!userLocation) {
      toast({
        title: "Location needed",
        description: isAdmin 
          ? "Get your location first to show route to customer"
          : "Get your location first to show route",
        variant: "destructive"
      });
      return;
    }
    const destination = sanitizeDestination(address) || `${coordinates.lat},${coordinates.lng}`;
    const url = `https://www.google.com/maps/dir/?api=1&origin=My+Location&destination=${encodeURIComponent(destination)}&travelmode=driving`;
    window.open(url, '_blank');
  };

  const openInGoogleMaps = () => {
    const destination = sanitizeDestination(address) || `${coordinates.lat},${coordinates.lng}`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
    window.open(url, '_blank');
  };

  const openInWaze = () => {
    const destination = sanitizeDestination(address) || `${coordinates.lat},${coordinates.lng}`;
    const url = `https://waze.com/ul?q=${encodeURIComponent(destination)}&navigate=yes`;
    window.open(url, '_blank');
  };

  useEffect(() => {
    if (!mapRef.current || !coordinates.lat || !coordinates.lng) return;

    // Create iframe with OpenStreetMap (no API key required)
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.openstreetmap.org/export/embed.html?bbox=${coordinates.lng-0.01},${coordinates.lat-0.01},${coordinates.lng+0.01},${coordinates.lat+0.01}&layer=mapnik&marker=${coordinates.lat},${coordinates.lng}`;
    iframe.width = '100%';
    iframe.height = '300';
    iframe.style.border = '0';
    iframe.style.borderRadius = '8px';
    iframe.loading = 'lazy';
    iframe.title = 'Location Map';
    
    // Clear previous map and add new one
    mapRef.current.innerHTML = '';
    mapRef.current.appendChild(iframe);
  }, [coordinates.lat, coordinates.lng]);

  if (!coordinates.lat || !coordinates.lng) {
    return null;
  }

  return (
    <Card className={`${className}`}>
      <CardContent className="p-4">
        <div className="space-y-4">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-full ${
                isLiveLocation ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
              }`}>
                <MapPin className="h-4 w-4" />
              </div>
              <div>
                <h4 className="font-medium text-sm">
                  {isLiveLocation 
                    ? (isAdmin ? 'Live Customer Location' : 'Your Live Location')
                    : (isAdmin ? 'Customer Delivery Location' : 'Delivery Location')
                  }
                </h4>
                {isLiveLocation && (
                  <div className="flex items-center gap-1">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-muted-foreground">Live tracking active</span>
                  </div>
                )}
              </div>
            </div>

            {/* Navigation buttons */}
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="outline"
                onClick={showRoute}
                disabled={gettingLocation}
                className="text-xs bg-green-50 text-green-600 border-green-200 hover:bg-green-100"
              >
                <Navigation className="h-3 w-3 mr-1" />
                {gettingLocation ? 'Getting...' : showingRoute ? 'Route' : 'Route'}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={openInGoogleMaps}
                className="text-xs"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Maps
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={openInWaze}
                className="text-xs bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100"
              >
                <ExternalLink className="h-3 w-3 mr-1" />
                Waze
              </Button>
            </div>
          </div>

          {/* Address */}
          {address && (
            <div className="text-sm text-muted-foreground">
              {address}
            </div>
          )}

          {/* Coordinates */}
          <div className="text-xs text-muted-foreground font-mono bg-muted/50 p-2 rounded">
            Lat: {coordinates.lat.toFixed(6)}, Lng: {coordinates.lng.toFixed(6)}
          </div>

          {/* Map Display */}
          <div className="border rounded-lg overflow-hidden bg-muted/20">
            <div ref={mapRef} className="w-full h-[300px] flex items-center justify-center">
              <div className="text-muted-foreground text-sm">Loading map...</div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};