import { QRCodeSVG } from 'qrcode.react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Download, Printer } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
const QRCodeDownload = () => {
  const {
    toast
  } = useToast();

  // Get the website URL - always use the custom domain
  const getWebsiteUrl = () => {
    return 'https://www.gsv-kotahub.online';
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
        description: "Your QR code has been saved successfully!"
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
          <h1>Visit Kota Kings</h1>
          <p>Scan to access our website</p>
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
  return <Card>
      
      
    </Card>;
};
export default QRCodeDownload;