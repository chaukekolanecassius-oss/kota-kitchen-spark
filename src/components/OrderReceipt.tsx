import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Printer, Download } from "lucide-react";
import { format } from "date-fns";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { toast } from "@/hooks/use-toast";

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

interface ChildOrderInfo {
  school_name: string;
  child_name: string;
  grade: string;
  class_name?: string | null;
  teacher_name?: string | null;
  collect_time?: string | null;
}

interface SomeoneOrderInfo {
  recipient_name: string;
  recipient_phone: string;
  delivery_address: string;
}

interface Order {
  id: string;
  order_number?: number;
  customer_name: string;
  customer_phone: string;
  delivery_option: "pickup" | "delivery";
  delivery_address: string | null;
  special_notes: string | null;
  order_items: OrderItem[];
  total_amount: number;
  delivery_fee?: number;
  status: string;
  created_at: string;
  child_order_info?: ChildOrderInfo | null;
  someone_order_info?: SomeoneOrderInfo | null;
  payment_status?: string;
}

interface OrderReceiptProps {
  order: Order;
  isAdmin?: boolean;
  showVisible?: boolean;
}

// Helper to format grade for display
const formatGrade = (grade: string): string => {
  const gradeMap: Record<string, string> = {
    'grade-r': 'Grade R',
    'grade-1': 'Grade 1',
    'grade-2': 'Grade 2',
    'grade-3': 'Grade 3',
    'grade-4': 'Grade 4',
    'grade-5': 'Grade 5',
    'grade-6': 'Grade 6',
    'grade-7': 'Grade 7',
  };
  return gradeMap[grade] || grade;
};

export const OrderReceipt = ({ order, isAdmin = false, showVisible = false }: OrderReceiptProps) => {
  const receiptRef = useRef<HTMLDivElement>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // Format phone number with +27 prefix and dashes
  const formatPhoneNumber = (phone: string) => {
    let digits = phone.replace(/\D/g, '');
    if (digits.startsWith('0')) {
      digits = digits.slice(1);
    }
    // Format as +27 XX-XXX-XXXX
    if (digits.length >= 9) {
      return `+27 ${digits.slice(0, 2)}-${digits.slice(2, 5)}-${digits.slice(5, 9)}`;
    }
    return `+27 ${digits}`;
  };

  const handleDownload = async () => {
    const receiptElement = receiptRef.current;
    if (!receiptElement) return;

    setIsDownloading(true);
    try {
      // Temporarily show the receipt with proper positioning
      const originalDisplay = receiptElement.style.display;
      const originalPosition = receiptElement.style.position;
      receiptElement.style.display = "block";
      receiptElement.style.position = "absolute";
      receiptElement.style.left = "-9999px";

      // Generate canvas from the receipt
      const canvas = await html2canvas(receiptElement, {
        scale: 3,
        backgroundColor: "#ffffff",
        logging: false,
        useCORS: true,
      });

      // Convert canvas to PDF with proper sizing
      const imgData = canvas.toDataURL("image/png");
      const pdfWidth = 80; // 80mm thermal printer width
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [pdfWidth, pdfHeight],
      });

      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`receipt-${order.order_number || order.id.slice(-8)}.pdf`);

      // Restore original styles
      receiptElement.style.display = originalDisplay;
      receiptElement.style.position = originalPosition;

      // Receipt downloaded successfully
    } catch (error) {
      console.error("Error downloading receipt:", error);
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

    const printWindow = window.open("", "", "width=800,height=600");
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
        <Button onClick={handleDownload} variant="outline" size="sm" className="gap-2" disabled={isDownloading}>
          <Download className="h-4 w-4" />
          {isDownloading ? "Downloading..." : "Download"}
        </Button>
        {isAdmin && (
          <Button onClick={handlePrint} variant="outline" size="sm" className="gap-2">
            <Printer className="h-4 w-4" />
            Print
          </Button>
        )}
      </div>

      {/* Visible receipt for dialog display */}
      {showVisible && (
        <div
          style={{
            fontFamily: "'Courier New', monospace",
            padding: "20px",
            maxWidth: "400px",
            margin: "0 auto",
            border: "2px solid #000",
            backgroundColor: "#ffffff",
            color: "#000",
          }}
        >
          {/* Header */}
          <div
            style={{
              textAlign: "center",
              borderBottom: "2px dashed #000",
              paddingBottom: "15px",
              marginBottom: "15px",
            }}
          >
            <h1
              style={{
                fontSize: "24px",
                fontWeight: "bold",
                letterSpacing: "3px",
                marginBottom: "10px",
              }}
            >
              KOTA KINGS SA
            </h1>
            <p style={{ fontSize: "12px", marginTop: "5px" }}>Street Food Excellence</p>
          </div>

          {/* Order Info */}
          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "5px",
              }}
            >
              Order Number
            </div>
            <div
              style={{
                fontSize: "28px",
                fontWeight: "bold",
                margin: "10px 0",
              }}
            >
              #{order.order_number || order.id.slice(-8)}
            </div>
            <div style={{ marginTop: "15px" }}>
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                Date & Time
              </div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}>
                {format(new Date(order.created_at), "dd MMM yyyy, HH:mm")}
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "5px",
              }}
            >
              Customer Details
            </div>
            <div style={{ fontSize: "12px", marginTop: "3px" }}>{order.customer_name}</div>
            <div style={{ fontSize: "12px", marginTop: "3px" }}>{formatPhoneNumber(order.customer_phone)}</div>
            <div style={{ marginTop: "10px" }}>
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                {order.delivery_option === "delivery" ? "Delivery Address" : "Order Type"}
              </div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}>
                {order.delivery_option === "delivery" ? order.delivery_address || "N/A" : "PICKUP"}
              </div>
            </div>
          </div>

          {/* Child/School Order Info - Visible Receipt */}
          {order.child_order_info && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
                backgroundColor: "#f0f9ff",
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", color: "#0369a1" }}>
                🎓 School Delivery
              </div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>School:</strong> {order.child_order_info.school_name}</div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Child:</strong> {order.child_order_info.child_name}</div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}>
                <strong>Grade:</strong> {formatGrade(order.child_order_info.grade)}
                {order.child_order_info.class_name && ` (${order.child_order_info.class_name})`}
              </div>
              {order.child_order_info.teacher_name && (
                <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Teacher:</strong> {order.child_order_info.teacher_name}</div>
              )}
              {order.child_order_info.collect_time && (
                <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Delivery Time:</strong> {order.child_order_info.collect_time}</div>
              )}
            </div>
          )}

          {/* Someone/Recipient Order Info - Visible Receipt */}
          {order.someone_order_info && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
                backgroundColor: "#f0fdf4",
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", color: "#15803d" }}>
                📦 Recipient Details
              </div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Name:</strong> {order.someone_order_info.recipient_name}</div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Phone:</strong> {formatPhoneNumber(order.someone_order_info.recipient_phone)}</div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}><strong>Address:</strong> {order.someone_order_info.delivery_address}</div>
            </div>
          )}

          {/* Payment Status - Visible Receipt */}
          {order.payment_status && order.payment_status !== 'unpaid' && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
                backgroundColor: order.payment_status === 'verified' ? '#f0fdf4' : order.payment_status === 'rejected' ? '#fef2f2' : '#fffbeb',
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "10px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", color: order.payment_status === 'verified' ? '#15803d' : order.payment_status === 'rejected' ? '#dc2626' : '#d97706' }}>
                {order.payment_status === 'verified' ? '✅ Payment Verified' : order.payment_status === 'rejected' ? '❌ Payment Rejected' : '⏳ Pending Verification'}
              </div>
              <div style={{ fontSize: "12px" }}>
                {order.payment_status === 'pending_verification' && 'Your proof of payment is being reviewed by the store.'}
                {order.payment_status === 'verified' && 'Payment has been confirmed. Your order is being processed.'}
                {order.payment_status === 'rejected' && 'Payment verification failed. Please contact the store.'}
                {order.payment_status === 'expired' && 'Payment window expired. Order has been cancelled.'}
              </div>
            </div>
          )}

          {/* Order Items */}
          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "10px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "10px",
              }}
            >
              Order Items
            </div>
            {order.order_items.map((item, index) => (
              <div
                key={index}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "12px",
                  padding: "5px 0",
                }}
              >
                <span>
                  {item.quantity}x {item.name}
                </span>
                <span>R{(item.price * item.quantity).toFixed(2)}</span>
              </div>
            ))}
          </div>

          {/* Special Notes */}
          {order.special_notes && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
              }}
            >
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "10px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                Special Notes
              </div>
              <div style={{ fontSize: "12px", marginTop: "3px" }}>{order.special_notes}</div>
            </div>
          )}

          {/* Separator before totals */}
          <div style={{ borderBottom: "3px solid #000", margin: "15px 0" }}></div>

          {/* Total */}
          <div style={{ marginTop: "15px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "14px",
                marginBottom: "8px",
              }}
            >
              <span>Subtotal:</span>
              <span>R{order.total_amount.toFixed(2)}</span>
            </div>
            {order.delivery_option === "delivery" && (order.delivery_fee ?? 0) > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  fontSize: "14px",
                  marginBottom: "8px",
                }}
              >
                <span>Delivery Fee:</span>
                <span>R{(order.delivery_fee ?? 0).toFixed(2)}</span>
              </div>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                fontSize: "18px",
                fontWeight: "bold",
                marginTop: "10px",
                paddingTop: "10px",
                borderTop: "2px dashed #000",
              }}
            >
              <span>TOTAL:</span>
              <span>R{(order.total_amount + (order.delivery_option === "delivery" ? (order.delivery_fee ?? 0) : 0)).toFixed(2)}</span>
            </div>
          </div>

          {/* Footer */}
          <div
            style={{
              textAlign: "center",
              marginTop: "20px",
              fontSize: "12px",
              lineHeight: "1.6",
              borderTop: "2px dashed #ccc",
              paddingTop: "15px",
            }}
          >
            <p>Thank you for your order!</p>
          </div>
        </div>
      )}

      <div ref={receiptRef} style={{ display: "none" }}>
        <div
          style={{
            fontFamily: "'Courier New', monospace",
            padding: "20px",
            maxWidth: "400px",
            margin: "0 auto",
            border: "2px solid #000",
            backgroundColor: "#ffffff",
          }}
        >
          {/* Header */}
          <div
            style={{
              textAlign: "center",
              borderBottom: "2px dashed #000",
              paddingBottom: "15px",
              marginBottom: "15px",
            }}
          >
            <h1
              style={{
                fontSize: "28px",
                fontWeight: "bold",
                letterSpacing: "3px",
                marginBottom: "10px",
              }}
            >
              KOTA KINGS SA
            </h1>
            <p style={{ fontSize: "13px", marginTop: "5px" }}>Street Food Excellence</p>
          </div>

          {/* Order Info */}
          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "5px",
              }}
            >
              Order Number
            </div>
            <div
              style={{
                fontSize: "36px",
                fontWeight: "bold",
                margin: "10px 0",
              }}
            >
              #{order.order_number || order.id.slice(-8)}
            </div>
            <div style={{ marginTop: "15px" }}>
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                Date & Time
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>
                {format(new Date(order.created_at), "dd MMM yyyy, HH:mm")}
              </div>
            </div>
          </div>

          {/* Customer Info */}
          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "5px",
              }}
            >
              Customer Details
            </div>
            <div style={{ fontSize: "13px", marginTop: "3px" }}>{order.customer_name}</div>
            <div style={{ fontSize: "13px", marginTop: "3px" }}>{formatPhoneNumber(order.customer_phone)}</div>
            <div style={{ marginTop: "10px" }}>
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                {order.delivery_option === "delivery" ? "Delivery Address" : "Order Type"}
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>
                {order.delivery_option === "delivery" ? order.delivery_address || "N/A" : "PICKUP"}
              </div>
            </div>
          </div>

          {/* Child/School Order Info - Hidden/Printable Receipt */}
          {order.child_order_info && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
                backgroundColor: "#f0f9ff",
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "8px",
                  color: "#0369a1",
                }}
              >
                🎓 School Delivery
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>
                <strong>School:</strong> {order.child_order_info.school_name}
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>
                <strong>Child:</strong> {order.child_order_info.child_name}
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>
                <strong>Grade:</strong> {formatGrade(order.child_order_info.grade)}
                {order.child_order_info.class_name && ` (${order.child_order_info.class_name})`}
              </div>
              {order.child_order_info.teacher_name && (
                <div style={{ fontSize: "13px", marginTop: "3px" }}>
                  <strong>Teacher:</strong> {order.child_order_info.teacher_name}
                </div>
              )}
              {order.child_order_info.collect_time && (
                <div style={{ fontSize: "13px", marginTop: "3px" }}>
                  <strong>Delivery Time:</strong> {order.child_order_info.collect_time}
                </div>
              )}
            </div>
          )}

          {/* Someone/Recipient Order Info - Hidden/Printable Receipt */}
          {order.someone_order_info && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
                backgroundColor: "#f0fdf4",
                padding: "12px",
                borderRadius: "4px",
              }}
            >
              <div style={{ fontWeight: "bold", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", color: "#15803d" }}>
                📦 Recipient Details
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}><strong>Name:</strong> {order.someone_order_info.recipient_name}</div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}><strong>Phone:</strong> {formatPhoneNumber(order.someone_order_info.recipient_phone)}</div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}><strong>Address:</strong> {order.someone_order_info.delivery_address}</div>
            </div>
          )}

          <div
            style={{
              marginBottom: "15px",
              paddingBottom: "15px",
              borderBottom: "2px dashed #ccc",
            }}
          >
            <div
              style={{
                fontWeight: "bold",
                fontSize: "11px",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "5px",
              }}
            >
              Order Items
            </div>
            <table style={{ width: "100%", marginTop: "15px" }}>
              <thead>
                <tr>
                  <th
                    style={{
                      textAlign: "left",
                      fontSize: "12px",
                      fontWeight: "bold",
                      padding: "8px 0",
                      borderBottom: "2px solid #000",
                      textTransform: "capitalize",
                    }}
                  >
                    Item
                  </th>
                  <th
                    style={{
                      textAlign: "right",
                      fontSize: "12px",
                      fontWeight: "bold",
                      padding: "8px 0",
                      borderBottom: "2px solid #000",
                      textTransform: "capitalize",
                    }}
                  >
                    Qty
                  </th>
                  <th
                    style={{
                      textAlign: "right",
                      fontSize: "12px",
                      fontWeight: "bold",
                      padding: "8px 0",
                      borderBottom: "2px solid #000",
                      textTransform: "capitalize",
                    }}
                  >
                    Price
                  </th>
                  <th
                    style={{
                      textAlign: "right",
                      fontSize: "12px",
                      fontWeight: "bold",
                      padding: "8px 0",
                      borderBottom: "2px solid #000",
                      textTransform: "capitalize",
                    }}
                  >
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {order.order_items.map((item, index) => (
                  <tr key={index}>
                    <td style={{ padding: "10px 0", fontSize: "13px" }}>{item.name}</td>
                    <td style={{ padding: "10px 0", fontSize: "13px", textAlign: "right" }}>{item.quantity}</td>
                    <td style={{ padding: "10px 0", fontSize: "13px", textAlign: "right" }}>
                      R{item.price.toFixed(2)}
                    </td>
                    <td style={{ padding: "10px 0", fontSize: "13px", textAlign: "right" }}>
                      R{(item.price * item.quantity).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Special Notes */}
          {order.special_notes && (
            <div
              style={{
                marginBottom: "15px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #ccc",
              }}
            >
              <div
                style={{
                  fontWeight: "bold",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "1px",
                  marginBottom: "5px",
                }}
              >
                Special Notes
              </div>
              <div style={{ fontSize: "13px", marginTop: "3px" }}>{order.special_notes}</div>
            </div>
          )}

          {/* Separator before totals */}
          <div style={{ borderBottom: "4px solid #000", margin: "15px 0" }}></div>

          {/* Total */}
          <div style={{ marginTop: "15px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "8px",
                fontSize: "15px",
                paddingBottom: "8px",
                borderBottom: "2px dashed #ccc",
              }}
            >
              <span>Subtotal:</span>
              <span>R{order.total_amount.toFixed(2)}</span>
            </div>
            {order.delivery_option === "delivery" && (order.delivery_fee ?? 0) > 0 && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  marginBottom: "8px",
                  fontSize: "15px",
                  paddingBottom: "8px",
                  borderBottom: "2px dashed #ccc",
                }}
              >
                <span>Delivery Fee:</span>
                <span>R{(order.delivery_fee ?? 0).toFixed(2)}</span>
              </div>
            )}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: "8px",
                fontSize: "20px",
                fontWeight: "bold",
                marginTop: "5px",
                paddingBottom: "15px",
                borderBottom: "2px dashed #000",
              }}
            >
              <span>TOTAL:</span>
              <span>R{(order.total_amount + (order.delivery_option === "delivery" ? (order.delivery_fee ?? 0) : 0)).toFixed(2)}</span>
            </div>
          </div>

          {/* Separator before footer */}
          <div style={{ borderBottom: "2px dashed #ccc", margin: "15px 0" }}></div>

          {/* Footer */}
          <div
            style={{
              textAlign: "center",
              marginTop: "15px",
              fontSize: "13px",
              lineHeight: "1.6",
            }}
          >
            <p>Thank you for your order!</p>
            <p>Enjoy your meal!</p>
          </div>
        </div>
      </div>
    </>
  );
};
