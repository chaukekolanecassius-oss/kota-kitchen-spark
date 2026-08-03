import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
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
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from '@/components/ui/dialog';

import { Store, Plus, Check, X, Loader2, MapPin, Phone, Clock, Image, Upload, Trash2, UtensilsCrossed, Eye, ExternalLink, Pencil, CreditCard, Banknote, Zap, Wrench } from 'lucide-react';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { VendorEFTDialog } from '@/components/VendorEFTDialog';
import { LoadSheddingDialog } from '@/components/LoadSheddingDialog';
import { PendingApplicationsCard } from '@/components/PendingApplicationsCard';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

// No-op toast for silent operation
const toast = (_: any) => {};

// ONLY this email can access vendor management
const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  place: string | null;
  address: string | null;
  owner_name: string | null;
  phone: string | null;
  description: string | null;
  opening_hours_text: string | null;
  delivery_available: boolean | null;
  delivery_fee: number | null;
  status: string;
  created_at: string;
  logo_url: string | null;
  banner_url: string | null;
  hero_url: string | null;
  eft_bank_name: string | null;
  eft_account_name: string | null;
  eft_account_number: string | null;
  eft_branch_code: string | null;
  is_load_shedding: boolean | null;
}

interface MenuItem {
  id: string;
  vendor_id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_available: boolean;
}

// Helper: parse image_url field which may be a JSON array or single URL
const parseItemImages = (imageUrl: string | null): string[] => {
  if (!imageUrl) return [];
  try {
    const parsed = JSON.parse(imageUrl);
    if (Array.isArray(parsed)) return parsed;
  } catch {}
  return [imageUrl];
};

const serializeItemImages = (urls: string[]): string | null => {
  if (urls.length === 0) return null;
  if (urls.length === 1) return urls[0];
  return JSON.stringify(urls);
};

const VendorManagement = () => {
  const { user, loading: authLoading, isVendorOwner, vendorIds } = useAuth();
  const navigate = useNavigate();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [rejectingVendor, setRejectingVendor] = useState<Vendor | null>(null);
  const [rejectNotes, setRejectNotes] = useState('');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuImages, setMenuImages] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [menuDialogOpen, setMenuDialogOpen] = useState(false);
  const [addItemDialogOpen, setAddItemDialogOpen] = useState(false);
  const menuImageInputRef = useRef<HTMLInputElement>(null);
  const [vendorCardSettings, setVendorCardSettings] = useState<Record<string, boolean>>({});
  const [togglingCardPayment, setTogglingCardPayment] = useState<string | null>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);

  // Form state
  const [formData, setFormData] = useState({
    business_name: '',
    place: '',
    address: '',
    owner_name: '',
    phone: '',
    email: '',
    description: '',
    opening_hours: '',
    delivery_available: false,
    delivery_fee: '',
  });

  // Menu item form
  const [menuItemForm, setMenuItemForm] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    is_available: true,
    image_urls: [] as string[],
  });
  const [uploadingItemImage, setUploadingItemImage] = useState(false);
  const menuItemImageInputRef = useRef<HTMLInputElement>(null);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editItemDialogOpen, setEditItemDialogOpen] = useState(false);
  const [deletingVendorId, setDeletingVendorId] = useState<string | null>(null);
  
  // EFT dialog state
  const [eftDialogOpen, setEftDialogOpen] = useState(false);
  const [eftVendor, setEftVendor] = useState<Vendor | null>(null);
  
  // Load shedding dialog state
  const [loadSheddingDialogOpen, setLoadSheddingDialogOpen] = useState(false);
  const [loadSheddingVendor, setLoadSheddingVendor] = useState<Vendor | null>(null);

  // Edit vendor state
  const [editVendorDialogOpen, setEditVendorDialogOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState<Vendor | null>(null);
  const [editVendorForm, setEditVendorForm] = useState({
    business_name: '',
    place: '',
    address: '',
    owner_name: '',
    phone: '',
    email: '',
    description: '',
    opening_hours_text: '',
    delivery_available: false,
    delivery_fee: '',
  });
  const [updatingVendor, setUpdatingVendor] = useState(false);

  // Maintenance mode state
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [maintenanceMessage, setMaintenanceMessage] = useState('We are currently updating the app. Please check back shortly.');
  const [togglingMaintenance, setTogglingMaintenance] = useState(false);

  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;
  const canManageStores = isSuperAdmin || isVendorOwner;

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (!authLoading && user && !canManageStores) {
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
      fetchMaintenanceSettings();
    } else if (isVendorOwner) {
      fetchVendors();
    }
  }, [user, authLoading, canManageStores, isSuperAdmin, isVendorOwner, vendorIds, navigate]);

  const fetchMaintenanceSettings = async () => {
    const { data } = await supabase
      .from('app_settings')
      .select('maintenance_mode, maintenance_message')
      .limit(1)
      .single();
    if (data) {
      setMaintenanceMode(data.maintenance_mode);
      setMaintenanceMessage(data.maintenance_message || 'We are currently updating the app. Please check back shortly.');
    }
  };

  const toggleMaintenanceMode = async (enabled: boolean) => {
    setTogglingMaintenance(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .update({ maintenance_mode: enabled, maintenance_message: maintenanceMessage, updated_at: new Date().toISOString() })
        .not('id', 'is', null); // update the single row
      if (error) throw error;
      setMaintenanceMode(enabled);
    } catch (err) {
      console.error('Error toggling maintenance mode:', err);
    } finally {
      setTogglingMaintenance(false);
    }
  };

  const saveMaintenanceMessage = async () => {
    setTogglingMaintenance(true);
    try {
      const { error } = await supabase
        .from('app_settings')
        .update({ maintenance_message: maintenanceMessage, updated_at: new Date().toISOString() })
        .not('id', 'is', null);
      if (error) throw error;
    } catch (err) {
      console.error('Error saving maintenance message:', err);
    } finally {
      setTogglingMaintenance(false);
    }
  };

  const fetchVendors = async () => {
    try {
      if (!isSuperAdmin && vendorIds.length === 0) {
        setVendors([]);
        return;
      }

      let query = supabase
        .from('vendors')
        .select('id, business_name, slug, place, address, phone, description, opening_hours_text, delivery_available, delivery_fee, status, created_at, logo_url, banner_url, hero_url, is_load_shedding')
        .order('created_at', { ascending: false });

      if (!isSuperAdmin) {
        query = query.in('id', vendorIds);
      }

      const { data, error } = await query;

      if (error) throw error;

      // Owner name / banking details are only readable through a secure lookup
      const withPrivate = await Promise.all(
        (data || []).map(async (v: any) => {
          const { data: priv } = await supabase
            .rpc('get_vendor_private_details' as any, { _vendor_id: v.id });
          const p = Array.isArray(priv) ? (priv[0] as any) : (priv as any);
          return { ...v, ...(p || {}) };
        })
      );
      setVendors(withPrivate as any);


      // Fetch card payment settings for all vendors
      if (data && data.length > 0) {
        const vendorIds = data.map(v => v.id);
        const { data: settings } = await supabase
          .from('vendor_settings')
          .select('vendor_id, accepts_card_payment')
          .in('vendor_id', vendorIds);

        const cardSettings: Record<string, boolean> = {};
        settings?.forEach(s => {
          cardSettings[s.vendor_id] = s.accepts_card_payment ?? true;
        });
        // Default to true for vendors without settings
        vendorIds.forEach(id => {
          if (!(id in cardSettings)) {
            cardSettings[id] = true;
          }
        });
        setVendorCardSettings(cardSettings);
      }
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

  const toggleCardPayment = async (vendorId: string, enabled: boolean) => {
    setTogglingCardPayment(vendorId);
    try {
      // Check if settings exist using maybeSingle to avoid errors when no record exists
      const { data: existing, error: fetchError } = await supabase
        .from('vendor_settings')
        .select('id')
        .eq('vendor_id', vendorId)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (existing) {
        const { error: updateError } = await supabase
          .from('vendor_settings')
          .update({ accepts_card_payment: enabled })
          .eq('vendor_id', vendorId);
        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('vendor_settings')
          .insert({ vendor_id: vendorId, accepts_card_payment: enabled });
        if (insertError) throw insertError;
      }

      setVendorCardSettings(prev => ({ ...prev, [vendorId]: enabled }));
    } catch (error: any) {
      console.error('Error toggling card payment:', error);
      // Revert the UI state on error
      setVendorCardSettings(prev => ({ ...prev, [vendorId]: !enabled }));
    } finally {
      setTogglingCardPayment(null);
    }
  };

  const fetchVendorMenuData = async (vendor: Vendor) => {
    setSelectedVendor(vendor);
    setMenuDialogOpen(true);

    try {
      // Fetch menu items
      const { data: items } = await supabase
        .from('menu_items')
        .select('*')
        .eq('vendor_id', vendor.id)
        .order('category', { ascending: true });

      setMenuItems(items || []);

      // Fetch menu images
      const { data: files } = await supabase.storage
        .from('vendor-images')
        .list(`${vendor.id}/menu`, { limit: 50 });

      if (files && files.length > 0) {
        const imageUrls = files
          .filter(file => file.name !== '.emptyFolderPlaceholder')
          .map(file => {
            const { data } = supabase.storage
              .from('vendor-images')
              .getPublicUrl(`${vendor.id}/menu/${file.name}`);
            return data.publicUrl;
          });
        setMenuImages(imageUrls);
      } else {
        setMenuImages([]);
      }
    } catch (error) {
      console.error('Error fetching menu data:', error);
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

      const { data: vendorData, error } = await supabase.from('vendors').insert({
        business_name: formData.business_name.trim(),
        slug,
        place: formData.place.trim(),
        address: formData.address.trim() || null,
        owner_name: formData.owner_name.trim() || null,
        phone: formData.phone.trim() || null,
        email: formData.email.trim() || null,
        description: formData.description.trim() || null,
        opening_hours_text: formData.opening_hours.trim() || null,
        delivery_available: formData.delivery_available,
        delivery_fee: formData.delivery_fee ? parseFloat(formData.delivery_fee) : 0,
        status: 'pending',
      }).select('id').single();

      if (error) throw error;

      // If email provided, check if user exists and assign owner role
      if (formData.email.trim() && vendorData) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('user_id')
          .eq('email', formData.email.trim().toLowerCase())
          .single();

        if (profileData?.user_id) {
          // Create vendor_role for this user as owner
          await supabase.from('vendor_roles').insert({
            user_id: profileData.user_id,
            vendor_id: vendorData.id,
            role: 'owner',
          });
        }
      }

      toast({
        title: 'Success',
        description: formData.email.trim() 
          ? 'Vendor registered. The owner will be linked when they sign up with this email.'
          : 'Vendor registered successfully.',
      });

      // Reset form
      setFormData({
        business_name: '',
        place: '',
        address: '',
        owner_name: '',
        phone: '',
        email: '',
        description: '',
        opening_hours: '',
        delivery_available: false,
        delivery_fee: '',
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

  const updateVendorStatus = async (vendorId: string, newStatus: string, adminNotes?: string) => {
    setUpdatingId(vendorId);

    try {
      const updates: any = { status: newStatus };
      if (adminNotes !== undefined) updates.admin_notes = adminNotes;

      const { error } = await supabase
        .from('vendors')
        .update(updates)
        .eq('id', vendorId);

      if (error) throw error;

      // Notify applicant via email + push (fire-and-forget)
      if (newStatus === 'approved' || newStatus === 'rejected') {
        supabase.functions.invoke('notify-business-application', {
          body: { event: newStatus, vendorId, adminNotes },
        }).catch((e) => console.error('notify status failed', e));
      }

      const label = newStatus === 'approved' ? 'approved' : newStatus === 'rejected' ? 'rejected' : 'updated';
      toast({
        title: 'Success',
        description: `Vendor ${label} successfully.`,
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

  const submitReject = async () => {
    if (!rejectingVendor) return;
    if (rejectNotes.trim().length < 5) {
      toast({ variant: 'destructive', title: 'Notes required', description: 'Please give the applicant a reason (min 5 chars).' });
      return;
    }
    await updateVendorStatus(rejectingVendor.id, 'rejected', rejectNotes.trim());
    setRejectingVendor(null);
    setRejectNotes('');
  };

  const openEditVendorDialog = (vendor: Vendor) => {
    setEditingVendor(vendor);
    setEditVendorForm({
      business_name: vendor.business_name,
      place: vendor.place || '',
      address: vendor.address || '',
      owner_name: vendor.owner_name || '',
      phone: vendor.phone || '',
      email: '',
      description: vendor.description || '',
      opening_hours_text: vendor.opening_hours_text || '',
      delivery_available: vendor.delivery_available || false,
      delivery_fee: vendor.delivery_fee?.toString() || '',
    });
    setEditVendorDialogOpen(true);
  };

  const updateVendor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingVendor) return;

    if (!editVendorForm.business_name.trim() || !editVendorForm.place.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Business name and place are required.',
      });
      return;
    }

    setUpdatingVendor(true);

    try {
      const { error } = await supabase
        .from('vendors')
        .update({
          business_name: editVendorForm.business_name.trim(),
          place: editVendorForm.place.trim(),
          address: editVendorForm.address.trim() || null,
          owner_name: editVendorForm.owner_name.trim() || null,
          phone: editVendorForm.phone.trim() || null,
          description: editVendorForm.description.trim() || null,
          opening_hours_text: editVendorForm.opening_hours_text.trim() || null,
          delivery_available: editVendorForm.delivery_available,
          delivery_fee: editVendorForm.delivery_fee ? parseFloat(editVendorForm.delivery_fee) : 0,
        })
        .eq('id', editingVendor.id);

      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Vendor updated successfully.',
      });

      setEditVendorDialogOpen(false);
      setEditingVendor(null);
      fetchVendors();
    } catch (error: any) {
      console.error('Error updating vendor:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to update vendor.',
      });
    } finally {
      setUpdatingVendor(false);
    }
  };

  const deleteVendor = async (vendorId: string) => {
    setDeletingVendorId(vendorId);
    try {
      // Delete all related records in order (respecting foreign key constraints)
      // 1. Delete orders referencing this vendor
      await supabase.from('orders').delete().eq('vendor_id', vendorId);
      
      // 2. Delete contact messages for this vendor
      await supabase.from('contact_messages').delete().eq('vendor_id', vendorId);
      
      // 3. Delete vendor roles
      await supabase.from('vendor_roles').delete().eq('vendor_id', vendorId);
      
      // 4. Delete vendor settings
      await supabase.from('vendor_settings').delete().eq('vendor_id', vendorId);
      
      // 5. Delete menu items
      await supabase.from('menu_items').delete().eq('vendor_id', vendorId);
      
      // 6. Finally delete the vendor
      const { error } = await supabase.from('vendors').delete().eq('id', vendorId);
      if (error) throw error;

      toast({
        title: 'Success',
        description: 'Vendor deleted successfully.',
      });
      fetchVendors();
    } catch (error: any) {
      console.error('Error deleting vendor:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete vendor.',
      });
    } finally {
      setDeletingVendorId(null);
    }
  };

  const uploadMenuImages = async (files: FileList) => {
    if (!selectedVendor) return;

    setUploadingImage(true);
    try {
      const newUrls: string[] = [];
      for (const file of Array.from(files)) {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        const filePath = `${selectedVendor.id}/menu/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from('vendor-images')
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        const { data } = supabase.storage
          .from('vendor-images')
          .getPublicUrl(filePath);

        newUrls.push(data.publicUrl);
      }
      setMenuImages(prev => [...prev, ...newUrls]);
    } catch (error: any) {
      console.error('Error uploading images:', error);
    } finally {
      setUploadingImage(false);
    }
  };

  const uploadVendorImage = async (file: File, type: 'logo' | 'banner' | 'hero') => {
    if (!selectedVendor) return;

    setUploadingImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${type}-${Date.now()}.${fileExt}`;
      const filePath = `${selectedVendor.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('vendor-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('vendor-images')
        .getPublicUrl(filePath);

      // Update vendor record
      const updateField = type === 'logo' ? 'logo_url' : type === 'banner' ? 'banner_url' : 'hero_url';
      await supabase
        .from('vendors')
        .update({ [updateField]: data.publicUrl })
        .eq('id', selectedVendor.id);

      setSelectedVendor(prev => prev ? { ...prev, [updateField]: data.publicUrl } : null);
      fetchVendors();

      toast({
        title: 'Success',
        description: `${type === 'logo' ? 'Logo' : type === 'banner' ? 'Banner' : 'Hero'} image uploaded successfully.`,
      });
    } catch (error: any) {
      console.error('Error uploading image:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to upload image.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const removeVendorImage = async (type: 'logo' | 'banner' | 'hero') => {
    if (!selectedVendor) return;

    const urlField = type === 'logo' ? 'logo_url' : type === 'banner' ? 'banner_url' : 'hero_url';
    const imageUrl = selectedVendor[urlField];

    if (!imageUrl) return;

    setUploadingImage(true);
    try {
      // Extract file path from URL and delete from storage
      const urlParts = imageUrl.split('/vendor-images/');
      if (urlParts.length >= 2) {
        const filePath = urlParts[1];
        await supabase.storage.from('vendor-images').remove([filePath]);
      }

      // Update vendor record to remove URL
      await supabase
        .from('vendors')
        .update({ [urlField]: null })
        .eq('id', selectedVendor.id);

      setSelectedVendor(prev => prev ? { ...prev, [urlField]: null } : null);
      fetchVendors();

      toast({
        title: 'Success',
        description: `${type === 'logo' ? 'Logo' : type === 'banner' ? 'Banner' : 'Hero'} image removed.`,
      });
    } catch (error: any) {
      console.error('Error removing image:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to remove image.',
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const uploadMenuItemImage = async (file: File) => {
    if (!selectedVendor) return;

    setUploadingItemImage(true);
    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `item-${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
      const filePath = `${selectedVendor.id}/menu-items/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('vendor-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('vendor-images')
        .getPublicUrl(filePath);

      setMenuItemForm(prev => ({ ...prev, image_urls: [...prev.image_urls, data.publicUrl] }));
    } catch (error: any) {
      console.error('Error uploading image:', error);
    } finally {
      setUploadingItemImage(false);
    }
  };

  const uploadMultipleItemImages = async (files: FileList) => {
    if (!selectedVendor) return;
    setUploadingItemImage(true);
    try {
      for (const file of Array.from(files)) {
        const fileExt = file.name.split('.').pop();
        const fileName = `item-${Date.now()}-${Math.random().toString(36).slice(2)}.${fileExt}`;
        const filePath = `${selectedVendor.id}/menu-items/${fileName}`;
        const { error: uploadError } = await supabase.storage.from('vendor-images').upload(filePath, file);
        if (uploadError) throw uploadError;
        const { data } = supabase.storage.from('vendor-images').getPublicUrl(filePath);
        setMenuItemForm(prev => ({ ...prev, image_urls: [...prev.image_urls, data.publicUrl] }));
      }
    } catch (error: any) {
      console.error('Error uploading images:', error);
    } finally {
      setUploadingItemImage(false);
    }
  };

  const deleteMenuImage = async (imageUrl: string) => {
    if (!selectedVendor) return;

    try {
      // Extract file path from URL
      const urlParts = imageUrl.split('/vendor-images/');
      if (urlParts.length < 2) return;
      const filePath = urlParts[1];

      const { error } = await supabase.storage
        .from('vendor-images')
        .remove([filePath]);

      if (error) throw error;

      setMenuImages(prev => prev.filter(url => url !== imageUrl));

      toast({
        title: 'Success',
        description: 'Image deleted successfully.',
      });
    } catch (error: any) {
      console.error('Error deleting image:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete image.',
      });
    }
  };

  const addMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVendor) return;

    if (!menuItemForm.name.trim() || !menuItemForm.price || !menuItemForm.category.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Name, price, and category are required.',
      });
      return;
    }

    try {
      const { data, error } = await supabase
        .from('menu_items')
        .insert({
          vendor_id: selectedVendor.id,
          name: menuItemForm.name.trim(),
          description: menuItemForm.description.trim() || null,
          price: parseFloat(menuItemForm.price),
          category: menuItemForm.category.trim(),
          is_available: menuItemForm.is_available,
          image_url: serializeItemImages(menuItemForm.image_urls),
        })
        .select()
        .single();

      if (error) throw error;

      setMenuItems(prev => [...prev, data]);
      setMenuItemForm({
        name: '',
        description: '',
        price: '',
        category: '',
        is_available: true,
        image_urls: [],
      });
      setAddItemDialogOpen(false);

      toast({
        title: 'Success',
        description: 'Menu item added successfully.',
      });
    } catch (error: any) {
      console.error('Error adding menu item:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add menu item.',
      });
    }
  };

  const updateMenuItemImage = async (itemId: string, file: File) => {
    if (!selectedVendor) return;

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `item-${Date.now()}.${fileExt}`;
      const filePath = `${selectedVendor.id}/menu-items/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('vendor-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage
        .from('vendor-images')
        .getPublicUrl(filePath);

      const { error: updateError } = await supabase
        .from('menu_items')
        .update({ image_url: data.publicUrl })
        .eq('id', itemId);

      if (updateError) throw updateError;

      setMenuItems(prev => prev.map(item => 
        item.id === itemId ? { ...item, image_url: data.publicUrl } : item
      ));

      toast({
        title: 'Success',
        description: 'Item image updated successfully.',
      });
    } catch (error: any) {
      console.error('Error updating menu item image:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update image.',
      });
    }
  };

  const deleteMenuItem = async (itemId: string) => {
    try {
      const { error } = await supabase
        .from('menu_items')
        .delete()
        .eq('id', itemId);

      if (error) throw error;

      setMenuItems(prev => prev.filter(item => item.id !== itemId));

      toast({
        title: 'Success',
        description: 'Menu item deleted successfully.',
      });
    } catch (error: any) {
      console.error('Error deleting menu item:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to delete menu item.',
      });
    }
  };

  const toggleMenuItemAvailability = async (item: MenuItem) => {
    try {
      const { error } = await supabase
        .from('menu_items')
        .update({ is_available: !item.is_available })
        .eq('id', item.id);

      if (error) throw error;

      setMenuItems(prev => prev.map(i => 
        i.id === item.id ? { ...i, is_available: !i.is_available } : i
      ));
    } catch (error: any) {
      console.error('Error updating menu item:', error);
    }
  };

  const openEditItemDialog = (item: MenuItem) => {
    setEditingItem(item);
    setMenuItemForm({
      name: item.name,
      description: item.description || '',
      price: item.price.toString(),
      category: item.category,
      is_available: item.is_available,
      image_urls: parseItemImages(item.image_url),
    });
    setEditItemDialogOpen(true);
  };

  const updateMenuItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;

    if (!menuItemForm.name.trim() || !menuItemForm.price || !menuItemForm.category.trim()) {
      toast({
        variant: 'destructive',
        title: 'Validation Error',
        description: 'Name, price, and category are required.',
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('menu_items')
        .update({
          name: menuItemForm.name.trim(),
          description: menuItemForm.description.trim() || null,
          price: parseFloat(menuItemForm.price),
          category: menuItemForm.category.trim(),
          is_available: menuItemForm.is_available,
          image_url: serializeItemImages(menuItemForm.image_urls),
        })
        .eq('id', editingItem.id);

      if (error) throw error;

      setMenuItems(prev => prev.map(item => 
        item.id === editingItem.id ? {
          ...item,
          name: menuItemForm.name.trim(),
          description: menuItemForm.description.trim() || null,
          price: parseFloat(menuItemForm.price),
          category: menuItemForm.category.trim(),
          is_available: menuItemForm.is_available,
          image_url: serializeItemImages(menuItemForm.image_urls),
        } : item
      ));

      setEditItemDialogOpen(false);
      setEditingItem(null);
      setMenuItemForm({ name: '', description: '', price: '', category: '', is_available: true, image_urls: [] });

      toast({
        title: 'Success',
        description: 'Menu item updated successfully.',
      });
    } catch (error: any) {
      console.error('Error updating menu item:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to update menu item.',
      });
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

  if (!canManageStores) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="container max-w-6xl mx-auto">
        <div className="flex items-center gap-3 mb-8">
          <Store className="h-8 w-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-foreground">{isSuperAdmin ? 'Vendor Management' : 'My Store'}</h1>
            <p className="text-muted-foreground">{isSuperAdmin ? 'Register and manage vendors' : 'Manage your store profile, menu, orders and rewards'}</p>
          </div>
        </div>

        {/* 14-Day inactivity policy notice (visible to store owners) */}
        {!isSuperAdmin && isVendorOwner && (
          <div className="mb-6 rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
            <p className="font-semibold mb-1">⚠️ 14-Day Activity Policy</p>
            <p>
              Stores that remain inactive for more than <strong>14 days</strong> after registration will be automatically unregistered and removed from the Kota Kings SA platform. Keep your store active by managing your menu, orders, or store profile regularly.
            </p>
          </div>
        )}

        {isSuperAdmin && <Card className={`mb-6 border-2 ${maintenanceMode ? 'border-destructive/50 bg-destructive/5' : 'border-border'}`}>
          <CardContent className="py-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Wrench className={`h-5 w-5 ${maintenanceMode ? 'text-destructive' : 'text-muted-foreground'}`} />
                <div>
                  <p className="font-semibold text-foreground">Maintenance Mode</p>
                  <p className="text-sm text-muted-foreground">
                    {maintenanceMode ? 'App is closed — customers see maintenance screen' : 'App is open for customers'}
                  </p>
                </div>
              </div>
              <Switch
                checked={maintenanceMode}
                onCheckedChange={toggleMaintenanceMode}
                disabled={togglingMaintenance}
              />
            </div>
            {maintenanceMode && (
              <div className="flex gap-2">
                <Input
                  value={maintenanceMessage}
                  onChange={(e) => setMaintenanceMessage(e.target.value)}
                  placeholder="Maintenance message for customers..."
                  className="flex-1"
                />
                <Button size="sm" variant="outline" onClick={saveMaintenanceMessage} disabled={togglingMaintenance}>
                  Save
                </Button>
              </div>
            )}
          </CardContent>
        </Card>}

        {isSuperAdmin && <PendingApplicationsCard />}

        <Tabs defaultValue="list" className="space-y-6">
          {isSuperAdmin && <TabsList className="grid w-full grid-cols-2 max-w-md">
            <TabsTrigger value="list">Vendor List</TabsTrigger>
            <TabsTrigger value="register">Register Vendor</TabsTrigger>
          </TabsList>}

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
                    {!isSuperAdmin && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <Button asChild className="gap-2">
                          <Link to="/orders">
                            <ExternalLink className="h-4 w-4" />
                            Orders Management
                          </Link>
                        </Button>
                        <Button asChild variant="outline" className="gap-2">
                          <Link to="/admin/rewards">
                            <ExternalLink className="h-4 w-4" />
                            Loyalty Rewards
                          </Link>
                        </Button>
                        <Button asChild variant="outline" className="gap-2">
                          <Link to="/redeem-reward">
                            <ExternalLink className="h-4 w-4" />
                            Redeem Reward
                          </Link>
                        </Button>
                      </div>
                    )}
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
                                <div className="flex items-center gap-2 flex-wrap">
                                  <Badge variant={vendor.delivery_available ? 'default' : 'outline'} className="text-xs">
                                    {vendor.delivery_available ? 'Delivery Available' : 'No Delivery'}
                                  </Badge>
                                  {vendor.is_load_shedding && (
                                    <Badge variant="destructive" className="text-xs bg-emerald-500 hover:bg-emerald-500">
                                      <Zap className="h-3 w-3 mr-1" />
                                      Load Shedding Active
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 mt-2">
                                  <CreditCard className="h-4 w-4" />
                                  <span className="text-sm">Card Payments:</span>
                                  <Switch
                                    checked={vendorCardSettings[vendor.id] ?? true}
                                    onCheckedChange={(checked) => toggleCardPayment(vendor.id, checked)}
                                    disabled={togglingCardPayment === vendor.id}
                                  />
                                  <span className="text-xs text-muted-foreground">
                                    {vendorCardSettings[vendor.id] ?? true ? 'Enabled' : 'Disabled'}
                                  </span>
                                </div>
                                <p className="text-xs mt-2">
                                  Created: {new Date(vendor.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openEditVendorDialog(vendor)}
                                className="gap-1"
                              >
                                <Pencil className="h-4 w-4" />
                                Edit
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setEftVendor(vendor);
                                  setEftDialogOpen(true);
                                }}
                                className="gap-1"
                              >
                                <Banknote className="h-4 w-4" />
                                EFT
                                {vendor.eft_account_number && (
                                  <Check className="h-3 w-3 text-green-600" />
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setLoadSheddingVendor(vendor);
                                  setLoadSheddingDialogOpen(true);
                                }}
                                className={`gap-1 ${vendor.is_load_shedding ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20' : ''}`}
                              >
                                <Zap className={`h-4 w-4 ${vendor.is_load_shedding ? 'text-emerald-600' : ''}`} />
                                Load Shedding
                                {vendor.is_load_shedding && (
                                  <span className="text-xs text-emerald-600 font-semibold">ON</span>
                                )}
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => fetchVendorMenuData(vendor)}
                                className="gap-1"
                              >
                                <Image className="h-4 w-4" />
                                Manage Menu
                              </Button>
                              {vendor.status === 'approved' && (
                                <Link to={`/vendor/${vendor.slug}/menu`} target="_blank">
                                  <Button size="sm" variant="outline" className="gap-1">
                                    <Eye className="h-4 w-4" />
                                    View Page
                                  </Button>
                                </Link>
                              )}
                              {isSuperAdmin && vendor.status !== 'approved' && (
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
                              {isSuperAdmin && vendor.status === 'pending' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => { setRejectingVendor(vendor); setRejectNotes(''); }}
                                  disabled={updatingId === vendor.id}
                                  className="gap-1 text-destructive border-destructive/40 hover:bg-destructive/10"
                                >
                                  <X className="h-4 w-4" />
                                  Reject
                                </Button>
                              )}
                              {isSuperAdmin && vendor.status !== 'disabled' && vendor.status !== 'pending' && (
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
                              {isSuperAdmin && <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="gap-1 text-destructive hover:text-destructive"
                                    disabled={deletingVendorId === vendor.id}
                                  >
                                    {deletingVendorId === vendor.id ? (
                                      <Loader2 className="h-4 w-4 animate-spin" />
                                    ) : (
                                      <Trash2 className="h-4 w-4" />
                                    )}
                                    Delete
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Vendor</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{vendor.business_name}"? This will also delete all their menu items. This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => deleteVendor(vendor.id)} className="bg-destructive hover:bg-destructive/90">
                                      Delete
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>}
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
                      <Label htmlFor="email">
                        Owner Email <span className="text-muted-foreground text-xs">(for store ownership)</span>
                      </Label>
                      <Input
                        id="email"
                        name="email"
                        type="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        placeholder="owner@example.com"
                      />
                      <p className="text-xs text-muted-foreground">
                        This email will become the store owner and only receive their store's orders
                      </p>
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
                      <p className="text-xs text-muted-foreground">
                        This fee will be shown to customers when they select delivery
                      </p>
                    </div>
                  )}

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

        {/* Menu Management Dialog */}
        <Dialog open={menuDialogOpen} onOpenChange={setMenuDialogOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UtensilsCrossed className="h-5 w-5" />
                Manage Menu - {selectedVendor?.business_name}
              </DialogTitle>
              <DialogDescription>
                Upload menu images and manage menu items
              </DialogDescription>
            </DialogHeader>

            {selectedVendor && (
              <div className="space-y-6">
                {/* Logo, Banner & Hero Upload */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Store Logo</Label>
                    <div className="flex flex-col gap-2">
                      {selectedVendor.logo_url ? (
                        <img src={selectedVendor.logo_url} alt="Logo" className="w-16 h-16 rounded-lg object-cover" />
                      ) : (
                        <div className="w-16 h-16 rounded-lg bg-muted flex items-center justify-center">
                          <Store className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => logoInputRef.current?.click()}
                          disabled={uploadingImage}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Upload
                        </Button>
                        {selectedVendor.logo_url && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removeVendorImage('logo')}
                            disabled={uploadingImage}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <input
                        ref={logoInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadVendorImage(file, 'logo');
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Banner Image</Label>
                    <div className="flex flex-col gap-2">
                      {selectedVendor.banner_url ? (
                        <img src={selectedVendor.banner_url} alt="Banner" className="w-24 h-16 rounded-lg object-cover" />
                      ) : (
                        <div className="w-24 h-16 rounded-lg bg-muted flex items-center justify-center">
                          <Image className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => bannerInputRef.current?.click()}
                          disabled={uploadingImage}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Upload
                        </Button>
                        {selectedVendor.banner_url && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removeVendorImage('banner')}
                            disabled={uploadingImage}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <input
                        ref={bannerInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadVendorImage(file, 'banner');
                        }}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label>Hero Image</Label>
                    <div className="flex flex-col gap-2">
                      {selectedVendor.hero_url ? (
                        <img src={selectedVendor.hero_url} alt="Hero" className="w-24 h-16 rounded-lg object-cover" />
                      ) : (
                        <div className="w-24 h-16 rounded-lg bg-muted flex items-center justify-center">
                          <Image className="h-8 w-8 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => heroInputRef.current?.click()}
                          disabled={uploadingImage}
                        >
                          <Upload className="h-4 w-4 mr-1" />
                          Upload
                        </Button>
                        {selectedVendor.hero_url && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => removeVendorImage('hero')}
                            disabled={uploadingImage}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                      <input
                        ref={heroInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) uploadVendorImage(file, 'hero');
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Menu Images */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Menu Photos</Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => menuImageInputRef.current?.click()}
                      disabled={uploadingImage}
                    >
                      {uploadingImage ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Upload Photo
                    </Button>
                    <input
                      ref={menuImageInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        const files = e.target.files;
                        if (files && files.length > 0) uploadMenuImages(files);
                      }}
                    />
                  </div>

                  {menuImages.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No menu photos uploaded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {/* Slideshow / Carousel */}
                      <Carousel className="w-full">
                        <CarouselContent>
                          {menuImages.map((url, index) => (
                            <CarouselItem key={index}>
                              <div className="relative group">
                                <img
                                  src={url}
                                  alt={`Menu ${index + 1}`}
                                  className="w-full h-48 sm:h-64 object-cover rounded-lg"
                                />
                                <Button
                                  variant="destructive"
                                  size="icon"
                                  className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity"
                                  onClick={() => deleteMenuImage(url)}
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                                <span className="absolute bottom-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                                  {index + 1} / {menuImages.length}
                                </span>
                              </div>
                            </CarouselItem>
                          ))}
                        </CarouselContent>
                        <CarouselPrevious className="left-2" />
                        <CarouselNext className="right-2" />
                      </Carousel>
                      <p className="text-xs text-muted-foreground text-center">{menuImages.length} photo{menuImages.length !== 1 ? 's' : ''} uploaded</p>
                    </div>
                  )}
                </div>

                {/* Menu Items */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label>Menu Items</Label>
                    <Dialog open={addItemDialogOpen} onOpenChange={setAddItemDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Add Item
                        </Button>
                      </DialogTrigger>
                      <DialogContent>
                        <DialogHeader>
                          <DialogTitle>Add Menu Item</DialogTitle>
                        </DialogHeader>
                        <form onSubmit={addMenuItem} className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="itemName">Item Name *</Label>
                            <Input
                              id="itemName"
                              value={menuItemForm.name}
                              onChange={(e) => setMenuItemForm(prev => ({ ...prev, name: e.target.value }))}
                              placeholder="e.g., Classic Kota"
                              required
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="itemPrice">Price (R) *</Label>
                              <Input
                                id="itemPrice"
                                type="number"
                                step="0.01"
                                min="0"
                                value={menuItemForm.price}
                                onChange={(e) => setMenuItemForm(prev => ({ ...prev, price: e.target.value }))}
                                placeholder="25.00"
                                required
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="itemCategory">Category *</Label>
                              <Input
                                id="itemCategory"
                                value={menuItemForm.category}
                                onChange={(e) => setMenuItemForm(prev => ({ ...prev, category: e.target.value }))}
                                placeholder="e.g., Kotas, Drinks"
                                required
                              />
                            </div>
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="itemDescription">Description</Label>
                            <Textarea
                              id="itemDescription"
                              value={menuItemForm.description}
                              onChange={(e) => setMenuItemForm(prev => ({ ...prev, description: e.target.value }))}
                              placeholder="Brief description..."
                              rows={2}
                            />
                          </div>
                          <div className="space-y-2">
                            <Label>Item Images</Label>
                            {menuItemForm.image_urls.length > 0 && (
                              <div className="flex gap-2 flex-wrap">
                                {menuItemForm.image_urls.map((url, i) => (
                                  <div key={i} className="relative">
                                    <img src={url} alt={`Preview ${i+1}`} className="w-16 h-16 object-cover rounded-lg" />
                                    <Button
                                      type="button"
                                      variant="destructive"
                                      size="icon"
                                      className="absolute -top-2 -right-2 h-5 w-5"
                                      onClick={() => setMenuItemForm(prev => ({ ...prev, image_urls: prev.image_urls.filter((_, idx) => idx !== i) }))}
                                    >
                                      <Trash2 className="h-3 w-3" />
                                    </Button>
                                  </div>
                                ))}
                              </div>
                            )}
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => menuItemImageInputRef.current?.click()}
                              disabled={uploadingItemImage}
                            >
                              {uploadingItemImage ? (
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                              ) : (
                                <Upload className="h-4 w-4 mr-2" />
                              )}
                              Upload Images
                            </Button>
                            <input
                              ref={menuItemImageInputRef}
                              type="file"
                              accept="image/*"
                              multiple
                              className="hidden"
                              onChange={(e) => {
                                const files = e.target.files;
                                if (files && files.length > 0) uploadMultipleItemImages(files);
                              }}
                            />
                          </div>
                          <div className="flex items-center gap-2">
                            <Switch
                              id="itemAvailable"
                              checked={menuItemForm.is_available}
                              onCheckedChange={(checked) => setMenuItemForm(prev => ({ ...prev, is_available: checked }))}
                            />
                            <Label htmlFor="itemAvailable">Available</Label>
                          </div>
                          <DialogFooter>
                            <Button type="submit">Add Item</Button>
                          </DialogFooter>
                        </form>
                      </DialogContent>
                    </Dialog>
                  </div>

                  {menuItems.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No menu items added yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {menuItems.map(item => (
                        <div key={item.id} className="flex items-center gap-3 p-3 bg-muted/50 rounded-lg">
                          {/* Image thumbnail or upload button */}
                          {(() => {
                            const itemImages = parseItemImages(item.image_url);
                            return (
                              <div className="relative shrink-0">
                                {itemImages.length > 0 ? (
                                  <>
                                    <img 
                                      src={itemImages[0]} 
                                      alt={item.name}
                                      className="w-12 h-12 object-cover rounded-lg"
                                    />
                                    {itemImages.length > 1 && (
                                      <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-[10px] rounded-full w-4 h-4 flex items-center justify-center">
                                        {itemImages.length}
                                      </span>
                                    )}
                                  </>
                                ) : (
                                  <label className="w-12 h-12 flex items-center justify-center bg-muted rounded-lg cursor-pointer hover:bg-muted/80 transition-colors">
                                    <Upload className="h-4 w-4 text-muted-foreground" />
                                    <input
                                      type="file"
                                      accept="image/*"
                                      multiple
                                      className="hidden"
                                      onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) updateMenuItemImage(item.id, file);
                                      }}
                                    />
                                  </label>
                                )}
                              </div>
                            );
                          })()}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-medium truncate">{item.name}</span>
                              <Badge variant="outline" className="text-xs">{item.category}</Badge>
                              {!item.is_available && (
                                <Badge variant="secondary" className="text-xs">Unavailable</Badge>
                              )}
                              {!item.image_url && (
                                <Badge variant="destructive" className="text-xs">No Image</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">R{item.price.toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <Switch
                              checked={item.is_available}
                              onCheckedChange={() => toggleMenuItemAvailability(item)}
                            />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => openEditItemDialog(item)}
                              className="h-8 w-8"
                            >
                              <Pencil className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => deleteMenuItem(item.id)}
                              className="h-8 w-8 text-destructive hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Edit Menu Item Dialog */}
        <Dialog open={editItemDialogOpen} onOpenChange={(open) => {
          setEditItemDialogOpen(open);
          if (!open) {
            setEditingItem(null);
            setMenuItemForm({ name: '', description: '', price: '', category: '', is_available: true, image_urls: [] });
          }
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Edit Menu Item</DialogTitle>
            </DialogHeader>
            <form onSubmit={updateMenuItem} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="editName">Name *</Label>
                <Input
                  id="editName"
                  value={menuItemForm.name}
                  onChange={(e) => setMenuItemForm(prev => ({ ...prev, name: e.target.value }))}
                  placeholder="Item name"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="editDesc">Description</Label>
                <Textarea
                  id="editDesc"
                  value={menuItemForm.description}
                  onChange={(e) => setMenuItemForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Item description"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="editPrice">Price (R) *</Label>
                  <Input
                    id="editPrice"
                    type="number"
                    step="0.01"
                    value={menuItemForm.price}
                    onChange={(e) => setMenuItemForm(prev => ({ ...prev, price: e.target.value }))}
                    placeholder="0.00"
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="editCategory">Category *</Label>
                  <Input
                    id="editCategory"
                    value={menuItemForm.category}
                    onChange={(e) => setMenuItemForm(prev => ({ ...prev, category: e.target.value }))}
                    placeholder="e.g., Kotas, Drinks"
                    required
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Item Images</Label>
                {menuItemForm.image_urls.length > 0 && (
                  <div className="flex gap-2 flex-wrap">
                    {menuItemForm.image_urls.map((url, i) => (
                      <div key={i} className="relative">
                        <img src={url} alt={`Preview ${i+1}`} className="w-16 h-16 object-cover rounded-lg" />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute -top-2 -right-2 h-5 w-5"
                          onClick={() => setMenuItemForm(prev => ({ ...prev, image_urls: prev.image_urls.filter((_, idx) => idx !== i) }))}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
                <label className="cursor-pointer">
                  <Button type="button" variant="outline" asChild>
                    <span>
                      {uploadingItemImage ? (
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      ) : (
                        <Upload className="h-4 w-4 mr-2" />
                      )}
                      Upload Images
                    </span>
                  </Button>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      const files = e.target.files;
                      if (files && files.length > 0) uploadMultipleItemImages(files);
                    }}
                  />
                </label>
              </div>
              <div className="flex items-center gap-2">
                <Switch
                  id="editAvailable"
                  checked={menuItemForm.is_available}
                  onCheckedChange={(checked) => setMenuItemForm(prev => ({ ...prev, is_available: checked }))}
                />
                <Label htmlFor="editAvailable">Available</Label>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditItemDialogOpen(false)}>Cancel</Button>
                <Button type="submit">Save Changes</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Edit Vendor Dialog */}
        <Dialog open={editVendorDialogOpen} onOpenChange={(open) => {
          setEditVendorDialogOpen(open);
          if (!open) {
            setEditingVendor(null);
          }
        }}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Pencil className="h-5 w-5" />
                Edit Vendor - {editingVendor?.business_name}
              </DialogTitle>
              <DialogDescription>
                Update vendor information
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={updateVendor} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit_business_name">
                    Business Name <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit_business_name"
                    value={editVendorForm.business_name}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, business_name: e.target.value }))}
                    placeholder="Enter business name"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_place">
                    Place <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="edit_place"
                    value={editVendorForm.place}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, place: e.target.value }))}
                    placeholder="e.g., Johannesburg, Pretoria"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_address">Address</Label>
                  <Input
                    id="edit_address"
                    value={editVendorForm.address}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, address: e.target.value }))}
                    placeholder="Full address (optional)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_owner_name">Owner Name</Label>
                  <Input
                    id="edit_owner_name"
                    value={editVendorForm.owner_name}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, owner_name: e.target.value }))}
                    placeholder="Owner's name (optional)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_phone">Phone Number</Label>
                  <Input
                    id="edit_phone"
                    value={editVendorForm.phone}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, phone: e.target.value }))}
                    placeholder="Contact number (optional)"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit_opening_hours">Opening Hours</Label>
                  <Input
                    id="edit_opening_hours"
                    value={editVendorForm.opening_hours_text}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, opening_hours_text: e.target.value }))}
                    placeholder="e.g., Mon-Fri 8am-6pm"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit_description">Description</Label>
                <Textarea
                  id="edit_description"
                  value={editVendorForm.description}
                  onChange={(e) => setEditVendorForm(prev => ({ ...prev, description: e.target.value }))}
                  placeholder="Brief description of the business..."
                  rows={3}
                />
              </div>

              <div className="flex items-center gap-3">
                <Switch
                  id="edit_delivery_available"
                  checked={editVendorForm.delivery_available}
                  onCheckedChange={(checked) => setEditVendorForm(prev => ({ ...prev, delivery_available: checked }))}
                />
                <Label htmlFor="edit_delivery_available">Delivery Available</Label>
              </div>

              {editVendorForm.delivery_available && (
                <div className="space-y-2">
                  <Label htmlFor="edit_delivery_fee">Delivery Fee (R)</Label>
                  <Input
                    id="edit_delivery_fee"
                    type="number"
                    step="0.01"
                    min="0"
                    value={editVendorForm.delivery_fee}
                    onChange={(e) => setEditVendorForm(prev => ({ ...prev, delivery_fee: e.target.value }))}
                    placeholder="e.g., 15.00"
                  />
                  <p className="text-xs text-muted-foreground">
                    This fee will be shown to customers when they select delivery
                  </p>
                </div>
              )}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditVendorDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updatingVendor}>
                  {updatingVendor ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Saving...
                    </>
                  ) : (
                    'Save Changes'
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* EFT Details Dialog */}
        {eftVendor && (
          <VendorEFTDialog
            isOpen={eftDialogOpen}
            onClose={() => {
              setEftDialogOpen(false);
              setEftVendor(null);
            }}
            vendorId={eftVendor.id}
            vendorName={eftVendor.business_name}
            currentData={{
              eft_bank_name: eftVendor.eft_bank_name,
              eft_account_name: eftVendor.eft_account_name,
              eft_account_number: eftVendor.eft_account_number,
              eft_branch_code: eftVendor.eft_branch_code,
            }}
            onSuccess={fetchVendors}
          />
        )}
        
        {/* Load Shedding Dialog */}
        {loadSheddingVendor && (
          <LoadSheddingDialog
            isOpen={loadSheddingDialogOpen}
            onClose={() => {
              setLoadSheddingDialogOpen(false);
              setLoadSheddingVendor(null);
            }}
            vendorId={loadSheddingVendor.id}
            vendorName={loadSheddingVendor.business_name}
            onSuccess={fetchVendors}
          />
        )}

        {/* Reject application dialog */}
        <Dialog open={!!rejectingVendor} onOpenChange={(o) => { if (!o) { setRejectingVendor(null); setRejectNotes(''); } }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Application</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">
                Tell <span className="font-semibold">{rejectingVendor?.business_name}</span> why their application was not approved. They'll see this message on their status page.
              </p>
              <Textarea
                rows={5}
                value={rejectNotes}
                onChange={(e) => setRejectNotes(e.target.value)}
                placeholder="e.g. Please provide a clearer logo and full street address..."
                maxLength={1000}
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => { setRejectingVendor(null); setRejectNotes(''); }}>Cancel</Button>
              <Button variant="destructive" onClick={submitReject} disabled={updatingId === rejectingVendor?.id}>
                {updatingId === rejectingVendor?.id ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Rejecting...</> : 'Reject Application'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default VendorManagement;
