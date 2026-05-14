import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Search as SearchIcon, Star, Clock, Store as StoreIcon, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/cloudClient";
import Loader from "@/components/Loader";
import SEO from "@/components/SEO";

interface VendorRow {
  id: string;
  business_name: string;
  slug: string;
  place: string | null;
  logo_url: string | null;
  banner_url: string | null;
  hero_url: string | null;
  category: string | null;
  rating: number | null;
  rating_count: number | null;
}

interface MenuItemRow {
  id: string;
  name: string;
  description: string | null;
  price: number;
  category: string;
  image_url: string | null;
  preparation_time: number | null;
  rating: number | null;
  vendor_id: string;
  vendors?: { slug: string; business_name: string } | null;
}

const Search = () => {
  const [query, setQuery] = useState("");
  const [vendors, setVendors] = useState<VendorRow[]>([]);
  const [items, setItems] = useState<MenuItemRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const [vendorsRes, itemsRes] = await Promise.all([
        supabase
          .from("vendors")
          .select("id,business_name,slug,place,logo_url,banner_url,hero_url,category,rating,rating_count")
          .eq("status", "approved")
          .order("rating", { ascending: false })
          .limit(100),
        supabase
          .from("menu_items")
          .select("id,name,description,price,category,image_url,preparation_time,rating,vendor_id,vendors(slug,business_name)")
          .eq("is_available", true)
          .limit(200),
      ]);
      if (cancelled) return;
      setVendors((vendorsRes.data as VendorRow[]) || []);
      setItems((itemsRes.data as unknown as MenuItemRow[]) || []);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.trim().toLowerCase();

  const filteredVendors = useMemo(
    () =>
      !q
        ? vendors.slice(0, 8)
        : vendors.filter(
            (v) =>
              v.business_name.toLowerCase().includes(q) ||
              (v.place ?? "").toLowerCase().includes(q) ||
              (v.category ?? "").toLowerCase().includes(q),
          ),
    [vendors, q],
  );

  const filteredItems = useMemo(
    () =>
      !q
        ? items.slice(0, 12)
        : items.filter(
            (i) =>
              i.name.toLowerCase().includes(q) ||
              (i.description ?? "").toLowerCase().includes(q) ||
              i.category.toLowerCase().includes(q),
          ),
    [items, q],
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <SEO
        title="Search kotas, stores & meals | Kota Kings"
        description="Search Kota Kings stores, kotas, loaded chips, drinks and combos. Find your favourite township meal and order for fast delivery."
        path="/search"
      />
      <h1 className="sr-only">Search Kota Kings stores and menu items</h1>
      {/* Sticky search header */}
      <div
        className="sticky top-0 z-50 bg-background/95 backdrop-blur-lg border-b border-border"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        <div className="px-4 py-3 flex items-center gap-2">
          <Link
            to="/"
            className="md:hidden h-10 w-10 rounded-full flex items-center justify-center hover:bg-muted"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="relative flex-1">
            <label htmlFor="global-search" className="sr-only">Search stores and menu items</label>
            <SearchIcon className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              id="global-search"
              autoFocus
              type="search"
              aria-label="Search stores and menu items"
              placeholder="Search stores, kotas, drinks..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="pl-9 h-11 rounded-full bg-muted border-transparent focus-visible:ring-primary"
            />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader />
        </div>
      ) : (
        <div className="px-4 py-4 space-y-6">
          {/* Stores */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Stores ({filteredVendors.length})
            </h2>
            {filteredVendors.length === 0 ? (
              <p className="text-sm text-muted-foreground">No stores match your search.</p>
            ) : (
              <ul className="space-y-3">
                {filteredVendors.map((v) => {
                  const img = v.logo_url || v.banner_url || v.hero_url;
                  return (
                    <li key={v.id}>
                      <Link to={`/vendor/${v.slug}/menu`}>
                        <Card className="flex items-center gap-3 p-3 rounded-2xl hover:shadow-[var(--shadow-food)] transition-shadow">
                          <div className="h-14 w-14 rounded-xl bg-muted overflow-hidden flex-shrink-0">
                            {img ? (
                              <img src={img} alt={v.business_name} className="h-full w-full object-cover" loading="lazy" />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center">
                                <StoreIcon className="h-6 w-6 text-muted-foreground" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-semibold truncate">{v.business_name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {v.place || v.category || "Store"}
                            </p>
                            {(v.rating ?? 0) > 0 && (
                              <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                <Star className="h-3 w-3 fill-accent text-accent" />
                                {Number(v.rating).toFixed(1)}
                                <span>({v.rating_count ?? 0})</span>
                              </p>
                            )}
                          </div>
                        </Card>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Items */}
          <section>
            <h2 className="text-sm font-semibold text-muted-foreground mb-2 uppercase tracking-wide">
              Menu items ({filteredItems.length})
            </h2>
            {filteredItems.length === 0 ? (
              <p className="text-sm text-muted-foreground">No items match your search.</p>
            ) : (
              <ul className="grid grid-cols-2 gap-3">
                {filteredItems.map((m) => (
                  <li key={m.id}>
                    <Link to={m.vendors?.slug ? `/vendor/${m.vendors.slug}/menu` : "/menu"}>
                      <Card className="overflow-hidden rounded-2xl h-full">
                        <div className="aspect-square bg-muted">
                          {m.image_url ? (
                            <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" loading="lazy" />
                          ) : null}
                        </div>
                        <div className="p-2.5">
                          <p className="font-semibold text-sm truncate">{m.name}</p>
                          <p className="text-xs text-muted-foreground truncate">
                            {m.vendors?.business_name || m.category}
                          </p>
                          <div className="flex items-center justify-between mt-1.5">
                            <span className="text-sm font-bold text-primary">
                              R{Number(m.price).toFixed(2)}
                            </span>
                            {m.preparation_time ? (
                              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                                <Clock className="h-3 w-3" />
                                {m.preparation_time}m
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </Card>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
};

export default Search;
