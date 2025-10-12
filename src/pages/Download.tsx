import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone, Apple, Chrome } from 'lucide-react';

const Download = () => {
  const [deviceType, setDeviceType] = useState<'ios' | 'android' | 'other'>('other');

  useEffect(() => {
    const userAgent = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(userAgent)) {
      setDeviceType('ios');
    } else if (/android/.test(userAgent)) {
      setDeviceType('android');
    }
  }, []);

  const handleDownload = () => {
    if (deviceType === 'android') {
      // TODO: Replace with your actual Google Play Store URL after publishing
      window.location.href = 'https://play.google.com/store/apps/details?id=app.lovable.f01bf97ca59f4efb8542869bc94f0305';
    } else if (deviceType === 'ios') {
      // TODO: Replace with your actual Apple App Store URL after publishing
      window.location.href = 'https://apps.apple.com/app/kota-kings/id123456789';
    }
  };

  const handleInstallPWA = () => {
    // Guide users to install as PWA
    if (deviceType === 'android') {
      alert('Tap the menu (⋮) and select "Install app" or "Add to Home screen"');
    } else if (deviceType === 'ios') {
      alert('Tap the Share button (□↑) and select "Add to Home Screen"');
    } else {
      alert('Look for the install icon in your browser address bar');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/50 flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-20 h-20 bg-primary rounded-full flex items-center justify-center">
            <Smartphone className="w-10 h-10 text-primary-foreground" />
          </div>
          <CardTitle className="text-2xl">Download Kota Kings</CardTitle>
          <CardDescription>
            Get the best food ordering experience
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {deviceType === 'android' && (
            <>
              <Button 
                onClick={handleDownload} 
                className="w-full h-14 text-lg"
                size="lg"
              >
                <Smartphone className="mr-2 h-5 w-5" />
                Get it on Google Play
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Or install directly from browser
              </p>
            </>
          )}

          {deviceType === 'ios' && (
            <>
              <Button 
                onClick={handleDownload} 
                className="w-full h-14 text-lg"
                size="lg"
              >
                <Apple className="mr-2 h-5 w-5" />
                Download on App Store
              </Button>
              <p className="text-sm text-muted-foreground text-center">
                Or install from Safari
              </p>
            </>
          )}

          <Button 
            onClick={handleInstallPWA}
            variant="outline"
            className="w-full h-14 text-lg"
            size="lg"
          >
            <Chrome className="mr-2 h-5 w-5" />
            Install Web App
          </Button>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground text-center">
              {deviceType === 'android' && 'Android users can install directly from Chrome'}
              {deviceType === 'ios' && 'iOS users can install from Safari'}
              {deviceType === 'other' && 'Click Install Web App to add to your device'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Download;
