import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Store, FlaskConical, ChevronDown } from "lucide-react";
import AnimatedCartButton from "@/components/AnimatedCartButton";
import { SmartImage } from "@/components/ui/smart-image";
import comingSoonImage from "@/assets/coming-soon-hq.png";

export interface DesktopMenuItem {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image_url: string | null;
  category: string;
}

export interface DesktopVendor {
  business_name: string;
  description: string | null;
  banner_url: string | null;
  logo_url: string | null;
  place: string | null;
}

interface Props {
  vendor: DesktopVendor;
  items: DesktopMenuItem[];
  isDemo: boolean;
  parseItemImages: (url: string | null) => string[];
  onAdd: (item: DesktopMenuItem) => void;
}

const Marquee = ({ text }: { text: string }) => (
  <div className="relative overflow-hidden border-y border-kota-green/20 bg-kota-green py-4">
    <div className="flex w-max animate-[kota-marquee_28s_linear_infinite] gap-10">
      {Array.from({ length: 6 }).map((_, i) => (
        <span
          key={i}
          className="whitespace-nowrap text-3xl font-black uppercase tracking-[0.2em] text-primary-foreground/95"
        >
          {text}
          <span className="mx-10 text-primary-foreground/50">&bull;</span>
        </span>
      ))}
    </div>
  </div>
);

const DesktopKotaMenu = ({ vendor, items, isDemo, parseItemImages, onAdd }: Props) => {
  const gridRef = useRef<HTMLDivElement>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [active, setActive] = useState<string>("All");

  useEffect(() => {
    setCategories(Array.from(new Set(items.map((i) => i.category).filter(Boolean))));
  }, [items]);

  const filtered = active === "All" ? items : items.filter((i) => i.category === active);

  return (
    <div className="min-h-screen bg-background">
      {/* Hero */}
      <section className="relative flex min-h-[78vh] items-end overflow-hidden">
        <div
          className="absolute inset-0 bg-kota-green-dark bg-cover bg-center"
          style={
            vendor.banner_url
              ? { backgroundImage: `url(${vendor.banner_url})` }
              : undefined
          }
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/30" />

        <div className="relative mx-auto w-full max-w-7xl px-8 pb-16">
          <div className="flex items-end justify-between gap-10">
            <div className="max-w-3xl">
              {isDemo && (
                <Badge
                  variant="outline"
                  className="mb-6 border-white/70 bg-white/10 px-3 py-1 text-sm text-primary-foreground"
                >
                  <FlaskConical className="mr-1 inline h-4 w-4" />
                  DEMO STORE
                </Badge>
              )}
              <p className="mb-4 text-sm font-semibold uppercase tracking-[0.45em] text-primary-foreground/70">
                Kota Kings SA
              </p>
              <h1 className="text-[clamp(3.5rem,7vw,6.5rem)] font-black uppercase leading-[0.85] tracking-tight text-primary-foreground">
                The Kotas
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-primary-foreground/85">
                {vendor.description ||
                  "Freshly loaded quarter loaves, stacked the way the kasi likes them. Built to order at " +
                    vendor.business_name +
                    "."}
              </p>
              <div className="mt-8 flex items-center gap-4 text-primary-foreground/80">
                {vendor.logo_url && (
                  <SmartImage
                    src={vendor.logo_url}
                    alt={vendor.business_name}
                    width={56}
                    height={56}
                    priority
                    className="h-14 w-14 object-cover"
                    wrapperClassName="h-14 w-14 overflow-hidden rounded-full border-2 border-white/80"
                  />
                )}
                <div>
                  <p className="text-base font-semibold text-primary-foreground">
                    {vendor.business_name}
                  </p>
                  {vendor.place && <p className="text-sm">{vendor.place}</p>}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() =>
                gridRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
              }
              className="group hidden shrink-0 flex-col items-center gap-2 text-primary-foreground/80 transition-colors hover:text-primary-foreground lg:flex"
            >
              <span className="text-xs font-semibold uppercase tracking-[0.35em]">Scroll</span>
              <span className="flex h-12 w-12 items-center justify-center rounded-full border border-white/50 transition-transform group-hover:translate-y-1">
                <ChevronDown className="h-5 w-5" />
              </span>
            </button>
          </div>
        </div>
      </section>

      <Marquee text="Loaded Kotas &nbsp; Kasi Flavour &nbsp; Order Now" />

      {/* Grid */}
      <section ref={gridRef} className="mx-auto max-w-7xl px-8 py-20">
        <div className="mb-12 flex flex-wrap items-end justify-between gap-6 border-b border-border pb-6">
          <div>
            <h2 className="text-5xl font-black uppercase tracking-tight text-foreground">
              Kotas
            </h2>
            <p className="mt-2 text-muted-foreground">
              {filtered.length} {filtered.length === 1 ? "item" : "items"}
            </p>
          </div>
          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {["All", ...categories].map((cat) => (
                <button
                  key={cat}
                  onClick={() => setActive(cat)}
                  className={`rounded-full border px-5 py-2 text-sm font-semibold uppercase tracking-wide transition-colors ${
                    active === cat
                      ? "border-kota-green bg-kota-green text-primary-foreground"
                      : "border-border bg-background text-foreground hover:border-kota-green hover:text-kota-green"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        {filtered.length === 0 ? (
          <div className="py-24 text-center">
            <Store className="mx-auto mb-4 h-16 w-16 text-muted-foreground" />
            <h3 className="mb-2 text-xl font-semibold">No Menu Items Yet</h3>
            <p className="text-muted-foreground">
              This store hasn't added any menu items yet. Check back soon!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-10 gap-y-16 xl:grid-cols-3">
            {filtered.map((item) => {
              const img = parseItemImages(item.image_url)[0] || comingSoonImage;
              return (
                <article key={item.id} className="group">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-muted">
                    <SmartImage
                      src={img}
                      alt={item.name}
                      width={800}
                      height={600}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.06]"
                      wrapperClassName="h-full w-full"
                    />
                    <span className="absolute left-5 top-5 rounded-full bg-background/90 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-foreground backdrop-blur">
                      {item.category}
                    </span>
                    <span className="absolute bottom-5 right-5 rounded-full bg-kota-green px-5 py-2 text-lg font-black text-primary-foreground shadow-lg">
                      R{item.price}
                    </span>
                  </div>
                  <div className="mt-6 flex items-start justify-between gap-6">
                    <div className="flex-1">
                      <h3 className="text-2xl font-black uppercase leading-tight tracking-tight text-foreground">
                        {item.name}
                      </h3>
                      <p className="mt-2 line-clamp-2 text-muted-foreground">
                        {item.description || "Freshly made to order."}
                      </p>
                    </div>
                    <div className="shrink-0 pt-1">
                      <AnimatedCartButton onClick={() => onAdd(item)} />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

export default DesktopKotaMenu;
