import { Badge } from "@/components/ui/badge";
import googlePlayLogo from "@/assets/google-play-store.avif";

export const Footer = () => {
  return (
    <footer className="w-full border-t bg-background mt-auto py-6">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center gap-4">
          <div className="flex items-center gap-3 p-4 bg-muted/50 rounded-lg">
            <img 
              src={googlePlayLogo} 
              alt="Google Play Store" 
              className="h-8 w-8 object-contain" 
            />
            <div>
              <p className="font-semibold">Google Play Store</p>
              <Badge variant="secondary" className="mt-1">Coming Soon</Badge>
            </div>
          </div>
          
          <div className="text-center text-sm text-muted-foreground">
            <p>Kota Kings © 2025. All rights reserved.</p>
            <p className="mt-1">Version 1.0.0</p>
          </div>
        </div>
      </div>
    </footer>
  );
};
