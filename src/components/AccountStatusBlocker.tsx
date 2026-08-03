import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Ban, ShieldOff, UserX, AlertTriangle } from 'lucide-react';
import { format } from 'date-fns';

interface AccountStatus {
  status: string;
  reason: string | null;
  suspended_until: string | null;
}

export function AccountStatusBlocker({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [accountStatus, setAccountStatus] = useState<AccountStatus | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      checkAccountStatus();
    } else {
      setLoading(false);
      setAccountStatus(null);
    }
  }, [user]);

  const checkAccountStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_account_status')
        .select('status, reason, suspended_until')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) {
        console.error('Error checking account status:', error);
        setAccountStatus(null);
      } else {
        setAccountStatus(data);
      }
    } catch (error) {
      console.error('Error checking account status:', error);
      setAccountStatus(null);
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  if (loading) {
    return null; // Or a loading spinner
  }

  // If no status record or status is active, show children
  if (!accountStatus || accountStatus.status === 'active') {
    return <>{children}</>;
  }

  const statusConfig = {
    suspended: {
      icon: ShieldOff,
      title: 'Account Suspended',
      description: 'Your account has been temporarily suspended.',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
    banned: {
      icon: Ban,
      title: 'Account Banned',
      description: 'Your account has been permanently banned from this platform.',
      color: 'text-destructive',
      bgColor: 'bg-destructive/10',
      borderColor: 'border-destructive/20',
    },
    blocked: {
      icon: UserX,
      title: 'Account Blocked',
      description: 'Your account has been blocked from accessing certain features.',
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10',
      borderColor: 'border-emerald-500/20',
    },
  };

  const config = statusConfig[accountStatus.status as keyof typeof statusConfig] || statusConfig.blocked;
  const Icon = config.icon;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background to-muted p-4">
      <Card className={`max-w-md w-full ${config.bgColor} ${config.borderColor} border-2`}>
        <CardHeader className="text-center pb-4">
          <div className={`mx-auto w-16 h-16 rounded-full ${config.bgColor} flex items-center justify-center mb-4`}>
            <Icon className={`h-8 w-8 ${config.color}`} />
          </div>
          <CardTitle className={`text-2xl ${config.color}`}>{config.title}</CardTitle>
          <CardDescription className="text-base">
            {config.description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {accountStatus.reason && (
            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm font-medium text-muted-foreground mb-1">Reason</p>
              <p className="text-sm">{accountStatus.reason}</p>
            </div>
          )}

          {accountStatus.status === 'suspended' && accountStatus.suspended_until && (
            <div className="rounded-lg bg-muted p-4">
              <p className="text-sm font-medium text-muted-foreground mb-1">Suspended Until</p>
              <p className="text-sm font-medium">
                {format(new Date(accountStatus.suspended_until), 'PPPP')}
              </p>
            </div>
          )}

          <div className="flex items-start gap-3 rounded-lg bg-muted/50 p-4 border border-border">
            <AlertTriangle className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-sm text-muted-foreground">
              <p>
                If you believe this is a mistake, please contact our support team at{" "}
                <a 
                  href="mailto:kotakingsza@gmail.com" 
                  className="text-primary hover:underline font-medium"
                >
                  kotakingsza@gmail.com
                </a>
              </p>
            </div>
          </div>

          <Button 
            onClick={handleSignOut} 
            variant="outline" 
            className="w-full"
          >
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
