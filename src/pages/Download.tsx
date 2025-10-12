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

  const handleDownloadAPK = () => {
    // TODO: Replace with your actual APK file path after building
    // For now, this will download from the public folder
    const apkUrl = '/kota-kings.apk';
    const link = document.createElement('a');
    link.href = apkUrl;
    link.download = 'kota-kings.apk';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
            <Button 
              onClick={handleDownloadAPK} 
              className="w-full h-14 text-lg"
              size="lg"
            >
              <Smartphone className="mr-2 h-5 w-5" />
              Download APK
            </Button>
          )}

          <Button 
            onClick={handleInstallPWA}
            variant="outline"
            className="w-full h-14 text-lg"
            size="lg"
          >
            <Chrome className="mr-2 h-5 w-5" />
            Add to Home Screen
          </Button>

          <div className="pt-4 border-t">
            <p className="text-sm text-muted-foreground text-center">
              {deviceType === 'android' && 'Download the app or add to home screen from Chrome'}
              {deviceType === 'ios' && 'Add to home screen from Safari'}
              {deviceType === 'other' && 'Add to home screen from your browser'}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Download;
