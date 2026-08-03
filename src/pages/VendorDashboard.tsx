import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Store, Package, UtensilsCrossed, Ticket, Settings as SettingsIcon,
  MessageSquare, Banknote, Zap, ExternalLink, Loader2, Pencil, MapPin
} from 'lucide-react';

interface VendorRow {
  id: string;
  business_name: string;
  slug: string;
  status: string;
  is_load_shedding: boolean | null;
  logo_url: string | null;
  town: string | null;
  province: string | null;
  category: string | null;
}

const VendorDashboard = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, isVendorOwner, vendorIds } = useAuth();
  const [loading, setLoading] = useState(true);
  const [vendor, setVendor] = useState<VendorRow | null>(null);
  const [toggling, setToggling] = useState(false);
  const [todayOrders, setTodayOrders] = useState<number>(0);
  const [pendingOrders, setPendingOrders] = useState<number>(0);

  useEffect(() => {
    const load = async () => {
      if (!user || vendorIds.length === 0) {
        setLoading(false);
        return;
      }
      // Load the first vendor the user owns
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, slug, status, is_load_shedding, logo_url, town, province, category')
        .in('id', vendorIds)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!error && data) {
        setVendor(data as VendorRow);
        // Order stats (today + pending)
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const [{ count: todayCount }, { count: pendingCount }] = await Promise.all([
          supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('vendor_id', data.id)
            .gte('created_at', startOfDay.toISOString()),
          supabase
            .from('orders')
            .select('*', { count: 'exact', head: true })
            .eq('vendor_id', data.id)
            .in('status', ['pending', 'preparing']),
        ]);
        setTodayOrders(todayCount ?? 0);
        setPendingOrders(pendingCount ?? 0);
      }
      setLoading(false);
    };
    if (!authLoading) load();
  }, [user, authLoading, vendorIds]);

  const toggleLoadShedding = async (next: boolean) => {
    if (!vendor) return;
    setToggling(true);
    const { error } = await supabase
      .from('vendors')
      .update({ is_load_shedding: next })
      .eq('id', vendor.id);
    setToggling(false);
    if (error) {
      toast.error('Failed to update store status');
      return;
    }
    setVendor({ ...vendor, is_load_shedding: next });
    toast.success(next ? 'Store marked as offline (load shedding)' : 'Store is back online');
  };

  if (authLoading || loading) {
    return (
      <div className="container max-w-5xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-32 w-full" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      </div>
    );
  }

  if (!user) return <Navigate to="/auth" replace />;

  // Not a vendor owner at all → guide to register or check status
  if (!isVendorOwner || !vendor) {
    return (
      <div className="container max-w-2xl mx-auto px-4 py-10">
        <Card>
          <CardHeader>
            <CardTitle>Vendor Dashboard</CardTitle>
            <CardDescription>
              You don't have a store linked to your account yet.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Button onClick={() => navigate('/register-business')}>Register Your Business</Button>
            <Button variant="outline" onClick={() => navigate('/application-status')}>
              Check Application Status
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isApproved = vendor.status === 'approved';

  const cards: Array<{
    title: string;
    description: string;
    icon: any;
    to: string;
    accent?: string;
    badge?: string;
  }> = [
    {
      title: 'Incoming Orders',
      description: 'View and manage all orders for your store.',
      icon: Package,
      to: '/orders',
      accent: 'from-kota-green/15 to-transparent',
      badge: pendingOrders > 0 ? `${pendingOrders} active` : undefined,
    },
    {
      title: 'Menu Items',
      description: 'Add, edit, and price the items on your menu.',
      icon: UtensilsCrossed,
      to: '/vendors',
    },
    {
      title: 'Store Profile',
      description: 'Edit business name, photos, hours and contact info.',
      icon: Pencil,
      to: '/vendors',
    },
    {
      title: 'Customer Messages',
      description: 'Read and reply to inquiries from customers.',
      icon: MessageSquare,
      to: '/vendor/messages',
    },
    {
      title: 'Redeem Rewards',
      description: 'Validate customer reward codes at the till.',
      icon: Ticket,
      to: '/redeem-reward',
    },
    {
      title: 'Public Storefront',
      description: 'Open your live menu page as customers see it.',
      icon: ExternalLink,
      to: `/vendor/${vendor.slug}/menu`,
    },
    {
      title: 'EFT / Banking',
      description: 'Manage banking details for customer payments.',
      icon: Banknote,
      to: '/vendors',
    },
    {
      title: 'Account Settings',
      description: 'Profile, password, notifications.',
      icon: SettingsIcon,
      to: '/settings',
    },
  ];

  return (
    <div className="container max-w-6xl mx-auto px-4 py-6 sm:py-8 space-y-6">
      {/* Header */}
      <Card className="overflow-hidden border-2">
        <div className="bg-gradient-to-r from-kota-green/10 via-kota-green-light/10 to-transparent">
          <CardContent className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              {vendor.logo_url ? (
                <img
                  src={vendor.logo_url}
                  alt={vendor.business_name}
                  className="w-16 h-16 rounded-lg object-cover border flex-shrink-0"
                />
              ) : (
                <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                  <Store className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-bold truncate">{vendor.business_name}</h1>
                <div className="flex items-center gap-2 flex-wrap mt-1 text-sm text-muted-foreground">
                  {vendor.category && <span>{vendor.category}</span>}
                  {(vendor.town || vendor.province) && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {[vendor.town, vendor.province].filter(Boolean).join(', ')}
                    </span>
                  )}
                  <Badge variant={isApproved ? 'default' : 'secondary'} className="capitalize">
                    {vendor.status}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Open / Closed toggle */}
            {isApproved && (
              <div className="flex items-center gap-3 bg-background/70 rounded-lg px-4 py-3 border">
                <Zap className={`w-5 h-5 ${vendor.is_load_shedding ? 'text-destructive' : 'text-primary'}`} />
                <div className="flex-1">
                  <div className="text-sm font-semibold">
                    {vendor.is_load_shedding ? 'Store offline' : 'Store online'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {vendor.is_load_shedding ? 'Not accepting orders' : 'Accepting orders'}
                  </div>
                </div>
                <Switch
                  checked={!vendor.is_load_shedding}
                  onCheckedChange={(v) => toggleLoadShedding(!v)}
                  disabled={toggling}
                />
                {toggling && <Loader2 className="w-4 h-4 animate-spin" />}
              </div>
            )}
          </CardContent>
        </div>
      </Card>

      {/* Pending status banner */}
      {!isApproved && (
        <Card className="border-warning/40 bg-warning/5">
          <CardContent className="pt-6">
            <p className="text-sm">
              Your store is currently <strong>{vendor.status}</strong>. Some features will unlock once
              your application is approved.{' '}
              <Link to="/application-status" className="underline font-medium">
                View application status
              </Link>
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quick stats */}
      {isApproved && (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
          <StatCard label="Today's orders" value={todayOrders} icon={Package} />
          <StatCard label="Active now" value={pendingOrders} icon={Loader2} />
          <StatCard
            label="Storefront"
            value="Live"
            icon={ExternalLink}
            href={`/vendor/${vendor.slug}/menu`}
          />
        </div>
      )}

      {/* Action cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          const disabled = !isApproved && c.to !== '/settings';
          const Wrapper: any = disabled ? 'div' : Link;
          const wrapperProps = disabled ? {} : { to: c.to };
          return (
            <Wrapper
              key={c.title}
              {...wrapperProps}
              className={`group ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              <Card className={`h-full transition-all ${disabled ? '' : 'hover:shadow-lg hover:-translate-y-0.5 hover:border-primary/50'}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${c.accent || 'from-primary/10 to-transparent'} flex items-center justify-center`}>
                      <Icon className="w-5 h-5 text-primary" />
                    </div>
                    {c.badge && (
                      <Badge variant="destructive" className="text-xs">{c.badge}</Badge>
                    )}
                  </div>
                  <CardTitle className="text-base mt-3">{c.title}</CardTitle>
                  <CardDescription className="text-xs">{c.description}</CardDescription>
                </CardHeader>
              </Card>
            </Wrapper>
          );
        })}
      </div>
    </div>
  );
};

const StatCard = ({
  label, value, icon: Icon, href,
}: { label: string; value: string | number; icon: any; href?: string }) => {
  const inner = (
    <Card className="h-full">
      <CardContent className="p-4 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
          <Icon className="w-5 h-5 text-primary" />
        </div>
        <div className="min-w-0">
          <div className="text-xs text-muted-foreground truncate">{label}</div>
          <div className="text-lg font-bold leading-tight">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
  return href ? <Link to={href} className="hover:opacity-80 transition-opacity">{inner}</Link> : inner;
};

export default VendorDashboard;
