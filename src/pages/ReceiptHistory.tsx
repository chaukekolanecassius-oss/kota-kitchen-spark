import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Loader2, Package, Receipt } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { OrderReceipt } from '@/components/OrderReceipt';
import { UserRewardsBanner } from '@/components/UserRewardsBanner';
import { format } from 'date-fns';

interface OrderItem {
  id: number;
  name: string;
  price: number;
  quantity: number;
  category: string;
  image: string;
}

interface Order {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  delivery_option: 'pickup' | 'delivery';
  delivery_address: string | null;
  special_notes: string | null;
  order_items: OrderItem[];
  total_amount: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  order_number?: number;
}

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  confirmed: { label: 'Confirmed', color: 'bg-blue-100 text-blue-800 border-blue-200' },
  preparing: { label: 'Preparing', color: 'bg-emerald-100 text-emerald-800 border-emerald-200' },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-800 border-green-200' },
  completed: { label: 'Completed', color: 'bg-gray-100 text-gray-800 border-gray-200' },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800 border-red-200' },
};

const ReceiptHistory = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && user) {
      fetchOrders();
    }
  }, [user, authLoading]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      
      const { data: ordersData, error } = await supabase
        .from('orders')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      setOrders((ordersData || []) as unknown as Order[]);
    } catch (error) {
      console.error('Error fetching orders:', error);
      toast({
        title: "Error",
        description: "Failed to fetch receipt history. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }
  
  // Redirect if not authenticated
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Show loading while fetching orders
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading receipts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-green to-kota-green-light py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center gap-3">
            <Receipt className="h-8 w-8 text-white" />
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Receipt History
            </h1>
          </div>
          <p className="text-white/90 mt-2 text-center">
            View and print all your past order receipts
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Active Rewards Banner */}
        <div className="mb-6">
          <UserRewardsBanner />
        </div>

        {/* Stats Card */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-foreground">{orders.length}</div>
                <div className="text-sm text-muted-foreground">Total Orders</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-600">
                  {orders.filter(o => o.status === 'completed').length}
                </div>
                <div className="text-sm text-muted-foreground">Completed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-600">
                  {orders.filter(o => ['pending', 'confirmed', 'preparing', 'ready'].includes(o.status)).length}
                </div>
                <div className="text-sm text-muted-foreground">Active</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-primary">
                  R{orders.reduce((sum, o) => sum + o.total_amount, 0).toFixed(2)}
                </div>
                <div className="text-sm text-muted-foreground">Total Spent</div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Orders List */}
        <div className="space-y-4">
          {orders.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">No orders found.</p>
                <p className="text-xs text-muted-foreground">
                  Your order receipts will appear here once you place an order.
                </p>
              </CardContent>
            </Card>
          ) : (
            orders.map((order) => (
              <Card key={order.id} className="overflow-hidden">
                <CardHeader className="pb-4">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-3 flex-wrap">
                        <CardTitle className="text-lg">
                          Order #{order.order_number || order.id.slice(-8)}
                        </CardTitle>
                        <Badge 
                          variant="outline" 
                          className={`${statusConfig[order.status].color} border`}
                        >
                          {statusConfig[order.status].label}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {format(new Date(order.created_at), 'MMMM dd, yyyy • h:mm a')}
                      </p>
                    </div>
                    <div className="flex flex-col md:items-end gap-2">
                      <div className="text-lg font-bold text-primary">
                        R{order.total_amount.toFixed(2)}
                      </div>
                      <OrderReceipt order={order} isAdmin={isAdmin} />
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="space-y-4">
                    {/* Order Details */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-2">
                          Customer
                        </h4>
                        <p className="text-sm">{order.customer_name}</p>
                        <p className="text-sm text-muted-foreground">{order.customer_phone}</p>
                      </div>
                      
                      <div>
                        <h4 className="text-sm font-medium text-muted-foreground mb-2">
                          {order.delivery_option === 'delivery' ? 'Delivery Address' : 'Order Type'}
                        </h4>
                        <p className="text-sm">
                          {order.delivery_option === 'delivery' 
                            ? order.delivery_address || 'N/A'
                            : 'Pickup'}
                        </p>
                      </div>
                    </div>

                    <Separator />

                    {/* Order Items Summary */}
                    <div>
                      <h4 className="text-sm font-medium text-muted-foreground mb-3">
                        Items ({order.order_items.length})
                      </h4>
                      <div className="space-y-2">
                        {order.order_items.map((item, index) => (
                          <div key={index} className="flex items-center justify-between text-sm">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              <span className="font-medium">{item.quantity}x</span>
                              <span className="truncate">{item.name}</span>
                            </div>
                            <span className="font-medium whitespace-nowrap ml-2">
                              R{(item.price * item.quantity).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {order.special_notes && (
                      <>
                        <Separator />
                        <div>
                          <h4 className="text-sm font-medium text-muted-foreground mb-2">
                            Special Notes
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            {order.special_notes}
                          </p>
                        </div>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default ReceiptHistory;