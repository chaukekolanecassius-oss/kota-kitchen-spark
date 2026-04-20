import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { 
  Loader2, 
  Package, 
  Clock, 
  CheckCircle, 
  XCircle, 
  RefreshCw,
  Phone,
  User,
  MapPin,
  Navigation,
  Trash2,
  Eye,
  ShieldCheck,
  ShieldX
} from 'lucide-react';

import WazeNavigation from '@/components/WazeNavigation';
import WazeMapDisplay from '@/components/WazeMapDisplay';
import { DebugAuthInfo } from '@/components/DebugAuthInfo';
import AdminDeliveryGroups from '@/components/AdminDeliveryGroups';
import { PendingApplicationsCard } from '@/components/PendingApplicationsCard';
import DeliveryGroupStatus from '@/components/DeliveryGroupStatus';
import { OrderReceipt } from '@/components/OrderReceipt';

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
  delivery_fee?: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'completed' | 'cancelled';
  created_at: string;
  updated_at: string;
  order_number?: number;
  vendor_id?: string;
  payment_status?: string;
  payment_proof_url?: string;
  payment_expires_at?: string;
}

const statusConfig = {
  pending: { label: 'Pending', color: 'bg-yellow-100 text-yellow-800 border-yellow-200', icon: Clock },
  confirmed: { label: 'Confirmed', color: 'bg-blue-100 text-blue-800 border-blue-200', icon: CheckCircle },
  preparing: { label: 'Preparing', color: 'bg-orange-100 text-orange-800 border-orange-200', icon: Package },
  ready: { label: 'Ready', color: 'bg-green-100 text-green-800 border-green-200', icon: CheckCircle },
  completed: { label: 'Completed', color: 'bg-gray-100 text-gray-800 border-gray-200', icon: CheckCircle },
  cancelled: { label: 'Cancelled', color: 'bg-red-100 text-red-800 border-red-200', icon: XCircle },
};

interface Vendor {
  id: string;
  business_name: string;
}

const OrdersManagement = () => {
  // ALL HOOKS MUST BE AT THE TOP - BEFORE ANY CONDITIONAL LOGIC
  const { user, isAdmin, isSuperAdmin, vendorIds, loading: authLoading, profile } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingStatus, setUpdatingStatus] = useState<Set<string>>(new Set());
  const [deletingOrder, setDeletingOrder] = useState<Set<string>>(new Set());
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [orderToDelete, setOrderToDelete] = useState<string | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resettingOrders, setResettingOrders] = useState(false);
  const [proofDialogOpen, setProofDialogOpen] = useState(false);
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);
  const [selectedProofOrderId, setSelectedProofOrderId] = useState<string | null>(null);
  const [selectedProofFilePath, setSelectedProofFilePath] = useState<string | null>(null);

  // Expire pending payments on load
  useEffect(() => {
    if (!authLoading && user && isAdmin) {
      supabase.rpc('expire_pending_payments' as any).then(({ error }: any) => {
        if (error) console.error('Error expiring payments:', error);
      });
    }
  }, [user, isAdmin, authLoading]);

  // ALL useEffect hooks must also be at the top
  useEffect(() => {
    console.log('Auth state changed:', { user: !!user, isAdmin, isSuperAdmin, vendorIds, authLoading });
    if (!authLoading && user) {
      fetchOrders();
      if (isSuperAdmin) {
        fetchVendors();
      }
    }
  }, [user, isAdmin, isSuperAdmin, vendorIds, authLoading]);

  // Add realtime subscription for order updates
  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('orders-realtime')
      .on(
        'postgres_changes',
        {
          event: '*', // Listen to all changes (INSERT, UPDATE, DELETE)
          schema: 'public',
          table: 'orders',
        },
        (payload) => {
          console.log('Realtime order update:', payload);
          
          const shouldIncludeOrder = (order: Order) => {
            // Super admin sees all
            if (isSuperAdmin) return true;
            // Vendor staff sees their vendor's orders
            if (isAdmin && vendorIds.length > 0) {
              return order.vendor_id ? vendorIds.includes(order.vendor_id) : false;
            }
            // Regular users see only their own orders
            return order.user_id === user.id;
          };
          
          if (payload.eventType === 'INSERT') {
            const newOrder = payload.new as Order;
            if (shouldIncludeOrder(newOrder)) {
              setOrders(prev => [newOrder, ...prev]);
            }
          } else if (payload.eventType === 'UPDATE') {
            const updatedOrder = payload.new as Order;
            if (shouldIncludeOrder(updatedOrder)) {
              setOrders(prev => prev.map(order => 
                order.id === updatedOrder.id ? updatedOrder : order
              ));
            }
          } else if (payload.eventType === 'DELETE') {
            const deletedOrder = payload.old as Order;
            if (shouldIncludeOrder(deletedOrder)) {
              setOrders(prev => prev.filter(order => order.id !== deletedOrder.id));
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, isAdmin, isSuperAdmin, vendorIds]);

  // CONDITIONAL LOGIC AND EARLY RETURNS COME AFTER ALL HOOKS
  
  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Checking authentication...</p>
        </div>
      </div>
    );
  }
  
  // Redirect if not authenticated
  if (!user) {
    console.log('Redirecting to auth:', { user: !!user, isAdmin });
    return <Navigate to="/auth" replace />;
  }

  const fetchOrders = async () => {
    try {
      setLoading(true);
      
      console.log('Fetching orders...', { user: !!user, isAdmin, isSuperAdmin, vendorIds });
      
      let query = supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      // Super admin sees all orders
      // Vendor staff sees only their vendor's orders
      // Regular users see only their own orders
      if (isSuperAdmin) {
        // No filter - see all
      } else if (isAdmin && vendorIds.length > 0) {
        // Vendor admin - filter by their vendor(s)
        query = query.in('vendor_id', vendorIds);
      } else {
        // Regular user - only their own orders
        query = query.eq('user_id', user?.id);
      }

      const { data: ordersData, error } = await query;

      if (error) {
        console.error('Orders fetch error:', error);
        throw error;
      }

      console.log('Orders fetched successfully:', ordersData?.length || 0);
      setOrders((ordersData || []) as unknown as Order[]);
    } catch (error) {
      console.error('Error fetching orders:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendors = async () => {
    try {
      const { data, error } = await supabase
        .from('vendors')
        .select('id, business_name')
        .eq('status', 'approved');
      
      if (error) throw error;
      setVendors(data || []);
    } catch (error) {
      console.error('Error fetching vendors:', error);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    try {
      setUpdatingStatus(prev => new Set(prev).add(orderId));

      // Get the order to find the user_id
      const order = orders.find(o => o.id === orderId);
      if (!order) {
        throw new Error('Order not found');
      }

      const { error } = await supabase
        .from('orders')
        .update({ 
          status: newStatus,
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

      if (error) throw error;

      // Send push notification to the customer
      try {
        const statusMessages = {
          pending: 'Your order has been received and is pending confirmation.',
          confirmed: 'Your order has been confirmed! We\'ll start preparing it soon.',
          preparing: 'Your order is being prepared with love!',
          ready: 'Your order is ready for pickup/delivery!',
          completed: 'Your order has been completed. Thank you!',
          cancelled: 'Your order has been cancelled.',
        };

        // Notify customer
        await supabase.functions.invoke('send-push-notification', {
          body: {
            userId: order.user_id,
            title: 'Order Update',
            body: statusMessages[newStatus],
            url: '/orders'
          }
        });

        // Notify admins about status change
        await supabase.functions.invoke('notify-admins-order-status', {
          body: {
            orderId: orderId,
            customerName: order.customer_name,
            newStatus: newStatus,
            orderTotal: order.total_amount
          }
        });
      } catch (notifError) {
        console.error('Error sending notification:', notifError);
        // Don't fail the status update if notification fails
      }

      // Don't update local state - let real-time listener handle it

    } catch (error) {
      console.error('Error updating order status:', error);
    } finally {
      setUpdatingStatus(prev => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });
    }
  };

  const initiateDeleteOrder = (orderId: string) => {
    setOrderToDelete(orderId);
    setDeleteConfirmOpen(true);
  };

  const deleteOrder = async () => {
    if (!orderToDelete) return;

    const orderId = orderToDelete;
    setDeleteConfirmOpen(false);
    setOrderToDelete(null);

    try {
      setDeletingOrder(prev => new Set(prev).add(orderId));

      // Get order details before deleting for notifications
      const orderToDelete = orders.find(o => o.id === orderId);
      if (!orderToDelete) {
        throw new Error('Order not found');
      }

      // Delete the order
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);

      if (error) throw error;

      // Send notification to customer
      try {
        await supabase.functions.invoke('send-push-notification', {
          body: {
            userId: orderToDelete.user_id,
            title: "Order Cancelled",
            body: `Your order of R${orderToDelete.total_amount.toFixed(2)} has been cancelled.`,
            url: "/orders"
          }
        });
      } catch (notifError) {
        console.error('Error sending customer notification:', notifError);
      }

      // Send notification to all admins
      try {
        await supabase.functions.invoke('notify-admins-order-cancelled', {
          body: {
            customerName: orderToDelete.customer_name,
            orderTotal: orderToDelete.total_amount.toFixed(2)
          }
        });
      } catch (notifError) {
        console.error('Error notifying admins:', notifError);
      }

      setOrders(prev => prev.filter(order => order.id !== orderId));

    } catch (error) {
      console.error('Error cancelling order:', error);
    } finally {
      setDeletingOrder(prev => {
        const newSet = new Set(prev);
        newSet.delete(orderId);
        return newSet;
      });
    }
  };

  const filteredOrders = selectedStatus === 'all' 
    ? orders 
    : selectedStatus === 'pending_payment'
      ? orders.filter(order => order.payment_status === 'pending_verification')
      : orders.filter(order => order.status === selectedStatus);

  const resetAllOrders = async () => {
    setResetConfirmOpen(false);
    try {
      setResettingOrders(true);
      
      const { error } = await supabase
        .from('orders')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all orders
      
      if (error) throw error;
      
      setOrders([]);
    } catch (error) {
      console.error('Error resetting orders:', error);
    } finally {
      setResettingOrders(false);
    }
  };

  const getOrderStats = () => {
    const stats = {
      total: orders.length,
      pending: orders.filter(o => o.status === 'pending').length,
      preparing: orders.filter(o => o.status === 'preparing').length,
      ready: orders.filter(o => o.status === 'ready').length,
      completed: orders.filter(o => o.status === 'completed').length,
      pendingPayment: orders.filter(o => o.payment_status === 'pending_verification').length,
    };
    return stats;
  };

  const viewPaymentProof = async (order: Order) => {
    if (!order.payment_proof_url) return;
    
    const { data } = await supabase.storage
      .from('payment-proofs')
      .createSignedUrl(order.payment_proof_url, 3600); // 1 hour signed URL
    
    if (data?.signedUrl) {
      setSelectedProofUrl(data.signedUrl);
      setSelectedProofOrderId(order.id);
      // Store original path to detect file type
      setSelectedProofFilePath(order.payment_proof_url);
      setProofDialogOpen(true);
    }
  };

  const approvePayment = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          payment_status: 'verified', 
          status: 'confirmed',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);
      if (error) throw error;
      setProofDialogOpen(false);
      
      // Send push notification to customer
      supabase.functions.invoke('notify-payment-status', {
        body: { orderId, status: 'verified' }
      }).catch(err => console.error('Error sending payment approval notification:', err));
    } catch (error) {
      console.error('Error approving payment:', error);
    }
  };

  const rejectPayment = async (orderId: string) => {
    try {
      const { error } = await supabase
        .from('orders')
        .update({ 
          payment_status: 'rejected', 
          status: 'cancelled',
          updated_at: new Date().toISOString()
        })
        .eq('id', orderId);
      if (error) throw error;
      setProofDialogOpen(false);
      
      // Send push notification to customer
      supabase.functions.invoke('notify-payment-status', {
        body: { orderId, status: 'rejected' }
      }).catch(err => console.error('Error sending payment rejection notification:', err));
    } catch (error) {
      console.error('Error rejecting payment:', error);
    }
  };

  const stats = getOrderStats();

  // Show loading while fetching orders
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading orders...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-kota-red to-kota-yellow py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-white">
                {isSuperAdmin ? 'All Orders (Super Admin)' : isAdmin ? 'Store Orders' : 'My Orders'}
              </h1>
              <p className="text-white/90 mt-1">
                {isSuperAdmin 
                  ? 'View all orders and revenue across all stores' 
                  : isAdmin 
                    ? 'Manage your store orders and deliveries' 
                    : 'Track your order status and history'}
              </p>
            </div>
            <div className="flex gap-2">
              {isSuperAdmin && (
                <Button 
                  onClick={() => setResetConfirmOpen(true)}
                  variant="destructive"
                  className="bg-red-600 hover:bg-red-700 text-white"
                  disabled={resettingOrders}
                >
                  {resettingOrders ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4 mr-2" />
                  )}
                  Reset All
                </Button>
              )}
              <Button 
                onClick={fetchOrders}
                variant="secondary"
                className="bg-white/20 hover:bg-white/30 text-white border-white/30"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Reset All Orders Confirmation Dialog */}
      <AlertDialog open={resetConfirmOpen} onOpenChange={setResetConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset All Orders?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete ALL orders from the system. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={resetAllOrders} className="bg-red-600 hover:bg-red-700">
              Yes, Reset All Orders
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
        {/* Debug Info - only shows in development */}
        <DebugAuthInfo />
        
        {/* Stats Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <div className="text-xl md:text-2xl font-bold text-foreground">{stats.total}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Total Orders</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <div className="text-xl md:text-2xl font-bold text-yellow-600">{stats.pending}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Pending</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <div className="text-xl md:text-2xl font-bold text-orange-600">{stats.preparing}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Preparing</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <div className="text-xl md:text-2xl font-bold text-green-600">{stats.ready}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Ready</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-3 md:p-4 text-center">
              <div className="text-xl md:text-2xl font-bold text-gray-600">{stats.completed}</div>
              <div className="text-xs md:text-sm text-muted-foreground">Completed</div>
            </CardContent>
          </Card>
        </div>

        {/* Revenue by Store - Super Admin Only */}
        {isSuperAdmin && vendors.length > 0 && (
          <Card className="mb-8">
            <CardHeader>
              <CardTitle className="text-lg">Revenue by Store</CardTitle>
              <CardDescription>Total completed order revenue per vendor</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vendors.map(vendor => {
                  const vendorOrders = orders.filter(o => o.vendor_id === vendor.id && o.status === 'completed');
                  const totalRevenue = vendorOrders.reduce((sum, o) => sum + o.total_amount, 0);
                  const orderCount = vendorOrders.length;
                  return (
                    <div key={vendor.id} className="p-4 border rounded-lg bg-muted/30">
                      <div className="font-semibold text-foreground">{vendor.business_name}</div>
                      <div className="text-2xl font-bold text-green-600 mt-1">
                        R{totalRevenue.toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground">{orderCount} completed orders</div>
                    </div>
                  );
                })}
                {/* Unassigned orders */}
                {(() => {
                  const unassignedOrders = orders.filter(o => !o.vendor_id && o.status === 'completed');
                  const totalRevenue = unassignedOrders.reduce((sum, o) => sum + o.total_amount, 0);
                  const orderCount = unassignedOrders.length;
                  if (orderCount === 0) return null;
                  return (
                    <div className="p-4 border rounded-lg bg-muted/30">
                      <div className="font-semibold text-foreground">Unassigned</div>
                      <div className="text-2xl font-bold text-green-600 mt-1">
                        R{totalRevenue.toFixed(2)}
                      </div>
                      <div className="text-xs text-muted-foreground">{orderCount} completed orders</div>
                    </div>
                  );
                })()}
              </div>
              <Separator className="my-4" />
              <div className="flex justify-between items-center">
                <span className="font-semibold">Total Revenue</span>
                <span className="text-2xl font-bold text-primary">
                  R{orders.filter(o => o.status === 'completed').reduce((sum, o) => sum + o.total_amount, 0).toFixed(2)}
                </span>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Pending Business Applications - Super Admin Only */}
        {isSuperAdmin && <PendingApplicationsCard />}

        {/* Admin Delivery Groups Management */}
        {isAdmin && (
          <div className="mb-8">
            <AdminDeliveryGroups />
          </div>
        )}

        {/* Customer Delivery Group Status */}
        {!isAdmin && (
          <div className="mb-8">
            <DeliveryGroupStatus showForCustomer={true} />
          </div>
        )}

        {/* Live Map Display - Only show for admin */}
        {isAdmin && (
          <WazeMapDisplay 
            deliveryLocations={filteredOrders
              .filter(order => order.delivery_option === 'delivery' && order.delivery_address)
              .map(order => ({
                id: order.id,
                address: order.delivery_address!,
                customerName: order.customer_name,
                status: order.status,
                orderId: order.id
              }))}
            className="mb-6"
          />
        )}

        {/* Filter */}
        <Card className="mb-6">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">Filter by status:</span>
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All orders" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Orders</SelectItem>
                  {isAdmin && stats.pendingPayment > 0 && (
                    <SelectItem value="pending_payment">
                      ⏳ Pending Payment ({stats.pendingPayment})
                    </SelectItem>
                  )}
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="preparing">Preparing</SelectItem>
                  <SelectItem value="ready">Ready</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Orders List */}
        <div className="space-y-4">
          {filteredOrders.length === 0 ? (
            <Card>
              <CardContent className="p-8 text-center">
                <Package className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <p className="text-muted-foreground mb-2">
                  {selectedStatus === 'all' ? 'No orders found.' : `No ${selectedStatus} orders found.`}
                </p>
                <p className="text-xs text-muted-foreground">
                  Total orders in database: {orders.length} | Admin status: {isAdmin ? 'Yes' : 'No'}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredOrders.map((order) => {
              const StatusIcon = statusConfig[order.status].icon;
              return (
                <Card key={order.id} className="overflow-hidden">
                  <CardHeader className="pb-4">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <h3 className="text-lg font-semibold">Order #{order.order_number || order.id.slice(-8)}</h3>
                          <Badge 
                            variant="outline" 
                            className={`${statusConfig[order.status].color} border`}
                          >
                            <StatusIcon className="h-3 w-3 mr-1" />
                            {statusConfig[order.status].label}
                          </Badge>
                          {order.payment_status === 'pending_verification' && (
                            <Badge variant="outline" className="bg-amber-100 text-amber-800 border-amber-200 border">
                              <Clock className="h-3 w-3 mr-1" />
                              Awaiting Payment
                            </Badge>
                          )}
                          {order.payment_status === 'verified' && (
                            <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-200 border">
                              <ShieldCheck className="h-3 w-3 mr-1" />
                              Payment Verified
                            </Badge>
                          )}
                          {order.payment_status === 'rejected' && (
                            <Badge variant="outline" className="bg-red-100 text-red-800 border-red-200 border">
                              <ShieldX className="h-3 w-3 mr-1" />
                              Payment Rejected
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Placed on {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}
                        </p>
                      </div>
                      <div className="text-right space-y-1">
                        {order.delivery_option === 'delivery' && order.delivery_fee && (
                          <div className="text-xs text-muted-foreground">
                            Delivery Fee: R{order.delivery_fee.toFixed(2)}
                          </div>
                        )}
                        <div className="text-lg font-bold text-primary">
                          Total: R{(order.total_amount + (order.delivery_option === 'delivery' ? (order.delivery_fee ?? 0) : 0)).toFixed(2)}
                        </div>
                        <Badge variant={order.delivery_option === 'delivery' ? 'default' : 'secondary'}>
                          {order.delivery_option === 'delivery' ? 'Delivery' : 'Pickup'}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  
                   <CardContent className="space-y-4 md:space-y-6">
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
                       {/* Customer Info */}
                       <div className="space-y-3 md:space-y-4">
                        <h4 className="font-medium text-foreground">Customer Information</h4>
                        <div className="space-y-3">
                          <div className="flex items-center gap-2">
                            <User className="h-4 w-4 text-muted-foreground" />
                            <span className="text-sm">{order.customer_name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <a 
                              href={`tel:${order.customer_phone}`}
                              className="text-sm text-primary hover:underline"
                            >
                              {order.customer_phone}
                            </a>
                          </div>
                        </div>

                        {/* Waze Navigation - Only for delivery orders and admin users */}
                        {isAdmin && order.delivery_option === 'delivery' && order.delivery_address && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-foreground flex items-center gap-2">
                              <Navigation className="h-4 w-4" />
                              Delivery Navigation
                            </h5>
                            <WazeNavigation 
                              address={order.delivery_address}
                              customerName={order.customer_name}
                              orderId={order.id}
                            />
                          </div>
                        )}

                        {/* Special Notes */}
                        {order.special_notes && (
                          <div className="space-y-2">
                            <h5 className="font-medium text-foreground">Special Notes</h5>
                            <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-lg">
                              {order.special_notes}
                            </p>
                          </div>
                        )}
                      </div>

                       {/* Order Items */}
                       <div className="space-y-3 md:space-y-4">
                         <h4 className="font-medium text-foreground">Order Items</h4>
                         <ScrollArea className="h-32 md:h-48 border rounded-lg">
                           <div className="p-3 md:p-4 space-y-2 md:space-y-3">
                             {order.order_items.map((item, index) => (
                              <div key={`${item.id}-${index}`} className="flex items-center gap-3">
                                 <img 
                                   src={item.image} 
                                   alt={item.name}
                                   className="w-8 h-8 md:w-10 md:h-10 object-cover rounded"
                                 />
                                 <div className="flex-1 min-w-0">
                                   <p className="text-xs md:text-sm font-medium truncate">{item.name}</p>
                                   <p className="text-xs text-muted-foreground">
                                     R{item.price} × {item.quantity}
                                   </p>
                                 </div>
                                 <span className="text-xs md:text-sm font-medium">
                                  R{(item.price * item.quantity).toFixed(2)}
                                </span>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </div>
                    </div>

                    <Separator />

                     {/* Admin Controls or Customer Info */}
                     {isAdmin ? (
                       <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-0">
                         <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                           <span className="text-sm font-medium">Update Status:</span>
                           <Select 
                             value={order.status} 
                             onValueChange={(newStatus) => updateOrderStatus(order.id, newStatus as Order['status'])}
                             disabled={updatingStatus.has(order.id) || deletingOrder.has(order.id)}
                           >
                             <SelectTrigger className="w-full sm:w-40">
                               <SelectValue />
                             </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pending">Pending</SelectItem>
                              <SelectItem value="confirmed">Confirmed</SelectItem>
                              <SelectItem value="preparing">Preparing</SelectItem>
                              <SelectItem value="ready">Ready</SelectItem>
                              <SelectItem value="completed">Completed</SelectItem>
                              <SelectItem value="cancelled">Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                          {updatingStatus.has(order.id) && (
                            <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                          )}
                        </div>
                          
                          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                            <p className="text-xs text-muted-foreground">
                              Last updated: {new Date(order.updated_at).toLocaleString()}
                            </p>
                            <div className="flex gap-2 flex-wrap">
                              {/* Payment proof verification buttons */}
                              {order.payment_status === 'pending_verification' && order.payment_proof_url && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => viewPaymentProof(order)}
                                    className="h-8"
                                  >
                                    <Eye className="h-3 w-3 mr-1" />
                                    View Proof
                                  </Button>
                                  <Button
                                    variant="default"
                                    size="sm"
                                    onClick={() => approvePayment(order.id)}
                                    className="h-8 bg-emerald-600 hover:bg-emerald-700"
                                  >
                                    <ShieldCheck className="h-3 w-3 mr-1" />
                                    Approve
                                  </Button>
                                  <Button
                                    variant="destructive"
                                    size="sm"
                                    onClick={() => rejectPayment(order.id)}
                                    className="h-8"
                                  >
                                    <ShieldX className="h-3 w-3 mr-1" />
                                    Reject
                                  </Button>
                                </>
                              )}
                              <OrderReceipt order={order} isAdmin={isAdmin} />
                              <Button
                               variant="destructive"
                               size="sm"
                               onClick={() => initiateDeleteOrder(order.id)}
                               disabled={deletingOrder.has(order.id) || updatingStatus.has(order.id)}
                               className="h-8"
                             >
                              {deletingOrder.has(order.id) ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                              <span className="sr-only">Delete order</span>
                            </Button>
                            </div>
                        </div>
                      </div>
                     ) : (
                       <div className="space-y-3 py-2">
                         <div className="text-center">
                           <p className="text-sm text-muted-foreground">
                             Order placed on {new Date(order.created_at).toLocaleDateString()} at {new Date(order.created_at).toLocaleTimeString()}
                           </p>
                           <p className="text-xs text-muted-foreground mt-1">
                             Last updated: {new Date(order.updated_at).toLocaleString()}
                           </p>
                         </div>
                         
                          <div className="flex justify-center">
                            <OrderReceipt order={order} isAdmin={false} />
                          </div>

                         {order.status === 'pending' && (
                           <div className="flex flex-col items-center gap-3">
                             <p className="text-xs text-muted-foreground">
                               We'll call you shortly to confirm your order details.
                             </p>
                              <Button
                                variant="destructive"
                                size="sm"
                                onClick={() => initiateDeleteOrder(order.id)}
                                disabled={deletingOrder.has(order.id)}
                                className="w-fit"
                              >
                               {deletingOrder.has(order.id) ? (
                                 <>
                                   <Loader2 className="h-3 w-3 mr-2 animate-spin" />
                                   Cancelling...
                                 </>
                               ) : (
                                 <>
                                   <Trash2 className="h-3 w-3 mr-2" />
                                   Cancel Order
                                 </>
                               )}
                             </Button>
                           </div>
                         )}
                         {order.status === 'ready' && order.delivery_option === 'pickup' && (
                           <p className="text-sm font-medium text-green-600 text-center">
                             Your order is ready for pickup! 🎉
                           </p>
                         )}
                         {order.status === 'ready' && order.delivery_option === 'delivery' && (
                           <p className="text-sm font-medium text-green-600 text-center">
                             Your order is out for delivery! 🚗
                           </p>
                         )}
                         {order.status === 'completed' && (
                           <p className="text-sm font-medium text-gray-600 text-center">
                             Thank you for your order! Hope you enjoyed it! ⭐
                           </p>
                         )}
                       </div>
                     )}
                  </CardContent>
                </Card>
              );
            })
          )}
        </div>
      </div>

      {/* Payment Proof Dialog */}
      <Dialog open={proofDialogOpen} onOpenChange={setProofDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Proof of Payment</DialogTitle>
            <DialogDescription>Review the uploaded proof of payment</DialogDescription>
          </DialogHeader>
          {selectedProofUrl && (
            <div className="space-y-4">
              {selectedProofFilePath?.toLowerCase().endsWith('.pdf') ? (
                <object
                  data={selectedProofUrl}
                  type="application/pdf"
                  className="w-full h-[70vh] border rounded"
                  title="Payment proof PDF"
                >
                  <iframe src={selectedProofUrl} className="w-full h-[70vh] border rounded" title="Payment proof PDF" />
                </object>
              ) : (
                <img src={selectedProofUrl} alt="Proof of payment" className="w-full rounded-lg border" />
              )}
              <div className="flex gap-3">
                <Button
                  onClick={() => selectedProofOrderId && approvePayment(selectedProofOrderId)}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                >
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Approve Payment
                </Button>
                <Button
                  variant="destructive"
                  onClick={() => selectedProofOrderId && rejectPayment(selectedProofOrderId)}
                  className="flex-1"
                >
                  <ShieldX className="h-4 w-4 mr-2" />
                  Reject Payment
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Order</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to cancel this order? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={deleteOrder} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              OK
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default OrdersManagement;