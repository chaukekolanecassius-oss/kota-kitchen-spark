import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { usePWAInstalled } from "@/hooks/usePWAInstalled";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Info } from "lucide-react";

const Settings = () => {
  const isInstalled = usePWAInstalled();
  const { permission, isSupported, requestPermission, unsubscribe, subscription } = usePushNotifications();

  const handlePushToggle = async (checked: boolean) => {
    if (checked) {
      await requestPermission();
    } else {
      await unsubscribe();
    }
  };

  if (!isInstalled) {
    return (
      <div className="container max-w-4xl mx-auto px-4 py-8">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            Settings are only available when the app is installed. Please install the app to access settings.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Push Notifications
          </CardTitle>
          <CardDescription>
            Manage your notification preferences for order updates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {!isSupported && (
            <Alert variant="destructive">
              <AlertDescription>
                Push notifications are not supported on this device
              </AlertDescription>
            </Alert>
          )}
          
          {isSupported && (
            <div className="flex items-center justify-between">
              <Label htmlFor="push-notifications" className="flex flex-col space-y-1">
                <span>Enable Push Notifications</span>
                <span className="font-normal text-sm text-muted-foreground">
                  Receive updates about your orders
                </span>
              </Label>
              <Switch
                id="push-notifications"
                checked={permission === 'granted' && !!subscription}
                onCheckedChange={handlePushToggle}
              />
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default Settings;
