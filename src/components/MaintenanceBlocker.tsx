import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { RefreshCw } from 'lucide-react';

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

  if (!settings || !settings.maintenance_mode) {
    return <>{children}</>;
  }

  if (user?.email === SUPER_ADMIN_EMAIL) {
    return <>{children}</>;
  }

  return (
    <div
      className="maintenance-screen"
      style={{
        width: '100%',
        minHeight: '100dvh',
        display: 'flex',
        flexFlow: 'column nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundImage: 'url(https://demo.wpbeaveraddons.com/wp-content/uploads/2018/02/main-1.jpg)',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center center',
        backgroundAttachment: 'scroll',
        backgroundSize: 'cover',
        padding: 'max(env(safe-area-inset-top), 24px) 20px max(env(safe-area-inset-bottom), 24px)',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          width: '100%',
          maxWidth: '560px',
          gap: '18px',
        }}
      >
        <img
          src="https://demo.wpbeaveraddons.com/wp-content/uploads/2018/02/main-vector.png"
          alt="Maintenance illustration"
          style={{ width: 'min(320px, 72%)', height: 'auto', display: 'block' }}
        />

        <span
          style={{
            fontWeight: 600,
            fontSize: '14px',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: '#1a1a1a',
            fontFamily: 'sans-serif',
          }}
        >
          We Are Coming Soon
        </span>

        <h3
          style={{
            color: '#000000',
            fontFamily: 'sans-serif',
            fontWeight: 800,
            fontSize: 'clamp(24px, 6vw, 38px)',
            lineHeight: 1.2,
            margin: 0,
            wordBreak: 'break-word',
          }}
        >
          The Kota Kings SA App is Under Maintenance!
        </h3>

        <p
          style={{
            color: '#333333',
            fontFamily: 'sans-serif',
            fontWeight: 400,
            fontSize: 'clamp(15px, 3.6vw, 18px)',
            lineHeight: 1.6,
            margin: 0,
            maxWidth: '440px',
          }}
        >
          {settings.maintenance_message || 'We are currently updating the app. Please check back shortly.'}
        </p>

        <Button
          onClick={() => {
            setLoading(true);
            fetchSettings();
          }}
          variant="outline"
          className="mt-2 gap-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.9)', color: '#000' }}
        >
          <RefreshCw className="h-4 w-4" />
          Check Again
        </Button>
      </div>
    </div>
  );
}
