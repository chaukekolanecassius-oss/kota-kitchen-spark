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
          maxWidth: '540px',
          gap: '16px',
          padding: 'clamp(22px, 6vw, 36px) clamp(18px, 5vw, 32px)',
          borderRadius: '28px',
          background: 'rgba(255, 255, 255, 0.82)',
          backdropFilter: 'blur(14px)',
          WebkitBackdropFilter: 'blur(14px)',
          boxShadow: '0 24px 60px -20px rgba(0,0,0,0.35)',
          border: '1px solid rgba(255,255,255,0.6)',
        }}
      >
        <img
          src="https://demo.wpbeaveraddons.com/wp-content/uploads/2018/02/main-vector.png"
          alt="Maintenance illustration"
          style={{ width: 'min(280px, 62%)', height: 'auto', display: 'block' }}
        />

        <span
          style={{
            fontWeight: 700,
            fontSize: '12px',
            letterSpacing: '0.18em',
            textTransform: 'uppercase',
            color: '#0f9b63',
            fontFamily: 'sans-serif',
            padding: '6px 14px',
            borderRadius: '999px',
            background: 'rgba(15, 155, 99, 0.12)',
          }}
        >
          We Are Coming Soon
        </span>

        <h1
          style={{
            color: '#0b0b0b',
            fontFamily: 'sans-serif',
            fontWeight: 800,
            fontSize: 'clamp(23px, 5.6vw, 34px)',
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            margin: 0,
            wordBreak: 'break-word',
          }}
        >
          Kota Kings SA is under maintenance
        </h1>

        <p
          style={{
            color: '#3f3f46',
            fontFamily: 'sans-serif',
            fontWeight: 400,
            fontSize: 'clamp(15px, 3.6vw, 17px)',
            lineHeight: 1.65,
            margin: 0,
            maxWidth: '420px',
          }}
        >
          {settings.maintenance_message ||
            'We are polishing things up to serve you better. Please check back in a few minutes.'}
        </p>

        <Button
          onClick={() => {
            setLoading(true);
            fetchSettings();
          }}
          className="mt-1 gap-2 px-7 h-12 text-base font-semibold shadow-lg"
          style={{ backgroundColor: '#0f9b63', color: '#fff' }}
        >
          <RefreshCw className="h-4 w-4" />
          Check Again
        </Button>

        <span style={{ fontSize: '13px', color: '#6b7280', fontFamily: 'sans-serif' }}>
          Need help? kotakingsza@gmail.com
        </span>
      </div>

    </div>
  );
}
