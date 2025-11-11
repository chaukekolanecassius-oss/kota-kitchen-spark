import { useNavigate } from "react-router-dom";
import { useVendors } from "@/hooks/useVendor";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Loader from "@/components/Loader";
import { MapPin, Phone, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

const Vendors = () => {
  const navigate = useNavigate();
  const { data: vendors, isLoading } = useVendors();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pt-20 pb-12">
      <div className="container mx-auto px-4">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Browse Vendors</h1>
          <p className="text-xl text-muted-foreground">
            Discover amazing food from local vendors
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vendors?.map((vendor) => (
            <Card
              key={vendor.id}
              className="hover:shadow-lg transition-shadow cursor-pointer group"
              onClick={() => navigate(`/vendor/${vendor.slug}`)}
            >
              {vendor.banner_url && (
                <div className="w-full h-48 overflow-hidden rounded-t-lg">
                  <img
                    src={vendor.banner_url}
                    alt={vendor.business_name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
              )}
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <CardTitle className="text-2xl group-hover:text-primary transition-colors">
                      {vendor.business_name}
                    </CardTitle>
                    <CardDescription className="mt-2">
                      {vendor.description}
                    </CardDescription>
                  </div>
                  {vendor.logo_url && (
                    <img
                      src={vendor.logo_url}
                      alt={`${vendor.business_name} logo`}
                      className="w-16 h-16 rounded-full object-cover ml-4"
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {vendor.location && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <MapPin className="h-4 w-4 mr-2" />
                      {vendor.location}
                    </div>
                  )}
                  {vendor.phone && (
                    <div className="flex items-center text-sm text-muted-foreground">
                      <Phone className="h-4 w-4 mr-2" />
                      {vendor.phone}
                    </div>
                  )}
                  <div className="flex items-center text-sm text-muted-foreground">
                    <Clock className="h-4 w-4 mr-2" />
                    <Badge variant="secondary">Open Now</Badge>
                  </div>
                </div>
                <Button className="w-full mt-4" onClick={() => navigate(`/vendor/${vendor.slug}`)}>
                  View Menu
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {vendors?.length === 0 && (
          <div className="text-center py-12">
            <p className="text-xl text-muted-foreground">No vendors available at the moment</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Vendors;
