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
import { Badge } from '@/components/ui/badge';
import { toast } from '@/hooks/use-toast';
import { Loader2, Store, UtensilsCrossed, Check, Plus, Trash2, ArrowRight, CheckCircle2 } from 'lucide-react';

type Step = 1 | 2;

interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  description: string | null;
}

const VendorProfileSetup = () => {
  const { user, isVendorOwner, vendorIds, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [vendor, setVendor] = useState<any>(null);
  const [step, setStep] = useState<Step>(1);

  // Step 1: Profile form
  const [formData, setFormData] = useState({
    place: '',
    address: '',
    owner_name: '',
    description: '',
    opening_hours: '',
    delivery_available: false,
    delivery_fee: '0',
  });

  // Step 2: Menu items
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [itemForm, setItemForm] = useState({
    name: '',
    price: '',
    category: '',
    description: '',
  });
  const [addingItem, setAddingItem] = useState(false);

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

      setVendor(data);
      setFormData(prev => ({
        ...prev,
        place: data.place || '',
        address: data.address || '',
        owner_name: data.owner_name || '',
        description: data.description || '',
        opening_hours: data.opening_hours_text || '',
        delivery_available: data.delivery_available || false,
        delivery_fee: String(data.delivery_fee || 0),
      }));

      // If profile already complete, jump to step 2
      if (data.place) {
        const { data: items } = await supabase
          .from('menu_items')
          .select('id, name, price, category, description')
          .eq('vendor_id', vendorIds[0])
          .order('created_at', { ascending: true });
        setMenuItems(items || []);
        setStep(2);
      }
      setLoading(false);
    };

    fetchVendor();
  }, [user, authLoading, isVendorOwner, vendorIds, navigate]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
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

      toast({ title: 'Profile saved!', description: 'Now add at least one menu item to start receiving orders.' });
      setStep(2);
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to save profile.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim() || !itemForm.price || !itemForm.category.trim()) {
      toast({ variant: 'destructive', title: 'Validation', description: 'Name, price and category are required.' });
      return;
    }

    setAddingItem(true);
    try {
      const { data, error } = await supabase
        .from('menu_items')
        .insert({
          vendor_id: vendorIds[0],
          name: itemForm.name.trim(),
          price: parseFloat(itemForm.price),
          category: itemForm.category.trim(),
          description: itemForm.description.trim() || null,
          is_available: true,
        })
        .select('id, name, price, category, description')
        .single();

      if (error) throw error;

      setMenuItems(prev => [...prev, data]);
      setItemForm({ name: '', price: '', category: '', description: '' });
      toast({ title: 'Item added', description: `${data.name} added to your menu.` });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to add item.' });
    } finally {
      setAddingItem(false);
    }
  };

  const handleDeleteItem = async (id: string) => {
    try {
      const { error } = await supabase.from('menu_items').delete().eq('id', id);
      if (error) throw error;
      setMenuItems(prev => prev.filter(i => i.id !== id));
      toast({ title: 'Removed', description: 'Menu item removed.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to delete.' });
    }
  };

  const handleFinish = () => {
    if (menuItems.length === 0) {
      toast({ variant: 'destructive', title: 'Add at least one item', description: 'Please add at least one menu item before continuing.' });
      return;
    }
    toast({ title: 'All set!', description: 'You can now manage your orders.' });
    navigate('/orders');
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
        <div className="flex items-center gap-3 mb-6">
          <Store className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Set Up Your Store</h1>
            <p className="text-muted-foreground">
              Welcome, {vendor?.business_name}! Complete the steps below.
            </p>
          </div>
        </div>

        {/* Stepper */}
        <div className="flex items-center justify-center gap-2 mb-8">
          <StepBadge active={step === 1} done={step > 1} number={1} label="Profile" icon={Store} />
          <div className={`h-0.5 w-12 ${step > 1 ? 'bg-primary' : 'bg-muted'}`} />
          <StepBadge active={step === 2} done={false} number={2} label="Menu" icon={UtensilsCrossed} />
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle>Step 1: Store Details</CardTitle>
              <CardDescription>These details will be visible to your customers</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="place">Place <span className="text-destructive">*</span></Label>
                    <Input id="place" name="place" value={formData.place} onChange={handleInputChange} placeholder="e.g., Johannesburg" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="address">Address</Label>
                    <Input id="address" name="address" value={formData.address} onChange={handleInputChange} placeholder="Full address" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="owner_name">Owner Name</Label>
                    <Input id="owner_name" name="owner_name" value={formData.owner_name} onChange={handleInputChange} placeholder="Your name" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="opening_hours">Opening Hours</Label>
                    <Input id="opening_hours" name="opening_hours" value={formData.opening_hours} onChange={handleInputChange} placeholder="e.g., Mon-Fri 8am-6pm" />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description</Label>
                  <Textarea id="description" name="description" value={formData.description} onChange={handleInputChange} placeholder="Brief description" rows={3} />
                </div>

                <div className="flex items-center gap-3">
                  <Switch
                    id="delivery_available"
                    checked={formData.delivery_available}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, delivery_available: checked }))}
                  />
                  <Label htmlFor="delivery_available" className="cursor-pointer">Delivery Available</Label>
                </div>

                {formData.delivery_available && (
                  <div className="space-y-2">
                    <Label htmlFor="delivery_fee">Delivery Fee (R)</Label>
                    <Input id="delivery_fee" name="delivery_fee" type="number" step="0.01" min="0" value={formData.delivery_fee} onChange={handleInputChange} />
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <><Loader2 className="h-4 w-4 animate-spin mr-2" />Saving...</>
                  ) : (
                    <>Continue to Menu Setup<ArrowRight className="h-4 w-4 ml-2" /></>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Step 2: Add Your Menu Items</CardTitle>
                <CardDescription>Add at least one item so customers can order from you</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddMenuItem} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="item_name">Item Name <span className="text-destructive">*</span></Label>
                      <Input id="item_name" value={itemForm.name} onChange={(e) => setItemForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g., Classic Kota" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="item_price">Price (R) <span className="text-destructive">*</span></Label>
                      <Input id="item_price" type="number" step="0.01" min="0" value={itemForm.price} onChange={(e) => setItemForm(p => ({ ...p, price: e.target.value }))} placeholder="e.g., 45.00" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="item_category">Category <span className="text-destructive">*</span></Label>
                      <Input id="item_category" value={itemForm.category} onChange={(e) => setItemForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g., Kotas, Drinks" required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="item_desc">Description</Label>
                      <Input id="item_desc" value={itemForm.description} onChange={(e) => setItemForm(p => ({ ...p, description: e.target.value }))} placeholder="Optional" />
                    </div>
                  </div>
                  <Button type="submit" variant="secondary" className="w-full" disabled={addingItem}>
                    {addingItem ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Adding...</> : <><Plus className="h-4 w-4 mr-2" />Add Item</>}
                  </Button>
                </form>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Your Menu</span>
                  <Badge variant="secondary">{menuItems.length} item{menuItems.length === 1 ? '' : 's'}</Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {menuItems.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-6">No items yet. Add your first item above.</p>
                ) : (
                  <ul className="space-y-2">
                    {menuItems.map(item => (
                      <li key={item.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                        <div>
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.category} • R{Number(item.price).toFixed(2)}</p>
                        </div>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item.id)}>
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>

            <Button onClick={handleFinish} className="w-full" disabled={menuItems.length === 0}>
              <CheckCircle2 className="h-4 w-4 mr-2" />
              Finish Setup & Go to Orders
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

const StepBadge = ({ active, done, number, label, icon: Icon }: { active: boolean; done: boolean; number: number; label: string; icon: any }) => (
  <div className="flex flex-col items-center gap-1">
    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${
      done ? 'bg-primary border-primary text-primary-foreground' :
      active ? 'border-primary text-primary' : 'border-muted text-muted-foreground'
    }`}>
      {done ? <Check className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
    </div>
    <span className={`text-xs font-medium ${active || done ? 'text-foreground' : 'text-muted-foreground'}`}>
      Step {number}: {label}
    </span>
  </div>
);

export default VendorProfileSetup;
