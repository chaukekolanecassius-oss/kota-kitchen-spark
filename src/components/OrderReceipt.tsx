import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Printer, Download } from 'lucide-react';
import { format } from 'date-fns';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';
import { toast } from '@/hooks/use-toast';

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

interface Order {
  id: string;
  order_number?: number;
  customer_name: string;
  customer_phone: string;
  delivery_option: 'pickup' | 'delivery';
  delivery_address: string | null;
  special_notes: string | null;
  order_items: OrderItem[];
  total_amount: number;
  status: string;
  created_at: string;
}

interface OrderReceiptProps {
  order: Order;
}

export const OrderReceipt = ({ order }: OrderReceiptProps) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    const receiptElement = receiptRef.current;
    if (!receiptElement) return;

    setIsDownloading(true);
    try {
      // Temporarily show the receipt
      const originalDisplay = receiptElement.style.display;
      receiptElement.style.display = 'block';

      // Generate canvas from the receipt
      const canvas = await html2canvas(receiptElement, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
      });

      // Convert canvas to PDF
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [canvas.width, canvas.height],
      });

      pdf.addImage(imgData, 'PNG', 0, 0, canvas.width, canvas.height);
      pdf.save(`receipt-${order.order_number || order.id.slice(-8)}.pdf`);

      // Hide the receipt again
      receiptElement.style.display = originalDisplay;

      toast({
        title: "Success",
        description: "Receipt downloaded successfully",
      });
    } catch (error) {
      console.error('Error downloading receipt:', error);
      toast({
        title: "Error",
        description: "Failed to download receipt",
        variant: "destructive",
      });
    } finally {
      setIsDownloading(false);
    }
  };

  const handlePrint = () => {
    const printContent = receiptRef.current;
    if (!printContent) return;

    const printWindow = window.open('', '', 'width=800,height=600');
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - Order #${order.order_number || order.id.slice(-8)}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            body {
              font-family: 'Courier New', monospace;
              padding: 20px;
              max-width: 400px;
              margin: 0 auto;
            }
            .receipt {
              border: 2px solid #000;
              padding: 20px;
            }
            .header {
              text-align: center;
              border-bottom: 2px dashed #000;
              padding-bottom: 15px;
              margin-bottom: 15px;
            }
            .header h1 {
              font-size: 28px;
              font-weight: bold;
              letter-spacing: 3px;
              margin-bottom: 10px;
            }
            .header p {
              font-size: 13px;
              margin-top: 5px;
            }
            .section {
              margin-bottom: 15px;
              padding-bottom: 15px;
              border-bottom: 2px dashed #ccc;
            }
            .section:last-child {
              border-bottom: none;
            }
            .label {
              font-weight: bold;
              font-size: 11px;
              text-transform: uppercase;
              letter-spacing: 1px;
              margin-bottom: 5px;
            }
            .value {
              font-size: 13px;
              margin-top: 3px;
            }
            .order-number {
              font-size: 36px;
              font-weight: bold;
              margin: 10px 0;
            }
            .items-table {
              width: 100%;
              margin-top: 15px;
            }
            .items-table th {
              text-align: left;
              font-size: 12px;
              font-weight: bold;
              padding: 8px 0;
              border-bottom: 2px solid #000;
              text-transform: capitalize;
            }
            .items-table th:nth-child(2),
            .items-table th:nth-child(3),
            .items-table th:nth-child(4) {
              text-align: right;
            }
            .items-table td {
              padding: 10px 0;
              font-size: 13px;
            }
            .items-table td:nth-child(2),
            .items-table td:nth-child(3),
            .items-table td:nth-child(4) {
              text-align: right;
            }
            .items-table tbody tr {
              border-bottom: none;
            }
            .separator-line {
              border-bottom: 2px dashed #ccc;
              margin: 15px 0;
            }
            .separator-thick {
              border-bottom: 4px solid #000;
              margin: 15px 0;
            }
            .total-section {
              margin-top: 15px;
            }
            .total-row {
              display: flex;
              justify-content: space-between;
              margin-bottom: 8px;
              font-size: 15px;
              padding-bottom: 8px;
              border-bottom: 2px dashed #ccc;
            }
            .total-row.grand-total {
              font-size: 20px;
              font-weight: bold;
              margin-top: 5px;
              padding-bottom: 15px;
              border-bottom: 2px dashed #000;
            }
            .footer {
              text-align: center;
              margin-top: 15px;
              font-size: 13px;
              line-height: 1.6;
            }
            @media print {
              body {
                padding: 0;
              }
              .no-print {
                display: none;
              }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `);

    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  return (
    <>
      <div className="flex gap-2">
        <Button
          onClick={handlePrint}
          variant="outline"
          size="sm"
          className="gap-2"
        >
          <Printer className="h-4 w-4" />
          Print
        </Button>
        <Button
          onClick={handleDownload}
          variant="outline"
          size="sm"
          className="gap-2"
          disabled={isDownloading}
        >
          <Download className="h-4 w-4" />
          {isDownloading ? 'Downloading...' : 'Download'}
        </Button>
      </div>

      <div ref={receiptRef} className="hidden">
        <div className="receipt">
          {/* Header */}
          <div className="header">
            <h1>KOTA KINGS SA</h1>
            <p>Street Food Excellence</p>
          </div>

          {/* Order Info */}
          <div className="section">
            <div className="label">Order Number</div>
            <div className="order-number">
              #{order.order_number || order.id.slice(-8)}
            </div>
            <div style={{ marginTop: '15px' }}>
              <div className="label">Date & Time</div>
              <div className="value">
                {format(new Date(order.created_at), 'dd MMM yyyy, HH:mm')}
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div className="section">
            <div className="label">Customer Details</div>
            <div className="value">{order.customer_name}</div>
            <div className="value">{order.customer_phone}</div>
            <div style={{ marginTop: '10px' }}>
              <div className="label">
                {order.delivery_option === 'delivery' ? 'Delivery Address' : 'Order Type'}
              </div>
              <div className="value">
                {order.delivery_option === 'delivery' 
                  ? order.delivery_address || 'N/A'
                  : 'PICKUP'}
              </div>
            </div>
          </div>

          {/* Order Items */}
          <div className="section">
            <div className="label">Order Items</div>
            <table className="items-table">
              <thead>
                <tr>
                  <th>Item</th>
                  <th>Qty</th>
                  <th>Price</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {order.order_items.map((item, index) => (
                  <tr key={index}>
                    <td>{item.name}</td>
                    <td>{item.quantity}</td>
                    <td>R{item.price.toFixed(2)}</td>
                    <td>R{(item.price * item.quantity).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Special Notes */}
          {order.special_notes && (
            <div className="section">
              <div className="label">Special Notes</div>
              <div className="value">{order.special_notes}</div>
            </div>
          )}

          {/* Separator before totals */}
          <div className="separator-thick"></div>

          {/* Total */}
          <div className="total-section">
            <div className="total-row">
              <span>Subtotal:</span>
              <span>R{order.total_amount.toFixed(2)}</span>
            </div>
            {order.delivery_option === 'delivery' && (
              <div className="total-row">
                <span>Delivery Fee:</span>
                <span>R8.00</span>
              </div>
            )}
            <div className="total-row grand-total">
              <span>TOTAL:</span>
              <span>R{(order.total_amount + (order.delivery_option === 'delivery' ? 8 : 0)).toFixed(2)}</span>
            </div>
          </div>

          {/* Separator before footer */}
          <div className="separator-line"></div>

          {/* Footer */}
          <div className="footer">
            <p>Thank you for your order!</p>
            <p>Enjoy your meal!</p>
          </div>
        </div>
      </div>
    </>
  );
};