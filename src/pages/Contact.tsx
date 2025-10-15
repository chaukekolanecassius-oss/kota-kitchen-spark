import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MapPin, Phone, MessageCircle, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";
import QRCodeDownload from "@/components/QRCodeDownload";

const contactSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  phone: z.string().trim().min(1, "Phone number is required").max(20),
  email: z.string().trim().optional(),
  message: z.string().trim().min(1, "Message is required").max(1000),
});
const Contact = () => {
  const {
    toast
  } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    message: ""
  });
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form data
    try {
      const validatedData = contactSchema.parse(formData);
      
      // Format message for WhatsApp
      const whatsappMessage = `*New Contact Message*\n\nName: ${validatedData.name}\nPhone: ${validatedData.phone}${validatedData.email ? `\nEmail: ${validatedData.email}` : ''}\n\nMessage:\n${validatedData.message}`;
      
      // WhatsApp number (060 901 6979 formatted for international)
      const whatsappNumber = "27609016979";
      
      // Create WhatsApp link
      const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappMessage)}`;
      
      // Open WhatsApp
      window.open(whatsappUrl, '_blank');
      
      toast({
        title: "Opening WhatsApp",
        description: "Your message is ready to send via WhatsApp!",
        variant: "success"
      });
      
      // Clear form
      setFormData({
        name: "",
        phone: "",
        email: "",
        message: ""
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        toast({
          title: "Validation Error",
          description: error.errors[0].message,
          variant: "destructive"
        });
      }
    }
  };
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };
  return <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-12 md:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
            Get in Touch
          </h1>
          <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Have questions? Want to place a special order? We'd love to hear from you!
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
          {/* Contact Form */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl md:text-2xl">Send us a Message</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4 md:space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Your Name</Label>
                    <Input id="name" name="name" value={formData.name} onChange={handleChange} placeholder="Enter your name" className="min-h-[44px]" required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone Number</Label>
                    <Input id="phone" name="phone" type="tel" value={formData.phone} onChange={handleChange} placeholder="Your phone number" className="min-h-[44px]" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email (Optional)</Label>
                  <Input id="email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="your.email@example.com" className="min-h-[44px]" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea id="message" name="message" value={formData.message} onChange={handleChange} placeholder="Tell us how we can help you..." rows={4} className="min-h-[110px] resize-none" required />
                </div>
                <Button type="submit" size="lg" className="w-full bg-gradient-to-r from-kota-red to-kota-yellow hover:from-kota-red/90 hover:to-kota-yellow/90 text-primary-foreground font-semibold min-h-[48px] text-base md:text-lg">
                  Send Message
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Contact Information */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl md:text-2xl">Visit Our Kitchen</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start space-x-3">
                  
                  <div>
                    
                    
                  </div>
                </div>
                <div className="flex items-start space-x-3">
                  <Phone className="h-5 w-5 text-kota-red mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm md:text-base">Phone</h3>
                    <p className="text-muted-foreground text-sm md:text-base">060 901 6979 &amp; 068 467 5821</p>
                  </div>
                </div>
                
                <div className="flex items-start space-x-3">
                  <Clock className="h-5 w-5 text-kota-red mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-sm md:text-base">Hours</h3>
                    <div className="text-muted-foreground text-xs md:text-sm">
                      <p>Monday - Friday: 09:00 AM - 08:00 PM</p>
                      <p>Saturday: 09:00 AM - 09:00 PM</p>
                      <p>Sunday: 09:00 PM - 8:00 PM</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <QRCodeDownload />
          </div>
        </div>
      </div>
    </div>;
};
export default Contact;