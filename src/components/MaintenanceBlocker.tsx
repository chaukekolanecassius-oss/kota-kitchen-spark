import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Wrench, RefreshCw } from 'lucide-react';

const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

interface MaintenanceSettings {
  maintenance_mode: boolean;
  maintenance_message: string | null;
}

export function MaintenanceBlocker({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [settings, setSettings] = useState<MaintenanceSettings | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('app_settings')
        .select('maintenance_mode, maintenance_message')
        .limit(1)
        .single();

      if (error) {
        console.error('Error fetching app settings:', error);
        setSettings(null);
      } else {
        setSettings(data);
      }
    } catch (err) {
      console.error('Error fetching app settings:', err);
      setSettings(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  if (loading) return null;

  // No settings or maintenance off → show app
  if (!settings || !settings.maintenance_mode) {
    return <>{children}</>;
  }

  // Super admin bypasses maintenance
  if (user?.email === SUPER_ADMIN_EMAIL) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className="max-w-md w-full border-2 border-primary/20 bg-primary/5">
        <CardHeader className="text-center pb-4">
          <div className="mx-auto w-20 h-20 rounded-full bg-primary/10 flex items-center justify-center mb-4">
            <Wrench className="h-10 w-10 text-primary animate-pulse" />
          </div>
          <CardTitle className="text-2xl text-primary">App Under Maintenance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6 text-center">
          <p className="text-muted-foreground text-base leading-relaxed">
            {settings.maintenance_message || 'We are currently updating the app. Please check back shortly.'}
          </p>
          <Button
            onClick={() => {
              setLoading(true);
              fetchSettings();
            }}
            variant="outline"
            className="gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Check Again
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
