import { useState, useEffect, useRef } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { z } from 'zod';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { PasswordInput } from '@/components/ui/password-input';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Store, User, MapPin, Image as ImageIcon, ChevronLeft, ChevronRight,
  Loader2, CheckCircle2, Upload, X, Save
} from 'lucide-react';

const DRAFT_KEY = 'kota-business-draft-v1';

const PROVINCES = [
  'Gauteng', 'KwaZulu-Natal', 'Western Cape', 'Eastern Cape',
  'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape',
];

const CATEGORIES = [
  'Kota / Bunny Chow',
  'Fast Food',
  'African Cuisine',
  'Bakery',
  'Beverages',
  'Grocery',
  'Convenience Store',
  'Other',
];

interface FormData {
  // Step 1: Owner
  ownerName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  // Step 2: Business
  businessName: string;
  category: string;
  description: string;
  operatingHours: string;
  // Step 3: Location
  province: string;
  town: string;
  address: string;
  landmark: string;
  // Step 4: Delivery + media + optional
  deliveryAvailable: boolean;
  minOrder: string;
  deliveryFee: string;
  whatsapp: string;
  instagram: string;
  facebook: string;
  tiktok: string;
}

const emptyForm: FormData = {
  ownerName: '', email: '', phone: '', password: '', confirmPassword: '',
  businessName: '', category: '', description: '', operatingHours: '',
  province: '', town: '', address: '', landmark: '',
  deliveryAvailable: false, minOrder: '', deliveryFee: '',
  whatsapp: '', instagram: '', facebook: '', tiktok: '',
};

const stepSchemas = [
  // Step 1
  z.object({
    ownerName: z.string().trim().min(2, 'Full name is required').max(100),
    email: z.string().trim().email('Valid email required').max(255),
    phone: z.string().trim().min(8, 'Valid phone required').max(20),
    password: z.string().min(8, 'Min 8 characters').max(72),
    confirmPassword: z.string(),
  }).refine(d => d.password === d.confirmPassword, {
    message: 'Passwords do not match', path: ['confirmPassword'],
  }),
  // Step 2
  z.object({
    businessName: z.string().trim().min(2, 'Business name required').max(120),
    category: z.string().min(1, 'Pick a category'),
    description: z.string().trim().min(10, 'Tell us a bit more (min 10 chars)').max(1000),
    operatingHours: z.string().trim().min(3, 'Operating hours required').max(200),
  }),
  // Step 3
  z.object({
    province: z.string().min(1, 'Select a province'),
    town: z.string().trim().min(2, 'Town/City required').max(100),
    address: z.string().trim().min(5, 'Full address required').max(300),
    landmark: z.string().trim().max(200).optional().or(z.literal('')),
  }),
  // Step 4 - all optional
  z.object({}),
];

const STEPS = [
  { title: 'Owner Details', icon: User },
  { title: 'Business Details', icon: Store },
  { title: 'Location', icon: MapPin },
  { title: 'Media & Extras', icon: ImageIcon },
];

const RegisterBusiness = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<FormData>(emptyForm);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [photoFiles, setPhotoFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const logoInputRef = useRef<HTMLInputElement>(null);
  const photosInputRef = useRef<HTMLInputElement>(null);

  // Load draft
  useEffect(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Never restore passwords from localStorage for security
        setData({ ...emptyForm, ...parsed, password: '', confirmPassword: '' });
      }
    } catch {}
  }, []);

  // Save draft (excluding passwords)
  useEffect(() => {
    const { password, confirmPassword, ...safe } = data;
    localStorage.setItem(DRAFT_KEY, JSON.stringify(safe));
  }, [data]);

  if (authLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  // If already signed in, send them home
  if (user && !submitted) {
    return <Navigate to="/" replace />;
  }

  const update = <K extends keyof FormData>(key: K, value: FormData[K]) =>
    setData(prev => ({ ...prev, [key]: value }));

  const validateStep = (idx: number): boolean => {
    const schema = stepSchemas[idx];
    const result = schema.safeParse(data);
    if (!result.success) {
      const first = result.error.errors[0];
      toast.error(first.message);
      return false;
    }
    return true;
  };

  const next = () => {
    if (!validateStep(step)) return;
    setStep(s => Math.min(s + 1, STEPS.length - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const back = () => {
    setStep(s => Math.max(s - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const onLogoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) {
      toast.error('Logo must be under 5MB');
      return;
    }
    setLogoFile(f);
  };

  const onPhotosPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const valid = files.filter(f => f.size <= 5 * 1024 * 1024);
    if (valid.length !== files.length) toast.error('Some photos exceeded 5MB and were skipped');
    setPhotoFiles(prev => [...prev, ...valid].slice(0, 8));
  };

  const removePhoto = (i: number) => {
    setPhotoFiles(prev => prev.filter((_, idx) => idx !== i));
  };

  const slugify = (s: string) =>
    s.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 60) ||
    `vendor-${Date.now()}`;

  const uploadFile = async (file: File, path: string): Promise<string | null> => {
    const { error } = await supabase.storage.from('vendor-images').upload(path, file, {
      cacheControl: '3600', upsert: true,
    });
    if (error) {
      console.error('Upload error', error);
      return null;
    }
    const { data: pub } = supabase.storage.from('vendor-images').getPublicUrl(path);
    return pub.publicUrl;
  };

  const saveDraftReminder = async () => {
    if (!data.email.trim()) return;

    try {
      await supabase.functions.invoke('submit-business-application', {
        body: {
          mode: 'draft',
          sendReminder: true,
          application: {
            userId: user?.id ?? null,
            email: data.email.trim().toLowerCase(),
            ownerName: data.ownerName.trim() || undefined,
            phone: data.phone.trim() || undefined,
            businessName: data.businessName.trim() || undefined,
            category: data.category || undefined,
            description: data.description.trim() || undefined,
            operatingHours: data.operatingHours.trim() || undefined,
            province: data.province || undefined,
            town: data.town.trim() || undefined,
            address: data.address.trim() || undefined,
            landmark: data.landmark.trim() || undefined,
            deliveryAvailable: data.deliveryAvailable,
            minOrder: data.minOrder ? parseFloat(data.minOrder) : 0,
            deliveryFee: data.deliveryFee ? parseFloat(data.deliveryFee) : 0,
            whatsapp: data.whatsapp.trim() || undefined,
            instagram: data.instagram.trim() || undefined,
            facebook: data.facebook.trim() || undefined,
            tiktok: data.tiktok.trim() || undefined,
          },
        },
      });
      toast.success('Draft saved. We’ll remind you to finish your application.');
    } catch (error) {
      console.error('Draft reminder error', error);
      toast.error('Could not save your draft reminder');
    }
  };

  const submit = async () => {
    // Validate all steps
    for (let i = 0; i < stepSchemas.length; i++) {
      if (!validateStep(i)) {
        setStep(i);
        return;
      }
    }

    setSubmitting(true);
    try {
      // 1. Create the auth user (signs them in immediately if confirm-email is off)
      const redirectUrl = `${window.location.origin}/`;
      const { data: authData, error: signUpError } = await supabase.auth.signUp({
        email: data.email.trim().toLowerCase(),
        password: data.password,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: data.ownerName.trim() },
        },
      });
      if (signUpError) {
        toast.error(signUpError.message);
        setSubmitting(false);
        return;
      }

      const newUserId = authData.user?.id;

      // 2. Upload media (best-effort)
      const baseSlug = slugify(data.businessName);
      const ts = Date.now();
      let logoUrl: string | null = null;
      const photoUrls: string[] = [];

      if (logoFile) {
        logoUrl = await uploadFile(logoFile, `${baseSlug}-${ts}/logo-${logoFile.name}`);
      }
      for (let i = 0; i < photoFiles.length; i++) {
        const url = await uploadFile(photoFiles[i], `${baseSlug}-${ts}/photo-${i}-${photoFiles[i].name}`);
        if (url) photoUrls.push(url);
      }

      const { data: submissionResult, error: submissionError } = await supabase.functions.invoke('submit-business-application', {
        body: {
          mode: 'submit',
          application: {
            userId: newUserId ?? null,
            ownerName: data.ownerName.trim(),
            email: data.email.trim().toLowerCase(),
            phone: data.phone.trim(),
            businessName: data.businessName.trim(),
            category: data.category,
            description: data.description.trim(),
            operatingHours: data.operatingHours.trim(),
            province: data.province,
            town: data.town.trim(),
            address: data.address.trim(),
            landmark: data.landmark.trim() || null,
            deliveryAvailable: data.deliveryAvailable,
            minOrder: data.minOrder ? parseFloat(data.minOrder) : 0,
            deliveryFee: data.deliveryFee ? parseFloat(data.deliveryFee) : 0,
            whatsapp: data.whatsapp.trim() || null,
            instagram: data.instagram.trim() || null,
            facebook: data.facebook.trim() || null,
            tiktok: data.tiktok.trim() || null,
            logoUrl,
            photoUrls,
          },
        },
      });

      if (submissionError) {
        console.error('Business application submit error', submissionError);
        toast.error('Account created, but failed to save business details: ' + submissionError.message);
        setSubmitting(false);
        return;
      }

      if (!submissionResult?.success) {
        toast.error('Account created, but your business application could not be completed.');
        setSubmitting(false);
        return;
      }

      // Clear draft
      localStorage.removeItem(DRAFT_KEY);
      setSubmitted(true);
      toast.success('Application submitted!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-auth-gradient relative overflow-hidden flex items-center justify-center py-12 px-4">
        <div className="absolute inset-0 bg-black/20 pointer-events-none"></div>
        <div className="relative z-10 w-full max-w-md">
          <div className="backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl p-8 shadow-glass text-center">
            <div className="mx-auto w-20 h-20 rounded-full bg-white/20 backdrop-blur-sm border border-white/30 flex items-center justify-center mb-4">
              <CheckCircle2 className="w-10 h-10 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-2">🎉 Application Submitted!</h2>
            <p className="text-sm text-white/90 mb-4">
              Thank you for registering <span className="font-semibold">{data.businessName}</span> with Kota Kings SA.
            </p>
            <div className="text-left bg-white/10 border border-white/20 rounded-xl p-4 mb-6 space-y-2">
              <p className="text-sm font-semibold text-white">What happens next?</p>
              <ul className="text-xs text-white/85 space-y-1.5 list-disc list-inside">
                <li>Our team will review your application within 24–48 hours.</li>
                <li>You'll receive an email at <span className="font-semibold">{data.email}</span> once a decision is made.</li>
                <li>Sign in any time to check your application status.</li>
                <li>Once approved, you can start managing your store and accepting orders.</li>
              </ul>
            </div>
            <div className="flex flex-col gap-3">
              <Button onClick={() => navigate('/auth')} className="w-full bg-white text-kota-red hover:bg-white/90 font-semibold">Go to Sign In</Button>
              <Button variant="outline" onClick={() => navigate('/')} className="w-full bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white">Dismiss & Back to Home</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const progress = ((step + 1) / STEPS.length) * 100;
  const StepIcon = STEPS[step].icon;

  return (
    <div className="min-h-screen bg-auth-gradient relative overflow-hidden py-6 sm:py-10 px-4">
      <div className="absolute inset-0 bg-black/20 pointer-events-none"></div>
      <div className="container max-w-3xl mx-auto relative z-10">
      <div className="mb-6 text-center">
        <div className="inline-flex items-center gap-2 mb-3 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/30">
          <Store className="w-4 h-4 text-white" />
          <span className="text-xs font-semibold text-white">Vendor Onboarding</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold mb-1 text-white drop-shadow-lg">Register Your Business</h1>
        <p className="text-sm text-white/80">Join Kota Kings SA — reach more customers across South Africa.</p>
      </div>

      {/* Progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2 text-xs sm:text-sm">
          <span className="font-medium flex items-center gap-2 text-white">
            <StepIcon className="w-4 h-4 text-white" /> Step {step + 1} of {STEPS.length}: {STEPS[step].title}
          </span>
          <span className="text-white/70">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2 bg-white/20 [&>div]:bg-white" />
      </div>

      <div className={`backdrop-blur-glass bg-glass-gradient border border-white/20 rounded-3xl shadow-glass [&_label]:text-white [&_input]:bg-white/10 [&_input]:border-white/20 [&_input]:text-white [&_input]:placeholder:text-white/50 [&_input]:backdrop-blur-sm [&_textarea]:bg-white/10 [&_textarea]:border-white/20 [&_textarea]:text-white [&_textarea]:placeholder:text-white/50 [&_textarea]:backdrop-blur-sm [&_button[role=combobox]]:bg-white/10 [&_button[role=combobox]]:border-white/20 [&_button[role=combobox]]:text-white`}>
        <div className="pt-6 px-6 pb-6 space-y-4">
          {step === 0 && (
            <>
              <Field label="Full Name *" id="ownerName">
                <Input id="ownerName" value={data.ownerName} onChange={e => update('ownerName', e.target.value)} placeholder="Jane Doe" />
              </Field>
              <Field label="Email *" id="email">
                <Input id="email" type="email" value={data.email} onChange={e => update('email', e.target.value)} placeholder="you@example.com" />
              </Field>
              <Field label="Phone Number *" id="phone">
                <Input id="phone" type="tel" value={data.phone} onChange={e => update('phone', e.target.value)} placeholder="+27 71 234 5678" />
              </Field>
              <div className="grid sm:grid-cols-2 gap-4">
                <Field label="Password *" id="password">
                  <PasswordInput id="password" value={data.password} onChange={e => update('password', e.target.value)} placeholder="Min 8 characters" />
                </Field>
                <Field label="Confirm Password *" id="confirmPassword">
                  <PasswordInput id="confirmPassword" value={data.confirmPassword} onChange={e => update('confirmPassword', e.target.value)} placeholder="Re-enter password" />
                </Field>
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <Field label="Business Name *" id="businessName">
                <Input id="businessName" value={data.businessName} onChange={e => update('businessName', e.target.value)} placeholder="Mama's Kotas" />
              </Field>
              <Field label="Business Category *" id="category">
                <Select value={data.category} onValueChange={v => update('category', v)}>
                  <SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Business Description *" id="description">
                <Textarea id="description" rows={4} value={data.description} onChange={e => update('description', e.target.value)} placeholder="Tell customers what makes your business special..." />
              </Field>
              <Field label="Operating Hours *" id="operatingHours">
                <Input id="operatingHours" value={data.operatingHours} onChange={e => update('operatingHours', e.target.value)} placeholder="Mon-Sat 9am-9pm, Sun closed" />
              </Field>
            </>
          )}

          {step === 2 && (
            <>
              <Field label="Province *" id="province">
                <Select value={data.province} onValueChange={v => update('province', v)}>
                  <SelectTrigger><SelectValue placeholder="Select province" /></SelectTrigger>
                  <SelectContent>
                    {PROVINCES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Town / City *" id="town">
                <Input id="town" value={data.town} onChange={e => update('town', e.target.value)} placeholder="Pretoria" />
              </Field>
              <Field label="Full Address *" id="address">
                <Input id="address" value={data.address} onChange={e => update('address', e.target.value)} placeholder="123 Main St, Sunnyside" />
              </Field>
              <Field label="Nearest Landmark (optional)" id="landmark">
                <Input id="landmark" value={data.landmark} onChange={e => update('landmark', e.target.value)} placeholder="Next to Sunnyside Mall" />
              </Field>
            </>
          )}

          {step === 3 && (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between rounded-lg border-2 border-kota-yellow/30 bg-kota-cream/30 p-3">
                  <div>
                    <Label className="text-base">Delivery Available</Label>
                    <p className="text-xs text-muted-foreground">Do you offer delivery?</p>
                  </div>
                  <Switch checked={data.deliveryAvailable} onCheckedChange={v => update('deliveryAvailable', v)} />
                </div>
                {data.deliveryAvailable && (
                  <div className="grid sm:grid-cols-2 gap-4">
                    <Field label="Minimum Order (R)" id="minOrder">
                      <Input id="minOrder" type="number" min="0" step="0.01" value={data.minOrder} onChange={e => update('minOrder', e.target.value)} placeholder="0.00" />
                    </Field>
                    <Field label="Delivery Fee (R)" id="deliveryFee">
                      <Input id="deliveryFee" type="number" min="0" step="0.01" value={data.deliveryFee} onChange={e => update('deliveryFee', e.target.value)} placeholder="8.00" />
                    </Field>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2">
                <Label className="text-base">Business Logo</Label>
                <input ref={logoInputRef} type="file" accept="image/*" onChange={onLogoPick} className="hidden" />
                <Button type="button" variant="outline" onClick={() => logoInputRef.current?.click()} className="w-full border-kota-red/40 text-kota-red hover:bg-kota-red/10">
                  <Upload className="w-4 h-4 mr-2" />
                  {logoFile ? `Selected: ${logoFile.name}` : 'Upload logo'}
                </Button>
              </div>

              <div className="space-y-3">
                <Label className="text-base">Business Photos (up to 8)</Label>
                <input ref={photosInputRef} type="file" accept="image/*" multiple onChange={onPhotosPick} className="hidden" />
                <Button type="button" variant="outline" onClick={() => photosInputRef.current?.click()} className="w-full border-kota-red/40 text-kota-red hover:bg-kota-red/10">
                  <Upload className="w-4 h-4 mr-2" />Add photos
                </Button>
                {photoFiles.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {photoFiles.map((f, i) => (
                      <div key={i} className="relative aspect-square rounded-md overflow-hidden border">
                        <img src={URL.createObjectURL(f)} alt="" className="w-full h-full object-cover" />
                        <button type="button" onClick={() => removePhoto(i)}
                          className="absolute top-1 right-1 bg-black/60 text-white rounded-full p-0.5">
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-3">
                <Label className="text-base text-muted-foreground">Optional contact / socials</Label>
                <Field label="WhatsApp Number" id="whatsapp">
                  <Input id="whatsapp" value={data.whatsapp} onChange={e => update('whatsapp', e.target.value)} placeholder="+27 71 234 5678" />
                </Field>
                <div className="grid sm:grid-cols-3 gap-3">
                  <Field label="Instagram" id="instagram">
                    <Input id="instagram" value={data.instagram} onChange={e => update('instagram', e.target.value)} placeholder="@handle or URL" />
                  </Field>
                  <Field label="Facebook" id="facebook">
                    <Input id="facebook" value={data.facebook} onChange={e => update('facebook', e.target.value)} placeholder="Page URL" />
                  </Field>
                  <Field label="TikTok" id="tiktok">
                    <Input id="tiktok" value={data.tiktok} onChange={e => update('tiktok', e.target.value)} placeholder="@handle or URL" />
                  </Field>
                </div>
              </div>
            </>
          )}

          {/* Nav buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-white/20 mt-2">
            <Button variant="outline" onClick={back} disabled={step === 0 || submitting} className="sm:w-auto bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white">
              <ChevronLeft className="w-4 h-4 mr-1" />Back
            </Button>
            <div className="flex-1 hidden sm:block" />
            <div className="flex items-center gap-1 text-xs text-white/70 sm:mr-2">
              <Save className="w-3 h-3" /> Draft auto-saved
            </div>
            <Button type="button" variant="outline" onClick={saveDraftReminder} disabled={submitting || !data.email.trim()} className="sm:w-auto bg-white/10 border-white/30 text-white hover:bg-white/20 hover:text-white">
              Save & finish later
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={next} disabled={submitting} className="sm:w-auto bg-white text-kota-red hover:bg-white/90 font-semibold">
                Next<ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={submit} disabled={submitting} className="sm:w-auto bg-white text-kota-red hover:bg-white/90 font-semibold shadow-glow">
                {submitting ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Submitting...</> : 'Submit Application'}
              </Button>
            )}
          </div>
        </div>
      </div>

      <p className="text-xs text-center text-white/80 mt-4">
        Already have an account? <button className="underline text-white hover:text-white/90 transition-colors font-semibold" onClick={() => navigate('/auth')}>Sign in</button>
      </p>
      </div>
    </div>
  );
};

const Field = ({ label, id, children }: { label: string; id: string; children: React.ReactNode }) => (
  <div className="space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    {children}
  </div>
);

export default RegisterBusiness;
