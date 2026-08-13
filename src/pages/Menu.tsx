import { useEffect, useState, useRef, useMemo } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Store, FlaskConical, Search, X } from "lucide-react";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import Autoplay from "embla-carousel-autoplay";
import { Link, useSearchParams } from "react-router-dom";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import AnimatedSignInButton from "@/components/AnimatedSignInButton";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";
import { isDemoVendor } from "@/hooks/useDemoStore";
import comingSoonImage from "@/assets/coming-soon-hq.png";
import storeIcon from "@/assets/store-icon.jpg";
import { SmartImage } from "@/components/ui/smart-image";
import { warmImages, preloadAllWithProgress } from "@/lib/image";
import StoreLoader from "@/components/StoreLoader";

import { useIsMobile } from "@/hooks/use-mobile";
import DesktopKotaMenu from "@/components/menu/DesktopKotaMenu";


// Parse image_url which may be a JSON array or single URL
const parseItemImages = (imageUrl: string | null): string[] => {
  if (!imageUrl) return [];
  try {
    const parsed = JSON.parse(imageUrl);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {}
  return [imageUrl];
};

interface MenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
  is_available: boolean;
}

interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  description: string | null;
  banner_url: string | null;
  logo_url: string | null;
  place: string | null;
}

const Menu = () => {
  const { addItem } = useCart();
  const { profile, user } = useAuth();
  const isMobile = useIsMobile();
  const [searchParams, setSearchParams] = useSearchParams();
  const [vendor, setVendor] = useState<Vendor | null>(null);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [stage, setStage] = useState("Connecting to your store…");
  const [progress, setProgress] = useState(0);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const searchRef = useRef<HTMLInputElement>(null);

  const isDemo = isDemoVendor(profile?.nearest_shop);

  // Focus the search box when arriving from the home search bar
  useEffect(() => {
    if (!loading && searchParams.get("focus") === "1") {
      searchRef.current?.focus();
      searchRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    }
  }, [loading, searchParams]);

  useEffect(() => {
    const next = new URLSearchParams(searchParams);
    if (query) next.set("q", query);
    else next.delete("q");
    if (category) next.set("category", category);
    else next.delete("category");
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category]);

  const categories = useMemo(
    () => Array.from(new Set(menuItems.map((i) => i.category).filter(Boolean))),
    [menuItems]
  );

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return menuItems.filter((item) => {
      const matchesCategory =
        !category || (item.category || "").toLowerCase() === category.toLowerCase();
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.category || "").toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [menuItems, query, category]);


  useEffect(() => {
    if (profile?.nearest_shop) {
      fetchVendorAndMenu(profile.nearest_shop);
    } else {
      setLoading(false);
    }
  }, [profile?.nearest_shop]);

  const fetchVendorAndMenu = async (vendorId: string) => {
    try {
      setStage("Connecting to your store…");
      setProgress(5);
      // Fetch vendor details
      const { data: vendorData, error: vendorError } = await supabase
        .from('vendors')
        .select('id, business_name, slug, description, banner_url, logo_url, place')
        .eq('id', vendorId)
        .eq('status', 'approved')
        .maybeSingle();

      if (vendorError) throw vendorError;
      
      if (vendorData) {
        setVendor(vendorData);
        setStage("Loading the menu…");
        setProgress(20);

        // Fetch menu items for this vendor
        const { data: menuData, error: menuError } = await supabase
          .from('menu_items')
          .select('*')
          .eq('vendor_id', vendorId)
          .eq('is_available', true)
          .order('category', { ascending: true });

        if (menuError) throw menuError;
        const items = menuData || [];
        setMenuItems(items);
        setProgress(35);

        // Hold the branded loader until every image is downloaded and decoded,
        // so the page reveals fully painted — never mid-load.
        const itemImages = items.flatMap((i) => parseItemImages(i.image_url));
        const allImages = [vendorData.banner_url, vendorData.logo_url, ...itemImages];
        setStage(allImages.filter(Boolean).length ? "Loading images…" : "Almost there…");
        await preloadAllWithProgress(allImages, {
          width: 400,
          height: 400,
          onProgress: (loaded, total) => {
            if (!total) return;
            setStage(`Loading images ${loaded}/${total}…`);
            setProgress(35 + Math.round((loaded / total) * 60));
          },
        });
        setStage("Almost there…");
        setProgress(98);
        warmImages([vendorData.banner_url, vendorData.logo_url], {
          width: 1200,
          height: 600,
          eager: 2,
        });
      }
    } catch (error) {
      console.error('Error fetching vendor menu:', error);
    } finally {
      setProgress(100);
      setStage("Ready");
      setLoading(false);
    }
  };


  const handleAddToCart = (item: MenuItem) => {
    addItem({
      id: item.id,
      name: item.name,
      description: item.description || '',
      price: item.price,
      image: parseItemImages(item.image_url)[0] || comingSoonImage,
      category: item.category,
    });
  };

  // The branded loader stays mounted across the loading -> loaded switch so it
  // can fade out over the finished page instead of popping away.
  const gate = <StoreLoader key="store-gate" done={!loading} label={stage} progress={progress} />;

  if (loading) {
    return (
      <>
        {gate}
        <div className="min-h-screen bg-background" />
      </>
    );
  }


  // No store selected
  if (!profile?.nearest_shop || !vendor) {
    return (
      <>
      {gate}
      <div className="min-h-screen bg-background">

        <div className="bg-gradient-to-r from-kota-green to-kota-green-light py-12 md:py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-4">
              Select Your Store
            </h1>
            <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
              Please select a preferred store to view their menu
            </p>
          </div>
        </div>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
          <Card className="max-w-md mx-auto text-center p-8">
            <img src={storeIcon} alt="Store" className="h-20 w-20 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">No Store Selected</h2>
            <p className="text-muted-foreground mb-6">
              {user ? "Go to settings to select your preferred store and view their delicious menu!" : "Sign in and select a store to see their menu."}
            </p>
            {user ? (
              <Link to="/settings">
                <Button className="bg-gradient-to-r from-kota-green to-kota-green-light hover:from-kota-green/90 hover:to-kota-green-light/90">
                  Go to Settings
                </Button>
              </Link>
            ) : (
              <AnimatedSignInButton />
            )}
          </Card>
        </div>
      </div>
      </>
    );
  }

  if (!isMobile) {
    return (
      <>
        {gate}
        <DesktopKotaMenu
          vendor={vendor}
          items={menuItems}
          isDemo={isDemo}
          parseItemImages={parseItemImages}
          onAdd={(item) => handleAddToCart(item as MenuItem)}
        />
      </>
    );
  }

  return (
    <>
    {gate}
    <div className="min-h-screen bg-background">

      {/* Header with vendor info */}
      <div 
        className="bg-gradient-to-r from-kota-green to-kota-green-light py-12 md:py-16 relative"
        style={vendor.banner_url ? {
          backgroundImage: `linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${vendor.banner_url})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center'
        } : {}}
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          {isDemo && (
            <Badge variant="outline" className="mb-4 bg-background/20 border-white text-white text-sm px-3 py-1">
              <FlaskConical className="h-4 w-4 mr-1 inline" />
              DEMO STORE
            </Badge>
          )}
          {vendor.logo_url && (
            <SmartImage
              src={vendor.logo_url}
              alt={vendor.business_name}
              width={80}
              height={80}
              priority
              className="w-20 h-20 object-cover"
              wrapperClassName="w-20 h-20 rounded-full mx-auto mb-4 border-4 border-white shadow-lg"
            />
          )}
          <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold text-primary-foreground mb-2">
            {vendor.business_name}
          </h1>
          {vendor.place && (
            <p className="text-lg text-primary-foreground/80 mb-2">{vendor.place}</p>
          )}
          {vendor.description && (
            <p className="text-lg md:text-xl text-primary-foreground/90 max-w-2xl mx-auto">
              {vendor.description}
            </p>
          )}
          {isDemo && (
            <p className="text-sm text-primary-foreground/70 mt-4 max-w-xl mx-auto">
              This is a demo store for testing. Orders placed here are not real.
            </p>
          )}
        </div>
      </div>

      {/* Search + category filter */}
      <div className="sticky top-0 z-20 border-b border-border/60 bg-background/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search food..."
              className="h-11 rounded-full pl-9 pr-9"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
        {categories.length > 0 && (
          <div className="mx-auto mt-3 flex max-w-7xl gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => setCategory("")}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold ${!category ? "bg-kota-green text-primary-foreground" : "bg-muted text-foreground"}`}
            >
              All
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(category.toLowerCase() === cat.toLowerCase() ? "" : cat)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${category.toLowerCase() === cat.toLowerCase() ? "bg-kota-green text-primary-foreground" : "bg-muted text-foreground"}`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Menu Grid */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 md:py-16">
        {filteredItems.length === 0 ? (
          <div className="text-center py-12">
            <Store className="h-16 w-16 mx-auto text-muted-foreground mb-4" />
            <h2 className="text-xl font-semibold mb-2">
              {menuItems.length === 0 ? "No Menu Items Yet" : "No matches found"}
            </h2>
            <p className="text-muted-foreground">
              {menuItems.length === 0
                ? "This store hasn't added any menu items yet. Check back soon!"
                : "Try a different search or category."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 md:gap-6">
            {filteredItems.map((item) => (
              <Card
                key={item.id}

                className="overflow-hidden hover:shadow-xl transition-all duration-300 group bg-card/95 backdrop-blur-sm border-2 border-border/50"
              >
                <CardHeader className="p-0">
                  {(() => {
                    const images = parseItemImages(item.image_url);
                    if (images.length === 0) {
                      return (
                        <div className="aspect-square overflow-hidden bg-muted/30 flex items-center justify-center">
                          <img src={comingSoonImage} alt={item.name} className="w-full h-full object-cover" />
                        </div>
                      );
                    }
                    if (images.length === 1) {
                      return (
                        <div className="aspect-square overflow-hidden bg-muted/30">
                          <SmartImage
                            src={images[0]}
                            alt={item.name}
                            width={400}
                            height={400}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            wrapperClassName="w-full h-full"
                          />
                        </div>
                      );
                    }
                    return (
                      <Carousel className="w-full" opts={{ loop: true }} plugins={[Autoplay({ delay: 3000, stopOnInteraction: false })]}>
                        <CarouselContent>
                          {images.map((url, i) => (
                            <CarouselItem key={i}>
                              <div className="aspect-square overflow-hidden bg-muted/30">
                                <SmartImage
                                  src={url}
                                  alt={`${item.name} ${i + 1}`}
                                  width={400}
                                  height={400}
                                  className="w-full h-full object-cover"
                                  wrapperClassName="w-full h-full"
                                />
                              </div>
                            </CarouselItem>
                          ))}
                        </CarouselContent>
                        <CarouselPrevious className="left-2 h-7 w-7" />
                        <CarouselNext className="right-2 h-7 w-7" />
                      </Carousel>
                    );
                  })()}
                </CardHeader>
                <CardContent className="p-3 md:p-6 bg-background/95">
                  <div className="flex items-start justify-between mb-3 gap-2">
                    <CardTitle className="text-sm md:text-lg leading-tight flex-1 font-semibold text-foreground">
                      {item.name}
                    </CardTitle>
                    <Badge variant="secondary" className="text-xs shrink-0 font-medium">
                      {item.category}
                    </Badge>
                  </div>
                  <p className="text-muted-foreground text-xs md:text-base mb-3 md:mb-4 line-clamp-2 md:line-clamp-3 leading-relaxed">
                    {item.description || "Delicious menu item"}
                  </p>
                  <div className="text-lg md:text-2xl font-bold text-kota-green">R{item.price}</div>
                </CardContent>
                <CardFooter className="p-3 md:p-6 pt-0 flex justify-center bg-background/95">
                  <AnimatedCartButton onClick={() => handleAddToCart(item)} />
                </CardFooter>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
    </>
  );

};

export default Menu;
