import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loader2, Clock, CheckCircle2, XCircle, Store, MapPin, Phone, Mail } from 'lucide-react';

interface VendorApp {
  id: string;
  business_name: string;
  status: string;
  category: string | null;
  description: string | null;
  province: string | null;
  town: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  logo_url: string | null;
  photo_urls: string[] | null;
  admin_notes: string | null;
  created_at: string;
}

const ApplicationStatus = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading } = useAuth();
  const [loading, setLoading] = useState(true);
  const [vendor, setVendor] = useState<VendorApp | null>(null);

  useEffect(() => {
    const load = async () => {
      if (!user || !profile?.email) {
        setLoading(false);
        return;
      }
      const { data, error } = await supabase
        .from('vendors')
        .select('id,business_name,status,category,description,province,town,address,phone,email,logo_url,photo_urls,admin_notes,created_at')
        .ilike('email', profile.email)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!error && data) setVendor(data as VendorApp);
      setLoading(false);
    };
    if (!authLoading) load();
  }, [user, profile, authLoading]);

  if (authLoading || loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  if (!vendor) {
    return (
      <div className="container max-w-2xl mx-auto px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>No Business Application Found</CardTitle>
            <CardDescription>You haven't submitted a business application yet.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate('/register-business')} className="w-full">
              Register Your Business
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const statusConfig: Record<string, { label: string; icon: any; className: string; message: string }> = {
    pending: {
      label: 'Pending Review', icon: Clock, className: 'bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/30',
      message: 'Your application is under review. We\'ll notify you by email once a decision is made.',
    },
    approved: {
      label: 'Approved', icon: CheckCircle2, className: 'bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/30',
      message: 'Congratulations! Your business has been approved. You can now manage your store.',
    },
    rejected: {
      label: 'Not Approved', icon: XCircle, className: 'bg-destructive/15 text-destructive border-destructive/30',
      message: 'Your application was not approved. Please review the admin notes below and feel free to resubmit.',
    },
  };
  const cfg = statusConfig[vendor.status] || statusConfig.pending;
  const StatusIcon = cfg.icon;

  return (
    <div className="container max-w-3xl mx-auto px-4 py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold mb-2">Business Application</h1>
      <p className="text-muted-foreground mb-6 text-sm">Submitted {new Date(vendor.created_at).toLocaleString()}</p>

      <Card className={`mb-6 border-2 ${cfg.className}`}>
        <CardContent className="pt-6">
          <div className="flex items-start gap-4">
            <StatusIcon className="w-8 h-8 flex-shrink-0" />
            <div className="flex-1">
              <Badge className={cfg.className + ' mb-2'} variant="outline">{cfg.label}</Badge>
              <p className="text-sm">{cfg.message}</p>
              {vendor.status === 'rejected' && vendor.admin_notes && (
                <div className="mt-3 p-3 rounded-md bg-background/60">
                  <p className="text-xs font-semibold mb-1">Admin notes:</p>
                  <p className="text-sm whitespace-pre-wrap">{vendor.admin_notes}</p>
                </div>
              )}
              {vendor.status === 'approved' && (
                <>
                  <div className="mt-3 rounded-md border border-yellow-300 bg-yellow-50 p-3 text-sm text-yellow-900">
                    <p className="font-semibold mb-1">⚠️ 14-Day Activity Policy</p>
                    <p>
                      Stores inactive for more than <strong>14 days</strong> after registration are automatically unregistered and removed from the Kota Kings SA platform. Start managing your menu, orders, or store profile within this period to keep your store active.
                    </p>
                  </div>
                  <Button className="mt-3" onClick={() => navigate('/orders')}>Go to Store Dashboard</Button>
                </>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2"><Store className="w-5 h-5" />{vendor.business_name}</CardTitle>
          {vendor.category && <CardDescription>{vendor.category}</CardDescription>}
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          {vendor.description && <p className="text-muted-foreground">{vendor.description}</p>}
          {(vendor.address || vendor.town) && (
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 mt-0.5 text-muted-foreground flex-shrink-0" />
              <span>{[vendor.address, vendor.town, vendor.province].filter(Boolean).join(', ')}</span>
            </div>
          )}
          {vendor.phone && <div className="flex items-center gap-2"><Phone className="w-4 h-4 text-muted-foreground" />{vendor.phone}</div>}
          {vendor.email && <div className="flex items-center gap-2"><Mail className="w-4 h-4 text-muted-foreground" />{vendor.email}</div>}

          {vendor.logo_url && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Logo</p>
              <img src={vendor.logo_url} alt="Logo" className="w-24 h-24 object-cover rounded-md border" />
            </div>
          )}
          {vendor.photo_urls && vendor.photo_urls.length > 0 && (
            <div className="pt-2">
              <p className="text-xs font-semibold text-muted-foreground mb-1">Photos</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {vendor.photo_urls.map((u, i) => (
                  <img key={i} src={u} alt={`Photo ${i + 1}`} className="aspect-square object-cover rounded-md border" />
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ApplicationStatus;
