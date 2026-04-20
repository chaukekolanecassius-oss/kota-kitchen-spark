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
        minHeight: '100vh',
        display: 'flex',
        flexFlow: 'column nowrap',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundImage: 'url(https://demo.wpbeaveraddons.com/wp-content/uploads/2018/02/main-1.jpg)',
        backgroundRepeat: 'no-repeat',
        backgroundPosition: 'center center',
        backgroundAttachment: 'scroll',
        backgroundSize: 'cover',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          flexWrap: 'nowrap',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          padding: '15px',
        }}
      >
        <img
          src="https://demo.wpbeaveraddons.com/wp-content/uploads/2018/02/main-vector.png"
          alt="maintenance"
          style={{ width: 'auto', maxWidth: '100%' }}
        />

        <span
          style={{
            fontWeight: 500,
            fontSize: '20px',
            color: '#000000',
            marginTop: '30px',
            textAlign: 'center',
            fontFamily: 'sans-serif',
          }}
        >
          WE ARE COMING SOON
        </span>

        <h3
          style={{
            color: '#000000',
            fontFamily: 'sans-serif',
            fontWeight: 700,
            fontSize: '40px',
            marginTop: '10px',
            marginBottom: '10px',
            textAlign: 'center',
            display: 'block',
            wordBreak: 'break-word',
          }}
        >
          The Kota Kings SA App is Under Maintenance!
        </h3>

        <p
          style={{
            color: '#000000',
            fontFamily: '"Poppins", sans-serif',
            fontWeight: 400,
            fontSize: '18px',
            marginTop: '10px',
            marginBottom: '0px',
            textAlign: 'center',
            maxWidth: '600px',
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
          className="mt-8 gap-2"
          style={{ backgroundColor: 'rgba(255,255,255,0.85)', color: '#000' }}
        >
          <RefreshCw className="h-4 w-4" />
          Check Again
        </Button>
      </div>
    </div>
  );
}
