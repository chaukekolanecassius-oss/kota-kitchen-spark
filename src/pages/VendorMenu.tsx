import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { Loader2, Phone, MapPin, Clock, ChevronLeft, UtensilsCrossed } from 'lucide-react';
import { preloadAllWithProgress } from '@/lib/image';
import StoreLoader from '@/components/StoreLoader';


interface Vendor {
  id: string;
  business_name: string;
  place: string | null;
  address: string | null;
  phone: string | null;
  description: string | null;
  opening_hours_text: string | null;
  logo_url: string | null;
  banner_url: string | null;
  hero_url: string | null;
}

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_available: boolean;
}

const VendorMenu = () => {
  const { slug } = useParams<{ slug: string }>();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuImages, setMenuImages] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState('Connecting to the store…');
  const [progress, setProgress] = useState(0);
  const [activeCategory, setActiveCategory] = useState<string>('all');

  useEffect(() => {
    if (slug) {
      fetchVendorData();
    }
  }, [slug]);

  const fetchVendorData = async () => {
    try {
      setStage('Connecting to the store…');
      setProgress(5);
      // Fetch vendor info
      const { data: vendorData, error: vendorError } = await supabase
        .from('vendors')
        .select('id, business_name, place, address, phone, description, opening_hours_text, logo_url, banner_url, hero_url')
        .eq('slug', slug)
        .eq('status', 'approved')
        .single();

      if (vendorError || !vendorData) {
        console.error('Vendor not found');
        setLoading(false);
        return;
      }

      setVendor(vendorData);
      setStage('Loading the menu…');
      setProgress(20);

      // Fetch menu items
      const { data: items, error: itemsError } = await supabase
        .from('menu_items')
        .select('*')
        .eq('vendor_id', vendorData.id)
        .eq('is_available', true)
        .order('category', { ascending: true });

      if (!itemsError && items) {
        setMenuItems(items);
      }

      setStage('Loading store photos…');
      setProgress(32);
      // Fetch menu images from storage
      const { data: files } = await supabase.storage
        .from('vendor-images')
        .list(`${vendorData.id}/menu`, { limit: 20 });

      let imageUrls: string[] = [];
      if (files && files.length > 0) {
        imageUrls = files
          .filter(file => file.name !== '.emptyFolderPlaceholder')
          .map(file => {
            const { data } = supabase.storage
              .from('vendor-images')
              .getPublicUrl(`${vendorData.id}/menu/${file.name}`);
            return data.publicUrl;
          });
        setMenuImages(imageUrls);
      }

      // Hold the branded loader until every image is downloaded and decoded so
      // the page reveals fully painted.
      const itemImages = (items || []).flatMap((i) => {
        if (!i.image_url) return [];
        try {
          const parsed = JSON.parse(i.image_url);
          if (Array.isArray(parsed)) return parsed as string[];
        } catch { /* plain URL */ }
        return [i.image_url as string];
      });
      await preloadAllWithProgress(
        [vendorData.hero_url, vendorData.banner_url, vendorData.logo_url, ...imageUrls, ...itemImages],
        {
          width: 800,
          height: 600,
          onProgress: (loaded, total) => {
            if (!total) return;
            setStage(`Loading images ${loaded}/${total}…`);
            setProgress(32 + Math.round((loaded / total) * 63));
          },
        },
      );
      setStage('Almost there…');
      setProgress(98);
    } catch (error) {
      console.error('Error fetching vendor data:', error);
    } finally {
      setProgress(100);
      setStage('Ready');
      setLoading(false);
    }
  };

  const categories = ['all', ...new Set(menuItems.map(item => item.category))];
  const filteredItems = activeCategory === 'all' 
    ? menuItems 
    : menuItems.filter(item => item.category === activeCategory);

  const gate = <StoreLoader key="store-gate" done={!loading} label={stage} progress={progress} />;


  if (loading) {
    return (
      <>
        {gate}
        <div className="min-h-screen bg-background" />
      </>
    );
  }


  if (!vendor) {
    return (
      <>
      {gate}
      <div className="min-h-screen flex flex-col items-center justify-center p-4">
        <UtensilsCrossed className="h-16 w-16 text-muted-foreground mb-4" />
        <h1 className="text-2xl font-bold mb-2">Store Not Found</h1>
        <p className="text-muted-foreground mb-4">This store doesn't exist or isn't available.</p>
        <Link to="/">
          <Button>Go Home</Button>
        </Link>
      </div>
      </>
    );
  }

  return (
    <>
    {gate}
    <div className="min-h-screen bg-background">

      {/* Hero Image (if available) */}
      {vendor.hero_url && (
        <div className="relative h-64 md:h-80 lg:h-96">
          <img 
            src={vendor.hero_url} 
            alt={`${vendor.business_name} Hero`}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-6">
            <div className="container mx-auto flex items-end gap-4">
              {vendor.logo_url && (
                <img 
                  src={vendor.logo_url} 
                  alt={vendor.business_name} 
                  className="w-20 h-20 rounded-lg border-4 border-background object-cover"
                />
              )}
              <div className="text-white">
                <h1 className="text-2xl md:text-3xl font-bold">{vendor.business_name}</h1>
                <p className="text-white/80">{vendor.place}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Banner (fallback when no hero) */}
      {!vendor.hero_url && (
        <div 
          className="h-48 md:h-64 bg-gradient-to-r from-primary/20 to-primary/40 relative"
          style={vendor.banner_url ? { backgroundImage: `url(${vendor.banner_url})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}
        >
          <div className="absolute inset-0 bg-black/30" />
          <div className="container mx-auto px-4 h-full flex items-end pb-6 relative z-10">
            <div className="flex items-end gap-4">
              {vendor.logo_url && (
                <img 
                  src={vendor.logo_url} 
                  alt={vendor.business_name} 
                  className="w-20 h-20 rounded-lg border-4 border-background object-cover"
                />
              )}
              <div className="text-white">
                <h1 className="text-2xl md:text-3xl font-bold">{vendor.business_name}</h1>
                <p className="text-white/80">{vendor.place}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="container mx-auto px-4 py-6">
        <Link to="/" className="inline-flex items-center text-muted-foreground hover:text-foreground mb-6">
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Home
        </Link>

        {/* Store Info */}
        <div className="grid md:grid-cols-3 gap-4 mb-8">
          {vendor.address && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 flex-shrink-0" />
              <span>{vendor.address}</span>
            </div>
          )}
          {vendor.phone && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Phone className="h-4 w-4 flex-shrink-0" />
              <a href={`tel:${vendor.phone}`} className="hover:text-primary">{vendor.phone}</a>
            </div>
          )}
          {vendor.opening_hours_text && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="h-4 w-4 flex-shrink-0" />
              <span>{vendor.opening_hours_text}</span>
            </div>
          )}
        </div>

        {vendor.description && (
          <p className="text-muted-foreground mb-8">{vendor.description}</p>
        )}

        {/* Menu Images Gallery */}
        {menuImages.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">Menu Photos</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {menuImages.map((url, index) => (
                <img 
                  key={index}
                  src={url} 
                  alt={`Menu ${index + 1}`}
                  className="w-full h-48 object-cover rounded-lg border cursor-pointer hover:opacity-90 transition-opacity"
                  onClick={() => window.open(url, '_blank')}
                />
              ))}
            </div>
          </div>
        )}

        {/* Menu Items */}
        {menuItems.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-4">Menu Items</h2>
            
            {/* Category Filter */}
            <div className="flex flex-wrap gap-2 mb-6">
              {categories.map(category => (
                <Badge
                  key={category}
                  variant={activeCategory === category ? 'default' : 'outline'}
                  className="cursor-pointer capitalize"
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </Badge>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredItems.map(item => (
                <Card key={item.id} className="overflow-hidden">
                  {item.image_url && (() => {
                    let images: string[] = [];
                    try { const p = JSON.parse(item.image_url); if (Array.isArray(p)) images = p; } catch {}
                    if (images.length === 0) images = [item.image_url];
                    return images.length > 1 ? (
                      <Carousel className="w-full">
                        <CarouselContent>
                          {images.map((url, i) => (
                            <CarouselItem key={i}>
                              <img src={url} alt={`${item.name} ${i+1}`} className="w-full h-40 object-cover" />
                            </CarouselItem>
                          ))}
                        </CarouselContent>
                        <CarouselPrevious className="left-1 h-7 w-7" />
                        <CarouselNext className="right-1 h-7 w-7" />
                      </Carousel>
                    ) : (
                      <img src={images[0]} alt={item.name} className="w-full h-40 object-cover" />
                    );
                  })()}
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="font-semibold">{item.name}</h3>
                      <span className="font-bold text-primary">R{item.price.toFixed(2)}</span>
                    </div>
                    {item.description && (
                      <p className="text-sm text-muted-foreground">{item.description}</p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {menuImages.length === 0 && menuItems.length === 0 && (
          <div className="text-center py-12">
            <UtensilsCrossed className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">Menu Coming Soon</h3>
            <p className="text-muted-foreground">This store's menu is being prepared.</p>
          </div>
        )}

        {/* Contact Link */}
        <div className="mt-10 text-center">
          <Link to={`/vendor/${slug}/contact`}>
            <Button variant="outline" size="lg">
              Contact This Store
            </Button>
          </Link>
        </div>
      </div>
    </div>
    </>
  );

};

export default VendorMenu;
