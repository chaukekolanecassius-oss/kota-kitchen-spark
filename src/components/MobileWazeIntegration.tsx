import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { 
  Navigation, 
  Smartphone, 
  ExternalLink, 
  MapPin, 
  Globe,
  Download
} from "lucide-react";
import { toast } from "@/hooks/use-toast";
import { Capacitor } from "@capacitor/core";

interface MobileWazeIntegrationProps {
  className?: string;
}

export const MobileWazeIntegration = ({ className = "" }: MobileWazeIntegrationProps) => {
  const [isDetecting, setIsDetecting] = useState(false);
  
  const isNative = Capacitor.isNativePlatform();
  const platform = Capacitor.getPlatform();

  const detectWazeApp = async () => {
    setIsDetecting(true);
    
    try {
      // Try to detect if Waze is installed on mobile
      if (isNative) {
        // On mobile, attempt to open Waze URL scheme
        const testUrl = "waze://";
        
        // Create a hidden iframe to test the URL scheme
        const iframe = document.createElement('iframe');
        iframe.style.display = 'none';
        iframe.src = testUrl;
        document.body.appendChild(iframe);
        
        setTimeout(() => {
          document.body.removeChild(iframe);
          toast({
            title: "Waze Detection",
            description: "Waze app link tested. If Waze opened, it's installed!",
          });
        }, 1000);
      } else {
        // On web, we can't reliably detect installed apps
        toast({
          title: "Web Platform",
          description: "On web, Waze will open in a new tab with live traffic data.",
        });
      }
    } catch (error) {
      toast({
        title: "Detection Failed", 
        description: "Unable to detect Waze app installation.",
        variant: "destructive",
      });
    } finally {
      setIsDetecting(false);
    }
  };

  const openWazeStore = () => {
    const storeUrls = {
      ios: "https://apps.apple.com/app/waze-navigation-live-traffic/id323229106",
      android: "https://play.google.com/store/apps/details?id=com.waze"
    };
    
    const url = platform === 'ios' ? storeUrls.ios : storeUrls.android;
    window.open(url, '_blank', 'noopener,noreferrer');
    
    toast({
      title: "App Store Opened",
      description: "Opening Waze download page in app store.",
    });
  };

  const testWazeIntegration = () => {
    // Test with a sample address
    const testAddress = "1 Sandton Drive, Sandton, Johannesburg, South Africa";
    const encodedAddress = encodeURIComponent(testAddress);
    
    if (isNative) {
      // Try native app first
      const mobileUrl = `waze://?q=${encodedAddress}&navigate=yes`;
      const webUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
      
      try {
        window.open(mobileUrl, '_system');
        
        // Fallback to web after delay
        setTimeout(() => {
          window.open(webUrl, '_system');
        }, 1500);
        
      } catch (error) {
        window.open(webUrl, '_system');
      }
    } else {
      // Web version
      const webUrl = `https://waze.com/ul?q=${encodedAddress}&navigate=yes`;
      window.open(webUrl, '_blank', 'noopener,noreferrer');
    }
    
    toast({
      title: "Test Navigation",
      description: "Opening Waze navigation to Sandton City for testing.",
    });
  };

  return (
    <div className={`space-y-4 ${className}`}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smartphone className="h-5 w-5" />
            Mobile Integration Status
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Platform Detection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">
                {isNative ? "📱" : "🌐"}
              </div>
              <h3 className="font-medium">Platform</h3>
              <p className="text-sm text-muted-foreground">
                {isNative ? `Native ${platform}` : 'Web Browser'}
              </p>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">🗺️</div>
              <h3 className="font-medium">Waze Integration</h3>
              <Badge variant="outline" className="text-xs">
                {isNative ? 'App + Web' : 'Web Only'}
              </Badge>
            </div>
            
            <div className="text-center p-4 border rounded-lg">
              <div className="text-2xl mb-2">🚀</div>
              <h3 className="font-medium">Navigation</h3>
              <p className="text-sm text-muted-foreground">Ready</p>
            </div>
          </div>

          {/* Integration Features */}
          <div className="space-y-3">
            <h4 className="font-medium">Available Features:</h4>
            <div className="grid gap-2">
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Real-time traffic navigation</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Turn-by-turn directions</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Live traffic updates</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>Route optimization</span>
              </div>
              {isNative && (
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>Native app integration</span>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Button 
              onClick={detectWazeApp}
              disabled={isDetecting}
              variant="outline"
            >
              {isDetecting ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  <span>Detecting...</span>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Smartphone className="h-4 w-4" />
                  <span>Detect Waze App</span>
                </div>
              )}
            </Button>

            <Button 
              onClick={testWazeIntegration}
              className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white"
            >
              <Navigation className="h-4 w-4 mr-2" />
              Test Navigation
              <ExternalLink className="h-3 w-3 ml-2" />
            </Button>
          </div>

          {/* Install Waze */}
          {isNative && (
            <div className="border-t pt-4">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-medium">Don't have Waze?</h4>
                  <p className="text-sm text-muted-foreground">
                    Download from your app store for the best experience
                  </p>
                </div>
                <Button 
                  onClick={openWazeStore}
                  size="sm"
                  variant="outline"
                >
                  <Download className="h-4 w-4 mr-1" />
                  Get Waze
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* How It Works */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            How Waze Integration Works
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3">
            <div className="flex gap-3">
              <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">1</div>
              <div>
                <h4 className="font-medium text-sm">Customer Places Order</h4>
                <p className="text-xs text-muted-foreground">Order includes delivery address</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">2</div>
              <div>
                <h4 className="font-medium text-sm">Click Navigate Button</h4>
                <p className="text-xs text-muted-foreground">Opens Waze with customer's address</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="w-6 h-6 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center text-sm font-medium">3</div>
              <div>
                <h4 className="font-medium text-sm">Real-time Navigation</h4>
                <p className="text-xs text-muted-foreground">Live traffic, optimal routes, turn-by-turn directions</p>
              </div>
            </div>
            
            <div className="flex gap-3">
              <div className="w-6 h-6 bg-green-100 text-green-600 rounded-full flex items-center justify-center text-sm font-medium">✓</div>
              <div>
                <h4 className="font-medium text-sm">Efficient Delivery</h4>
                <p className="text-xs text-muted-foreground">Faster delivery times with traffic-aware routing</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MobileWazeIntegration;