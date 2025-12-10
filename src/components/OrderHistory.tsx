import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Download, Eye, Clock, Package } from "lucide-react";
import { format } from "date-fns";
import { supabase } from "@/integrations/supabase/cloudClient";
import { useAuth } from "@/hooks/useAuth";
import { OrderReceipt } from "@/components/OrderReceipt";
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
  status: string;
  created_at: string;
}

const statusColors: Record<string, string> = {
  pending: "bg-yellow-500/20 text-yellow-700 dark:text-yellow-400",
  confirmed: "bg-blue-500/20 text-blue-700 dark:text-blue-400",
  preparing: "bg-orange-500/20 text-orange-700 dark:text-orange-400",
  ready: "bg-green-500/20 text-green-700 dark:text-green-400",
  completed: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400",
  cancelled: "bg-red-500/20 text-red-700 dark:text-red-400",
};

export const OrderHistory = () => {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [showReceiptDialog, setShowReceiptDialog] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      fetchOrders();
    }
  }, [user]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .eq("user_id", user?.id)
        .order("created_at", { ascending: false })
        .limit(10);

      if (error) throw error;
      
      const mappedOrders = (data || []).map((order) => ({
        ...order,
        order_items: Array.isArray(order.order_items) 
          ? order.order_items as unknown as OrderItem[]
          : [],
        delivery_option: order.delivery_option as "pickup" | "delivery",
      }));
      
      setOrders(mappedOrders);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleViewReceipt = (order: Order) => {
    setSelectedOrder(order);
    setShowReceiptDialog(true);
  };

  const handleDownloadReceipt = async (order: Order) => {
    setDownloadingId(order.id);
    
    try {
      // Create a temporary receipt element
      const tempDiv = document.createElement("div");
      tempDiv.style.position = "absolute";
      tempDiv.style.left = "-9999px";
      tempDiv.style.fontFamily = "'Courier New', monospace";
      tempDiv.style.padding = "20px";
      tempDiv.style.maxWidth = "400px";
      tempDiv.style.backgroundColor = "#ffffff";
      tempDiv.style.color = "#000";
      tempDiv.style.border = "2px solid #000";
      
      tempDiv.innerHTML = `
        <div style="text-align: center; border-bottom: 2px dashed #000; padding-bottom: 15px; margin-bottom: 15px;">
          <h1 style="font-size: 24px; font-weight: bold; letter-spacing: 3px; margin-bottom: 10px;">KOTA KINGS SA</h1>
          <p style="font-size: 12px; margin-top: 5px;">Street Food Excellence</p>
        </div>
        <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 2px dashed #ccc;">
          <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">Order Number</div>
          <div style="font-size: 28px; font-weight: bold; margin: 10px 0;">#${order.order_number || order.id.slice(-8)}</div>
          <div style="margin-top: 15px;">
            <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">Date & Time</div>
            <div style="font-size: 12px; margin-top: 3px;">${format(new Date(order.created_at), "dd MMM yyyy, HH:mm")}</div>
          </div>
        </div>
        <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 2px dashed #ccc;">
          <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">Customer Details</div>
          <div style="font-size: 12px; margin-top: 3px;">${order.customer_name}</div>
          <div style="font-size: 12px; margin-top: 3px;">${order.customer_phone}</div>
          <div style="margin-top: 10px;">
            <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 5px;">${order.delivery_option === "delivery" ? "Delivery Address" : "Order Type"}</div>
            <div style="font-size: 12px; margin-top: 3px;">${order.delivery_option === "delivery" ? order.delivery_address || "N/A" : "PICKUP"}</div>
          </div>
        </div>
        <div style="margin-bottom: 15px; padding-bottom: 15px; border-bottom: 2px dashed #ccc;">
          <div style="font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 10px;">Order Items</div>
          ${order.order_items.map((item) => `
            <div style="display: flex; justify-content: space-between; font-size: 12px; padding: 5px 0;">
              <span>${item.quantity}x ${item.name}</span>
              <span>R${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          `).join("")}
        </div>
        <div style="border-bottom: 3px solid #000; margin: 15px 0;"></div>
        <div style="margin-top: 15px;">
          <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px;">
            <span>Subtotal:</span>
            <span>R${order.total_amount.toFixed(2)}</span>
          </div>
          ${order.delivery_option === "delivery" ? `
            <div style="display: flex; justify-content: space-between; font-size: 14px; margin-bottom: 8px;">
              <span>Delivery Fee:</span>
              <span>R8.00</span>
            </div>
          ` : ""}
          <div style="display: flex; justify-content: space-between; font-size: 18px; font-weight: bold; margin-top: 10px; padding-top: 10px; border-top: 2px dashed #000;">
            <span>TOTAL:</span>
            <span>R${(order.total_amount + (order.delivery_option === "delivery" ? 8 : 0)).toFixed(2)}</span>
          </div>
        </div>
        <div style="text-align: center; margin-top: 20px; font-size: 12px; line-height: 1.6; border-top: 2px dashed #ccc; padding-top: 15px;">
          <p>Thank you for your order!</p>
          <p>We appreciate your business.</p>
        </div>
      `;
      
      document.body.appendChild(tempDiv);
      
      const canvas = await html2canvas(tempDiv, {
        scale: 3,
        backgroundColor: "#ffffff",
        logging: false,
      });
      
      document.body.removeChild(tempDiv);
      
      const imgData = canvas.toDataURL("image/png");
      const pdfWidth = 80;
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: [pdfWidth, pdfHeight],
      });
      
      pdf.addImage(imgData, "PNG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`receipt-${order.order_number || order.id.slice(-8)}.pdf`);
      
      toast({
        title: "Success",
        description: "Receipt downloaded successfully",
      });
    } catch (error) {
      console.error("Error downloading receipt:", error);
      toast({
        title: "Error",
        description: "Failed to download receipt",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Order History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Dialog open={showReceiptDialog} onOpenChange={setShowReceiptDialog}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-center">Order Receipt</DialogTitle>
          </DialogHeader>
          {selectedOrder && (
            <OrderReceipt order={selectedOrder} isAdmin={false} showVisible={true} />
          )}
          <div className="flex justify-center gap-2 mt-4">
            <Button 
              variant="outline" 
              onClick={() => handleDownloadReceipt(selectedOrder!)}
              disabled={downloadingId === selectedOrder?.id}
              className="gap-2"
            >
              <Download className="h-4 w-4" />
              {downloadingId === selectedOrder?.id ? "Downloading..." : "Download"}
            </Button>
            <Button onClick={() => setShowReceiptDialog(false)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg md:text-xl flex items-center gap-2">
            <Package className="h-5 w-5" />
            Order History
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <p className="text-muted-foreground text-center py-6 text-sm md:text-base">
              No orders yet. Place your first order!
            </p>
          ) : (
            <div className="space-y-3">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-sm">
                        #{order.order_number || order.id.slice(-8)}
                      </span>
                      <Badge className={`text-xs ${statusColors[order.status] || ""}`}>
                        {order.status}
                      </Badge>
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(order.created_at), "dd MMM yyyy, HH:mm")}
                    </div>
                    <div className="text-sm font-medium mt-1">
                      R{order.total_amount.toFixed(2)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleViewReceipt(order)}
                      className="gap-1"
                    >
                      <Eye className="h-4 w-4" />
                      <span className="hidden sm:inline">View</span>
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadReceipt(order)}
                      disabled={downloadingId === order.id}
                      className="gap-1"
                    >
                      <Download className="h-4 w-4" />
                      <span className="hidden sm:inline">
                        {downloadingId === order.id ? "..." : "Download"}
                      </span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </>
  );
};
