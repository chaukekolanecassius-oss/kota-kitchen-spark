import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Printer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const QRCodeDownload = () => {
  const { toast } = useToast();
  
  // App download configuration
  const APP_DOWNLOAD_CONFIG = {
    // Update these with your actual app store links once published
    playStoreUrl: 'https://play.google.com/store/apps/details?id=app.lovable.f01bf97ca59f4efb8542869bc94f0305',
    appStoreUrl: 'https://apps.apple.com/app/kota-kings/id123456789', // Update with actual App Store ID
    // Fallback to website for now
    fallbackUrl: 'https://f01bf97c-a59f-4efb-8542-869bc94f0305.lovable.app'
  };
  
  // Use the actual domain, filtering out internal Lovable project URLs
  const getWebsiteUrl = () => {
    const currentUrl = window.location.origin;
    
    // If it's the internal lovableproject.com URL, use the public .lovable.app domain instead
    if (currentUrl.includes('lovableproject.com')) {
      return APP_DOWNLOAD_CONFIG.fallbackUrl;
    }
    
    return currentUrl;
  };
  
  const websiteUrl = getWebsiteUrl();

  const downloadQR = () => {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    canvas.width = 512;
    canvas.height = 512;

    img.onload = () => {
      ctx?.drawImage(img, 0, 0, 512, 512);
      const pngFile = canvas.toDataURL('image/png');
      const downloadLink = document.createElement('a');
      downloadLink.download = 'kota-menu-qr-code.png';
      downloadLink.href = pngFile;
      downloadLink.click();
      
      toast({
        title: "QR Code Downloaded",
        description: "Your QR code has been saved successfully!",
      });
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const printQR = () => {
    const printWindow = window.open('', '', 'width=600,height=600');
    const svg = document.getElementById('qr-code-svg');
    if (!svg || !printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Kota Menu QR Code</title>
          <style>
            body {
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              font-family: Arial, sans-serif;
              padding: 20px;
            }
            h1 { margin-bottom: 10px; }
            p { margin-bottom: 20px; color: #666; }
            .qr-container { 
              padding: 20px; 
              border: 2px solid #000;
              border-radius: 10px;
            }
          </style>
        </head>
        <body>
          <h1>Download Kota Kings App</h1>
          <p>Scan to get the app</p>
          <div class="qr-container">
            ${svg.outerHTML}
          </div>
          <p style="margin-top: 20px; font-size: 12px;">${websiteUrl}</p>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.print();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Kota Kings App QR Code</CardTitle>
        <CardDescription>
          Download or print this QR code so customers can access the Kota Kings app
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <div className="p-6 bg-white rounded-lg">
          <QRCodeSVG
            id="qr-code-svg"
            value={websiteUrl}
            size={200}
            level="H"
            includeMargin={true}
          />
        </div>
        <p className="text-sm text-muted-foreground text-center">
          Scan to download the Kota Kings app
        </p>
        <p className="text-xs text-muted-foreground text-center">
          {websiteUrl}
        </p>
        <div className="flex gap-2">
          <Button onClick={downloadQR} variant="default">
            <Download className="mr-2 h-4 w-4" />
            Download
          </Button>
          <Button onClick={printQR} variant="outline">
            <Printer className="mr-2 h-4 w-4" />
            Print
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default QRCodeDownload;
