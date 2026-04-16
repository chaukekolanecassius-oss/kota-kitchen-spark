import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { toast } from '@/hooks/use-toast';
import { Loader2, Store } from 'lucide-react';

const VendorProfileSetup = () => {
  const { user, isVendorOwner, vendorIds, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [vendor, setVendor] = useState<any>(null);
  const [formData, setFormData] = useState({
    place: '',
    address: '',
    owner_name: '',
    description: '',
    opening_hours: '',
    delivery_available: false,
    delivery_fee: '0',
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) { navigate('/auth'); return; }
    if (!isVendorOwner || vendorIds.length === 0) { navigate('/'); return; }

    const fetchVendor = async () => {
      const { data, error } = await supabase
        .from('vendors')
        .select('*')
        .eq('id', vendorIds[0])
        .single();

      if (error || !data) {
        navigate('/');
        return;
      }

      // If profile already complete, go to orders
      if (data.place) {
        navigate('/orders');
        return;
      }

      setVendor(data);
      setFormData(prev => ({
        ...prev,
        owner_name: data.owner_name || '',
      }));
      setLoading(false);
    };

    fetchVendor();
  }, [user, authLoading, isVendorOwner, vendorIds, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.place.trim()) {
      toast({ variant: 'destructive', title: 'Error', description: 'Place is required.' });
      return;
    }

    setSubmitting(true);
    try {
      const slug = formData.place.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

      const { error } = await supabase
        .from('vendors')
        .update({
          place: formData.place.trim(),
          address: formData.address.trim() || null,
          owner_name: formData.owner_name.trim() || null,
          description: formData.description.trim() || null,
          opening_hours_text: formData.opening_hours.trim() || null,
          delivery_available: formData.delivery_available,
          delivery_fee: formData.delivery_available ? parseFloat(formData.delivery_fee) || 0 : 0,
          slug: slug || vendor.slug,
        })
        .eq('id', vendorIds[0]);

      if (error) throw error;

      toast({ title: 'Profile complete!', description: 'Your store profile has been set up successfully.' });
      navigate('/orders');
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to save profile.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container max-w-2xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Store className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Complete Your Store Profile</h1>
            <p className="text-muted-foreground">
              Welcome, {vendor?.business_name}! Fill in your store details to get started.
            </p>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Store Details</CardTitle>
            <CardDescription>
              These details will be visible to your customers
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="place">
                    Place <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="place"
                    name="place"
                    value={formData.place}
                    onChange={handleInputChange}
                    placeholder="e.g., Johannesburg, Pretoria"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    value={formData.address}
                    onChange={handleInputChange}
                    placeholder="Full address (optional)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="owner_name">Owner Name</Label>
                  <Input
                    id="owner_name"
                    name="owner_name"
                    value={formData.owner_name}
                    onChange={handleInputChange}
                    placeholder="Your name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="opening_hours">Opening Hours</Label>
                  <Input
                    id="opening_hours"
                    name="opening_hours"
                    value={formData.opening_hours}
                    onChange={handleInputChange}
                    placeholder="e.g., Mon-Fri 8am-6pm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleInputChange}
                  placeholder="Brief description of your store (optional)"
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="delivery_available"
                  checked={formData.delivery_available}
                  onCheckedChange={(checked) =>
                    setFormData(prev => ({ ...prev, delivery_available: checked }))
                  }
                />
                <Label htmlFor="delivery_available" className="cursor-pointer">
                  Delivery Available
                </Label>
              </div>

              {formData.delivery_available && (
                <div className="space-y-2">
                  <Label htmlFor="delivery_fee">Delivery Fee (R)</Label>
                  <Input
                    id="delivery_fee"
                    name="delivery_fee"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.delivery_fee}
                    onChange={handleInputChange}
                    placeholder="e.g., 15.00"
                  />
                </div>
              )}

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Saving...
                  </>
                ) : (
                  'Complete Setup'
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default VendorProfileSetup;
