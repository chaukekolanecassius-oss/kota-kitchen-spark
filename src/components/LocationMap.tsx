import { useEffect, useRef } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";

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

  const openInGoogleMaps = () => {
    const url = `https://www.google.com/maps?q=${coordinates.lat},${coordinates.lng}`;
    window.open(url, '_blank');
  };

  const openInWaze = () => {
    const url = `https://waze.com/ul?ll=${coordinates.lat},${coordinates.lng}&navigate=yes`;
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
                  {isLiveLocation ? 'Live Customer Location' : 'Delivery Location'}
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