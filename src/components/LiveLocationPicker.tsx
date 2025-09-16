import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MapPin, Crosshair, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { LocationMap } from "./LocationMap";

interface LiveLocationPickerProps {
  onLocationUpdate: (location: {
    address: string;
    coordinates: { lat: number; lng: number };
    isLiveLocation: boolean;
  }) => void;
  currentAddress: string;
  className?: string;
}

export const LiveLocationPicker = ({ 
  onLocationUpdate, 
  currentAddress, 
  className = "" 
}: LiveLocationPickerProps) => {
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [liveLocationData, setLiveLocationData] = useState<{
    coordinates: { lat: number; lng: number };
    timestamp: number;
  } | null>(null);

  const getCurrentLocation = async () => {
    setIsGettingLocation(true);
    setLocationStatus('idle');

    try {
      // Check if geolocation is supported
      if (!navigator.geolocation) {
        throw new Error('Geolocation is not supported by this browser');
      }

      // Request current position
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          resolve,
          reject,
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 60000 // Cache for 1 minute
          }
        );
      });

      const { latitude, longitude } = position.coords;
      const coordinates = { lat: latitude, lng: longitude };
      
      // Store live location data
      const locationData = {
        coordinates,
        timestamp: Date.now()
      };
      setLiveLocationData(locationData);

      try {
        // Try to reverse geocode to get a readable address
        const response = await fetch(
          `https://api.opencagedata.com/geocode/v1/json?q=${latitude}+${longitude}&key=demo&limit=1`
        );
        
        if (response.ok) {
          const data = await response.json();
          const formattedAddress = data.results?.[0]?.formatted || 
                                   `Live Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          
          onLocationUpdate({
            address: formattedAddress,
            coordinates,
            isLiveLocation: true
          });
        } else {
          // Fallback to coordinates display
          const fallbackAddress = `Live Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
          onLocationUpdate({
            address: fallbackAddress,
            coordinates,
            isLiveLocation: true
          });
        }
      } catch (geocodeError) {
        // Even if reverse geocoding fails, we still have coordinates
        const fallbackAddress = `Live Location: ${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
        onLocationUpdate({
          address: fallbackAddress,
          coordinates,
          isLiveLocation: true
        });
      }

      setLocationStatus('success');
      toast({
        title: "Location Updated",
        description: "Using your current live location for delivery.",
      });

    } catch (error: any) {
      console.error('Geolocation error:', error);
      setLocationStatus('error');
      
      let errorMessage = "Unable to get your location.";
      
      if (error.code === 1) {
        errorMessage = "Location access denied. Please enable location permissions.";
      } else if (error.code === 2) {
        errorMessage = "Location unavailable. Please check your GPS/network.";
      } else if (error.code === 3) {
        errorMessage = "Location request timed out. Please try again.";
      }
      
      toast({
        title: "Location Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsGettingLocation(false);
    }
  };

  const clearLiveLocation = () => {
    setLiveLocationData(null);
    setLocationStatus('idle');
    onLocationUpdate({
      address: "",
      coordinates: { lat: 0, lng: 0 },
      isLiveLocation: false
    });
    
    toast({
      title: "Live Location Cleared",
      description: "You can now enter a manual address.",
    });
  };

  const refreshLocation = () => {
    getCurrentLocation();
  };

  const getLocationAge = () => {
    if (!liveLocationData) return null;
    const ageMs = Date.now() - liveLocationData.timestamp;
    const ageMinutes = Math.floor(ageMs / 60000);
    
    if (ageMinutes < 1) return "Just now";
    if (ageMinutes === 1) return "1 minute ago";
    return `${ageMinutes} minutes ago`;
  };

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Live Location Controls */}
      <Card className="border-dashed">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`p-2 rounded-full ${
                locationStatus === 'success' ? 'bg-green-100 text-green-600' :
                locationStatus === 'error' ? 'bg-red-100 text-red-600' :
                'bg-blue-100 text-blue-600'
              }`}>
                {locationStatus === 'success' ? <CheckCircle className="h-4 w-4" /> :
                 locationStatus === 'error' ? <AlertCircle className="h-4 w-4" /> :
                 <MapPin className="h-4 w-4" />}
              </div>
              <div>
                <h4 className="font-medium text-sm">Live Location Delivery</h4>
                <p className="text-xs text-muted-foreground">
                  {locationStatus === 'success' && liveLocationData ? (
                    `Updated ${getLocationAge()}`
                  ) : locationStatus === 'error' ? (
                    "Location failed"
                  ) : (
                    "Use your current GPS location"
                  )}
                </p>
              </div>
            </div>
            
            <div className="flex gap-2">
              {liveLocationData ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={refreshLocation}
                    disabled={isGettingLocation}
                    className="text-xs"
                  >
                    <Crosshair className="h-3 w-3" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={clearLiveLocation}
                    className="text-xs text-muted-foreground hover:text-foreground"
                  >
                    Clear
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  onClick={getCurrentLocation}
                  disabled={isGettingLocation}
                  className="bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-xs"
                >
                  {isGettingLocation ? (
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Getting Location...</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Crosshair className="h-3 w-3" />
                      <span>Use My Location</span>
                    </div>
                  )}
                </Button>
              )}
            </div>
          </div>

          {/* Location Status */}
          {liveLocationData && (
            <div className="mt-3 p-3 bg-muted/50 rounded-lg border">
              <div className="flex items-start gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2 animate-pulse"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-foreground">
                    Live Location Active
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Coordinates: {liveLocationData.coordinates.lat.toFixed(6)}, {liveLocationData.coordinates.lng.toFixed(6)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    This will provide real-time location to your delivery driver
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Map Display */}
      {liveLocationData && (
        <LocationMap
          coordinates={liveLocationData.coordinates}
          address={currentAddress}
          isLiveLocation={true}
        />
      )}

      {/* Info Card */}
      {!liveLocationData && (
        <div className="text-xs text-muted-foreground space-y-1 p-2 bg-muted/30 rounded">
          <p>💡 <strong>Live Location Benefits:</strong></p>
          <ul className="list-disc list-inside space-y-0.5 ml-2">
            <li>Real-time tracking for accurate delivery</li>
            <li>No need to type complex addresses</li>
            <li>Works even if you're moving locations</li>
            <li>Faster and more accurate than manual entry</li>
          </ul>
        </div>
      )}
    </div>
  );
};

export default LiveLocationPicker;