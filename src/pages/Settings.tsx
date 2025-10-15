import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { usePWAInstalled } from "@/hooks/usePWAInstalled";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Info, Palette, FileText, Shield, HelpCircle, Mail } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Separator } from "@/components/ui/separator";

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

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
            <CardDescription>
              Customize the look and feel of the app
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Label htmlFor="theme-toggle" className="flex flex-col space-y-1">
                <span>Dark Mode</span>
                <span className="font-normal text-sm text-muted-foreground">
                  Switch between light and dark theme
                </span>
              </Label>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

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

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Legal & Privacy
            </CardTitle>
            <CardDescription>
              View our policies and legal documents
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/terms">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Terms and Conditions
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="outline" className="w-full justify-start">
                <Shield className="h-4 w-4 mr-2" />
                Privacy Policy
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Support & Information
            </CardTitle>
            <CardDescription>
              Get help and learn more about us
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/about">
              <Button variant="outline" className="w-full justify-start">
                <Info className="h-4 w-4 mr-2" />
                About Kota Kings
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" className="w-full justify-start">
                <Mail className="h-4 w-4 mr-2" />
                Contact Us
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Separator className="my-6" />
        
        <div className="text-center text-sm text-muted-foreground">
          <p>Kota Kings © 2025. All rights reserved.</p>
          <p className="mt-1">Version 1.0.0</p>
        </div>
      </div>
    </div>
  );
};

export default Settings;
