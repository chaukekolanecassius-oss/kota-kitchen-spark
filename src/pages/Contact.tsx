import { useState, useEffect } from "react";
import SEO from "@/components/SEO";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Phone, Clock, Store, Loader2, CheckCircle } from "lucide-react";

import { z } from "zod";
import { Link } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";
import QRCodeDownload from "@/components/QRCodeDownload";
import AnimatedSignInButton from "@/components/AnimatedSignInButton";
import storeIcon from "@/assets/store-icon.jpg";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  phone: z.string().trim().transform(v => v.replace(/\D/g, '')).pipe(z.string().regex(/^\d{9}$/, "Enter 9 digits after +27")),
  email: z.string().trim().email("Invalid email").optional().or(z.literal('')),
  message: z.string().trim().min(1, "Message is required").max(1000)
});

interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  description: string | null;
  phone: string | null;
  address: string | null;
  place: string | null;
  opening_hours_text: string | null;
  logo_url: string | null;
  banner_url: string | null;
}

const Contact = () => {
  const { profile, user } = useAuth();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: ""
  });

  useEffect(() => {
    if (profile?.nearest_shop) {
      fetchVendor(profile.nearest_shop);
    } else {
      setLoading(false);
    }
  }, [profile?.nearest_shop]);

  const fetchVendor = async (vendorId: string) => {
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name, slug, description, phone, address, place, opening_hours_text, logo_url, banner_url')
        .eq('id', vendorId)
        .eq('status', 'approved')
        .maybeSingle();

      if (error) throw error;
      setVendor(data);
    } catch (error) {
      console.error('Error fetching vendor:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!vendor) return;

    try {
      const validatedData = contactSchema.parse(formData);
      setSubmitting(true);

      const { error } = await supabase
        .from('contact_messages')
        .insert({
          vendor_id: vendor.id,
          customer_name: validatedData.name,
          customer_phone: validatedData.phone,
          customer_email: validatedData.email || '',
          message: validatedData.message,
        });

      if (error) throw error;

      // Notify vendor owner via push notification
      try {
        await supabase.functions.invoke('notify-vendor-contact-message', {
          body: {
            vendorId: vendor.id,
            customerName: validatedData.name,
            customerPhone: validatedData.phone,
            message: validatedData.message,
          }
        });
      } catch (notifyError) {
        console.error('Failed to notify vendor owner:', notifyError);
        // Don't block the success flow if notification fails
      }

      setSubmitted(true);
      setFormData({ name: "", phone: "", email: "", message: "" });
    } catch (error) {
      if (error instanceof z.ZodError) {
        // Validation error - silent
      } else {
        console.error('Error sending message:', error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
    if (submitted) setSubmitted(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-kota-red" />
      </div>
    );
  }

  // No store selected
  if (!profile?.nearest_shop || !vendor) {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
              Contact Store
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
              Please select a preferred store to contact them
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <Card className="max-w-md mx-auto text-center p-8">
            <img src={storeIcon} alt="Kota Kings store icon" className="h-20 w-20 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Store Selected</h2>
            <p className="text-muted-foreground mb-6">
              {user ? "Go to settings to select your preferred store to contact them." : "Sign in and select a store to contact them."}
            </p>
            {user ? (
              <Link to="/settings">
                <Button className="bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90">
                  Go to Settings
                </Button>
              </Link>
            ) : (
              <AnimatedSignInButton />
            )}
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <SEO
        title="Contact Kota Kings — Get in Touch with Our Stores"
        description="Contact Kota Kings stores directly. Find store hours, phone numbers, addresses and send us a message about your order."
        path="/contact"
      />
      {/* Header */}
      <div 
        className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16"
        style={vendor.banner_url ? {
          backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${vendor.banner_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : {}}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          {vendor.logo_url && (
            <img 
              src={vendor.logo_url} 
              alt={vendor.business_name} 
              className="w-20 h-20 rounded-full mx-auto mb-4 object-cover border-4 border-white shadow-lg"
            />
          )}
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-2">
            Contact {vendor.business_name}
          </h1>
          {vendor.place && (
            <p className="text-lg text-primary-foreground/80">{vendor.place}</p>
          )}
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
          {/* Contact Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl">Send a Message</CardTitle>
            </CardHeader>
            <CardContent>
              {submitted ? (
                <div className="text-center py-8">
                  <CheckCircle className="h-16 w-16 mx-auto text-green-500 mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Message Sent!</h3>
                  <p className="text-muted-foreground mb-4">
                    Thank you for contacting {vendor.business_name}. They will get back to you soon.
                  </p>
                  <Button onClick={() => setSubmitted(false)} variant="outline">
                    Send Another Message
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">Your Name</Label>
                      <Input 
                        id="name" 
                        name="name" 
                        value={formData.name} 
                        onChange={handleChange} 
                        placeholder="Enter your name" 
                        className="min-h-[44px]" 
                        required 
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone Number *</Label>
                      <div className="relative">
                        <Input 
                          id="phone" 
                          name="phone" 
                          type="tel" 
                          value={formData.phone} 
                          onChange={(e) => {
                            let digits = e.target.value.replace(/\D/g, '');
                            if (digits.startsWith('0')) digits = digits.slice(1);
                            digits = digits.slice(0, 9);
                            // Format with dashes: XX-XXX-XXXX
                            let formatted = digits;
                            if (digits.length > 2) {
                              formatted = digits.slice(0, 2) + '-' + digits.slice(2);
                            }
                            if (digits.length > 5) {
                              formatted = digits.slice(0, 2) + '-' + digits.slice(2, 5) + '-' + digits.slice(5);
                            }
                            setFormData(prev => ({ ...prev, phone: formatted }));
                          }}
                          placeholder="XX-XXX-XXXX" 
                          className="min-h-[44px] pl-12" 
                          required 
                          maxLength={11}
                          pattern="[\d-]+"
                          title="Enter 9 digits after +27"
                        />
                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">+27</span>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email (Optional)</Label>
                    <Input 
                      id="email" 
                      name="email" 
                      type="email" 
                      value={formData.email} 
                      onChange={handleChange} 
                      placeholder="your.email@example.com" 
                      className="min-h-[44px]" 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="message">Message</Label>
                    <Textarea 
                      id="message" 
                      name="message" 
                      value={formData.message} 
                      onChange={handleChange} 
                      placeholder="Tell us how we can help you..." 
                      rows={4} 
                      className="min-h-[110px] resize-none" 
                      required 
                    />
                  </div>
                  <Button 
                    type="submit" 
                    size="lg" 
                    disabled={submitting}
                    className="w-full bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold min-h-[48px] text-base md:text-lg"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Sending...
                      </>
                    ) : (
                      "Send Message"
                    )}
                  </Button>
                </form>
              )}
            </CardContent>
          </Card>

          {/* Store Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl md:text-2xl">Store Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {vendor.address && (
                  <div className="flex items-start space-x-3">
                    <MapPin className="h-5 w-5 text-kota-red mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm md:text-base">Address</h3>
                      <p className="text-muted-foreground text-sm md:text-base">{vendor.address}</p>
                    </div>
                  </div>
                )}
                {vendor.phone && (
                  <div className="flex items-start space-x-3">
                    <Phone className="h-5 w-5 text-kota-red mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm md:text-base">Phone</h3>
                      <a 
                        href={`tel:${vendor.phone.replace(/\s/g, '')}`}
                        className="text-kota-red hover:text-kota-red/80 text-sm md:text-base underline underline-offset-2 transition-colors"
                      >
                        {vendor.phone}
                      </a>
                    </div>
                  </div>
                )}
                {vendor.opening_hours_text && (
                  <div className="flex items-start space-x-3">
                    <Clock className="h-5 w-5 text-kota-red mt-1 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-sm md:text-base">Hours</h3>
                      <p className="text-muted-foreground text-sm md:text-base whitespace-pre-line">
                        {vendor.opening_hours_text}
                      </p>
                    </div>
                  </div>
                )}
                {vendor.description && (
                  <div className="pt-4 border-t">
                    <h3 className="font-semibold text-sm md:text-base mb-2">About</h3>
                    <p className="text-muted-foreground text-sm md:text-base">
                      {vendor.description}
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>

            <QRCodeDownload />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Contact;
