import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from '@/hooks/use-toast';
import { Store, Plus, Check, X, Loader2, MapPin, Phone, Clock, Building } from 'lucide-react';

// ONLY this email can access vendor management
const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

interface Vendor {
  id: string;
  business_name: string;
  place: string | null;
  address: string | null;
  owner_name: string | null;
  phone: string | null;
  description: string | null;
  opening_hours_text: string | null;
  delivery_available: boolean | null;
  status: string;
  created_at: string;
}

const VendorManagement = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    business_name: '',
    place: '',
    address: '',
    owner_name: '',
    phone: '',
    description: '',
    opening_hours: '',
    delivery_available: false,
  });

  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (!authLoading && user && !isSuperAdmin) {
      toast({
        variant: 'destructive',
        title: 'Access Denied',
        description: 'You do not have permission to access this page.',
      });
      navigate('/');
      return;
    }

    if (isSuperAdmin) {
      fetchVendors();
    }
  }, [user, authLoading, isSuperAdmin, navigate]);

  const fetchVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, place, address, owner_name, phone, description, opening_hours_text, delivery_available, status, created_at')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVendors(data || []);
    } catch (error: any) {
      console.error('Error fetching vendors:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to load vendors.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.business_name.trim() || !formData.place.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Business name and place are required.',
      });
      return;
    }

    setSubmitting(true);

    try {
      // Generate a slug from business name
      const slug = formData.business_name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') + '-' + Date.now();

      const { error } = await supabase.from('vendors').insert({
        business_name: formData.business_name.trim(),
        slug,
        place: formData.place.trim(),
        address: formData.address.trim() || null,
        owner_name: formData.owner_name.trim() || null,
        phone: formData.phone.trim() || null,
        description: formData.description.trim() || null,
        opening_hours_text: formData.opening_hours.trim() || null,
        delivery_available: formData.delivery_available,
        status: 'pending',
      });

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Vendor registered successfully.',
      });

      // Reset form
      setFormData({
        business_name: '',
        place: '',
        address: '',
        owner_name: '',
        phone: '',
        description: '',
        opening_hours: '',
        delivery_available: false,
      });

      // Refresh vendor list
      fetchVendors();
    } catch (error: any) {
      console.error('Error registering vendor:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to register vendor.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const updateVendorStatus = async (vendorId: string, newStatus: string) => {
    setUpdatingId(vendorId);

    try {
      const { error } = await supabase
        .from('vendors')
        .update({ status: newStatus })
        .eq('id', vendorId);

      if (error) throw error;

      toast({
        title: 'Success',
        description: `Vendor ${newStatus === 'approved' ? 'approved' : 'disabled'} successfully.`,
      });

      fetchVendors();
    } catch (error: any) {
      console.error('Error updating vendor:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update vendor status.',
      });
    } finally {
      setUpdatingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return <Badge className="bg-green-500 hover:bg-green-600">Approved</Badge>;
      case 'disabled':
        return <Badge variant="destructive">Disabled</Badge>;
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Store className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">Vendor Management</h1>
            <p className="text-muted-foreground">Register and manage vendors</p>
          </div>
        </div>

        <Tabs defaultValue="list" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="list">Vendor List</TabsTrigger>
            <TabsTrigger value="register">Register Vendor</TabsTrigger>
          </TabsList>

          {/* Vendor List Tab */}
          <TabsContent value="list" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>All Vendors</CardTitle>
                <CardDescription>
                  {vendors.length} vendor{vendors.length !== 1 ? 's' : ''} registered
                </CardDescription>
              </CardHeader>
              <CardContent>
                {vendors.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Store className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No vendors registered yet.</p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {vendors.map(vendor => (
                      <Card key={vendor.id} className="border">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <div className="flex items-center gap-2 mb-2">
                                <h3 className="font-semibold text-lg">{vendor.business_name}</h3>
                                {getStatusBadge(vendor.status)}
                              </div>
                              <div className="space-y-1 text-sm text-muted-foreground">
                                <div className="flex items-center gap-2">
                                  <MapPin className="h-4 w-4" />
                                  <span>{vendor.place}</span>
                                </div>
                                {vendor.phone && (
                                  <div className="flex items-center gap-2">
                                    <Phone className="h-4 w-4" />
                                    <span>{vendor.phone}</span>
                                  </div>
                                )}
                                {vendor.opening_hours_text && (
                                  <div className="flex items-center gap-2">
                                    <Clock className="h-4 w-4" />
                                    <span>{vendor.opening_hours_text}</span>
                                  </div>
                                )}
                                <div className="flex items-center gap-2">
                                  <Badge variant={vendor.delivery_available ? 'default' : 'outline'} className="text-xs">
                                    {vendor.delivery_available ? 'Delivery Available' : 'No Delivery'}
                                  </Badge>
                                </div>
                                <p className="text-xs mt-2">
                                  Created: {new Date(vendor.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              {vendor.status !== 'approved' && (
                                <Button
                                  size="sm"
                                  onClick={() => updateVendorStatus(vendor.id, 'approved')}
                                  disabled={updatingId === vendor.id}
                                  className="gap-1"
                                >
                                  {updatingId === vendor.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Check className="h-4 w-4" />
                                  )}
                                  Approve
                                </Button>
                              )}
                              {vendor.status !== 'disabled' && (
                                <Button
                                  size="sm"
                                  variant="destructive"
                                  onClick={() => updateVendorStatus(vendor.id, 'disabled')}
                                  disabled={updatingId === vendor.id}
                                  className="gap-1"
                                >
                                  {updatingId === vendor.id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <X className="h-4 w-4" />
                                  )}
                                  Disable
                                </Button>
                              )}
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Register Vendor Tab */}
          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  Register New Vendor
                </CardTitle>
                <CardDescription>
                  Add a new vendor to the system
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="business_name">
                        Business Name <span className="text-destructive">*</span>
                      </Label>
                      <Input
                        id="business_name"
                        name="business_name"
                        value={formData.business_name}
                        onChange={handleInputChange}
                        placeholder="Enter business name"
                        required
                      />
                    </div>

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
                        placeholder="Owner's name (optional)"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number</Label>
                      <Input
                        id="phone"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        placeholder="Contact number (optional)"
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
                      placeholder="Brief description of the vendor (optional)"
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

                  <Button type="submit" className="w-full md:w-auto" disabled={submitting}>
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Registering...
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4 mr-2" />
                        Register Vendor
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default VendorManagement;
