import { Star, MapPin, Check, Store, Bike } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { SmartImage } from "@/components/ui/smart-image";

interface StoreVendor {
  id: string;
  business_name: string;
  place: string | null;
  town: string | null;
  logo_url: string | null;
  rating: number | null;
  rating_count: number | null;
  delivery_fee: number | null;
  is_load_shedding: boolean | null;
}

interface PreferredStorePickerProps {
  vendors: StoreVendor[];
  loading: boolean;
  selectedId: string;
  onSelect: (id: string) => void;
}

const PreferredStorePicker = ({ vendors, loading, selectedId, onSelect }: PreferredStorePickerProps) => {
  if (loading) {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (vendors.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
        No stores available yet
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {vendors.map((vendor) => {
        const isSelected = selectedId === vendor.id;
        const location = [vendor.place, vendor.town].filter(Boolean).join(", ");
        const rating = vendor.rating ?? 0;

        return (
          <button
            key={vendor.id}
            type="button"
            onClick={() => onSelect(vendor.id)}
            className={`group relative flex w-full items-center gap-3 rounded-xl border p-3 text-left transition-all hover:shadow-md ${
              isSelected
                ? "border-kota-green bg-kota-green/5 shadow-sm"
                : "border-border bg-card hover:border-kota-green/40"
            }`}
          >
            {/* Logo tile */}
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {vendor.logo_url ? (
                <SmartImage
                  src={vendor.logo_url}
                  alt={`${vendor.business_name} logo`}
                  width={56}
                  height={56}
                  className="h-full w-full object-cover"
                  wrapperClassName="h-full w-full"
                />
              ) : (
                <Store className="h-6 w-6 text-muted-foreground" />
              )}
            </div>

            {/* Details */}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="truncate font-semibold text-foreground">{vendor.business_name}</p>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-kota-green-light/20 px-2 py-0.5 text-xs font-semibold text-foreground">
                  <Star className="h-3 w-3 fill-kota-green-light text-kota-green-light" />
                  {rating > 0 ? rating.toFixed(1) : "New"}
                </span>
              </div>

              <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                {location && (
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span className="truncate">{location}</span>
                  </span>
                )}
                <span className="flex items-center gap-1">
                  <Bike className="h-3 w-3" />
                  {vendor.delivery_fee != null ? `R${Number(vendor.delivery_fee).toFixed(2)} delivery` : "Delivery available"}
                </span>
                {vendor.is_load_shedding && (
                  <span className="rounded-full bg-destructive/10 px-2 py-0.5 font-medium text-destructive">
                    Temporarily closed
                  </span>
                )}
              </div>
            </div>

            {/* Selected check */}
            {isSelected && (
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-kota-green text-primary-foreground">
                <Check className="h-4 w-4" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

export default PreferredStorePicker;
