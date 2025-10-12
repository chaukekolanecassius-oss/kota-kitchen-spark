import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Bell, BellOff } from 'lucide-react';
import { usePushNotifications } from '@/hooks/usePushNotifications';

export const NotificationSettings = () => {
  const { permission, isSupported, requestPermission, unsubscribe } = usePushNotifications();

  const isEnabled = permission === 'granted';
  const isBlocked = permission === 'denied';

  const handleToggle = async (checked: boolean) => {
    if (checked) {
      await requestPermission();
    } else {
      await unsubscribe();
    }
  };

  if (!isSupported) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellOff className="h-5 w-5" />
            Push Notifications Not Available
          </CardTitle>
          <CardDescription>
            Your device or browser doesn't support push notifications
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Bell className="h-5 w-5" />
          Push Notifications
        </CardTitle>
        <CardDescription>
          Get notified about order updates and special offers
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Label htmlFor="notifications" className="cursor-pointer">
            Enable push notifications
          </Label>
          <Switch
            id="notifications"
            checked={isEnabled}
            onCheckedChange={handleToggle}
            disabled={isBlocked}
          />
        </div>

        {isBlocked && (
          <p className="text-sm text-muted-foreground">
            Notifications are blocked. Please enable them in your browser settings.
          </p>
        )}

        {!isEnabled && !isBlocked && (
          <Button onClick={requestPermission} className="w-full">
            Enable Notifications
          </Button>
        )}
      </CardContent>
    </Card>
  );
};
