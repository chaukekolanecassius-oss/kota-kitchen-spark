import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Store, Phone, Mail, MapPin, CheckCircle2, XCircle, Eye, RefreshCw, Inbox } from 'lucide-react';
import { toast } from 'sonner';

interface VendorApplication {
  id: string;
  vendor_id: string | null;
  business_name: string;
  owner_name: string | null;
  email: string | null;
  phone: string | null;
  category: string | null;
  description: string | null;
  province: string | null;
  town: string | null;
  address: string | null;
  landmark: string | null;
  logo_url: string | null;
  photo_urls: string[] | null;
  created_at: string;
  status: string;
}

export const PendingApplicationsCard = () => {
  const [apps, setApps] = useState<VendorApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [acting, setActing] = useState<Set<string>>(new Set());
  const [viewing, setViewing] = useState<VendorApplication | null>(null);
  const [rejecting, setRejecting] = useState<VendorApplication | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('business_applications')
      .select('id,vendor_id,business_name,owner_name,email,phone,category,description,province,town,address,landmark,logo_url,photo_urls,created_at,status')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });
    if (error) {
      console.error('Load pending apps error', error);
    } else {
      setApps((data || []) as VendorApplication[]);
    }
    setLoading(false);
  };

  useEffect(() => {
    load();

    const channel = supabase
      .channel('vendor-applications')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'business_applications' }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const setActingFor = (id: string, on: boolean) => {
    setActing(prev => {
      const next = new Set(prev);
      if (on) next.add(id); else next.delete(id);
      return next;
    });
  };

  const approve = async (app: VendorApplication) => {
    setActingFor(app.id, true);
    try {
      if (app.vendor_id) {
        const { error } = await supabase.from('vendors').update({ status: 'approved' }).eq('id', app.vendor_id);
        if (error) throw error;
      }
      const { error: appErr } = await supabase
        .from('business_applications')
        .update({ status: 'approved', reviewed_at: new Date().toISOString() })
        .eq('id', app.id);
      if (appErr) throw appErr;
      if (app.vendor_id) {
        supabase.functions.invoke('notify-business-application', { body: { event: 'approved', vendorId: app.vendor_id } }).catch(console.error);
      }
      toast.success(`${app.business_name} approved`);
      setApps(prev => prev.filter(a => a.id !== app.id));
    } catch (e: any) {
      toast.error(e.message || 'Approval failed');
    } finally {
      setActingFor(app.id, false);
    }
  };

  const reject = async () => {
    if (!rejecting) return;
    const target = rejecting;
    setActingFor(target.id, true);
    try {
      // Update the application status (always works for admins)
      const { error: appErr } = await supabase
        .from('business_applications')
        .update({
          status: 'rejected',
          admin_notes: rejectNotes || null,
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', target.id);
      if (appErr) throw appErr;

      // Best-effort: update linked vendor if present (don't block rejection on this)
      if (target.vendor_id) {
        const { error: vErr } = await supabase
          .from('vendors')
          .update({ status: 'rejected', admin_notes: rejectNotes || null })
          .eq('id', target.vendor_id);
        if (vErr) console.warn('Vendor update skipped:', vErr.message);

        supabase.functions
          .invoke('notify-business-application', { body: { event: 'rejected', vendorId: target.vendor_id, adminNotes: rejectNotes } })
          .catch(console.error);
      }

      toast.success(`${target.business_name} rejected`);
      setApps(prev => prev.filter(a => a.id !== target.id));
      setRejecting(null);
      setRejectNotes('');
    } catch (e: any) {
      toast.error(e.message || 'Rejection failed');
    } finally {
      setActingFor(target.id, false);
    }
  };

  return (
    <Card className="mb-6 border-2 border-kota-yellow/60 bg-kota-yellow/5">
      <CardHeader>
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <Inbox className="h-5 w-5 text-kota-red" />
            <CardTitle>Pending Business Applications</CardTitle>
            <Badge variant="secondary" className="ml-1">{apps.length}</Badge>
          </div>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-1 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
        <CardDescription>Review and act on new business signup requests.</CardDescription>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="flex items-center justify-center py-6">
            <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
          </div>
        ) : apps.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No pending applications.</p>
        ) : (
          <div className="space-y-3">
            {apps.map(app => (
              <div key={app.id} className="rounded-lg border bg-background p-3 sm:p-4">
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <Store className="h-4 w-4 text-kota-red flex-shrink-0" />
                      <span className="font-semibold truncate">{app.business_name}</span>
                      {app.category && <Badge variant="outline" className="text-xs">{app.category}</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground space-y-0.5">
                      {app.owner_name && <div>Owner: {app.owner_name}</div>}
                      {app.email && <div className="flex items-center gap-1"><Mail className="h-3 w-3" />{app.email}</div>}
                      {app.phone && <div className="flex items-center gap-1"><Phone className="h-3 w-3" />{app.phone}</div>}
                      {(app.address || app.town) && (
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" />
                          {[app.address, app.town, app.province].filter(Boolean).join(', ')}
                        </div>
                      )}
                      <div>Submitted: {new Date(app.created_at).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap">
                    <Button size="sm" variant="outline" onClick={() => setViewing(app)}>
                      <Eye className="h-4 w-4 mr-1" />View
                    </Button>
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white" disabled={acting.has(app.id)} onClick={() => approve(app)}>
                      <CheckCircle2 className="h-4 w-4 mr-1" />Approve
                    </Button>
                    <Button size="sm" variant="destructive" disabled={acting.has(app.id)} onClick={() => { setRejecting(app); setRejectNotes(''); }}>
                      <XCircle className="h-4 w-4 mr-1" />Reject
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* View dialog */}
      <Dialog open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{viewing?.business_name}</DialogTitle>
            <DialogDescription>Application details</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-3 text-sm">
              {viewing.description && <p className="text-muted-foreground whitespace-pre-wrap">{viewing.description}</p>}
              <div className="grid grid-cols-2 gap-3">
                <div><span className="font-semibold">Owner:</span> {viewing.owner_name || '—'}</div>
                <div><span className="font-semibold">Category:</span> {viewing.category || '—'}</div>
                <div><span className="font-semibold">Email:</span> {viewing.email || '—'}</div>
                <div><span className="font-semibold">Phone:</span> {viewing.phone || '—'}</div>
                <div className="col-span-2"><span className="font-semibold">Address:</span> {[viewing.address, viewing.town, viewing.province].filter(Boolean).join(', ') || '—'}</div>
                {viewing.landmark && <div className="col-span-2"><span className="font-semibold">Landmark:</span> {viewing.landmark}</div>}
              </div>
              {viewing.logo_url && (
                <div>
                  <p className="text-xs font-semibold mb-1">Logo</p>
                  <img src={viewing.logo_url} alt="Logo" className="w-24 h-24 object-cover rounded-md border" />
                </div>
              )}
              {viewing.photo_urls && viewing.photo_urls.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-1">Photos</p>
                  <div className="grid grid-cols-3 gap-2">
                    {viewing.photo_urls.map((u, i) => (
                      <img key={i} src={u} alt={`Photo ${i + 1}`} className="aspect-square object-cover rounded-md border" />
                    ))}
                  </div>
                </div>
              )}
              <div className="flex gap-2 pt-2">
                <Button className="flex-1 bg-green-600 hover:bg-green-700 text-white" onClick={() => { approve(viewing); setViewing(null); }}>
                  <CheckCircle2 className="h-4 w-4 mr-1" />Approve
                </Button>
                <Button variant="destructive" className="flex-1" onClick={() => { setRejecting(viewing); setViewing(null); setRejectNotes(''); }}>
                  <XCircle className="h-4 w-4 mr-1" />Reject
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject dialog */}
      <Dialog open={!!rejecting} onOpenChange={(o) => !o && setRejecting(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject {rejecting?.business_name}</DialogTitle>
            <DialogDescription>Add notes that will be sent to the applicant (optional).</DialogDescription>
          </DialogHeader>
          <Textarea
            value={rejectNotes}
            onChange={(e) => setRejectNotes(e.target.value)}
            placeholder="Reason for rejection..."
            rows={4}
          />
          <div className="flex gap-2 justify-end">
            <Button variant="outline" onClick={() => setRejecting(null)}>Cancel</Button>
            <Button variant="destructive" onClick={reject} disabled={rejecting ? acting.has(rejecting.id) : false}>
              Confirm Rejection
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
