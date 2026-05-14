import { useEffect, useState } from 'react';
import SEO from '@/components/SEO';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone, Chrome, Store } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { Badge } from '@/components/ui/badge';

const Download = () => {
  const [deviceType, setDeviceType] = useState<'ios' | 'android' | 'other'>('other');
  const [apkAvailable, setApkAvailable] = useState<boolean | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const userAgent = navigator.userAgent.toLowerCase();
    if (/iphone|ipad|ipod/.test(userAgent)) {
      setDeviceType('ios');
    } else if (/android/.test(userAgent)) {
      setDeviceType('android');
    }
  }, []);

  useEffect(() => {
    const url = `${window.location.origin}/kota-kings.apk`;
    fetch(url, { method: 'HEAD' })
      .then((res) => setApkAvailable(res.ok))
      .catch(() => setApkAvailable(false));
  }, []);

  const handleDownloadAPK = async () => {
    const apkUrl = `${window.location.origin}/kota-kings.apk`;
    try {
      const head = await fetch(apkUrl, { method: 'HEAD' });
      if (!head.ok) {
        toast({
          title: 'Download unavailable',
          description: 'APK not found on the server. Please try Add to Home Screen or come back later.',
          variant: 'destructive',
        });
        setApkAvailable(false);
        return;
      }
      const link = document.createElement('a');
      link.href = apkUrl;
      link.download = 'kota-kings.apk';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (e) {
      toast({
        title: 'Download failed',
        description: 'Your device blocked the download or the file is missing.',
        variant: 'destructive',
      });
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
      <SEO
        title="Download the Kota Kings App"
        description="Install the Kota Kings mobile app for the fastest way to order kotas, track delivery and get exclusive customer rewards."
        path="/download"
      />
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
            <div className="space-y-2">
              <Button 
                onClick={handleDownloadAPK} 
                className="w-full h-14 text-lg"
                size="lg"
                disabled={apkAvailable === false}
              >
                <Smartphone className="mr-2 h-5 w-5" />
                {apkAvailable === false ? 'APK not available' : 'Download APK'}
              </Button>
            </div>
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

          <div className="pt-4 pb-4 border-t border-b">
            <div className="flex items-center justify-center gap-3 py-3 px-4 bg-muted/50 rounded-lg">
              <Store className="h-6 w-6 text-primary" />
              <div className="flex-1">
                <p className="font-semibold text-sm">Google Play Store</p>
                <Badge variant="secondary" className="mt-1">Coming Soon</Badge>
              </div>
            </div>
          </div>

          <div className="pt-2">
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
