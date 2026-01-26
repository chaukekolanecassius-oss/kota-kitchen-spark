import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { toast } from 'sonner';
import { Loader2, Gift, Send, History, Users, TrendingUp, Award } from 'lucide-react';
import { format } from 'date-fns';

interface Vendor {
  id: string;
  business_name: string;
}

interface Reward {
  id: string;
  reward_type: string;
  reward_value: string;
  description: string;
  customer_email: string;
  vendor_id: string;
  expires_at: string;
  created_at: string;
  vendors?: { business_name: string };
  reward_codes?: { status: string; used_at: string | null }[];
}

interface TopCustomer {
  customer_name: string;
  user_id: string | null;
  total_spent: number;
  order_count: number;
  email?: string;
}

const AdminRewards = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [topCustomers, setTopCustomers] = useState<TopCustomer[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  
  // Form state
  const [rewardType, setRewardType] = useState<string>('');
  const [rewardValue, setRewardValue] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [selectedVendor, setSelectedVendor] = useState<string>('');
  const [expiryDays, setExpiryDays] = useState<string>('30');

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin]);

  if (!authLoading && (!user || !isAdmin)) {
    return <Navigate to="/auth" replace />;
  }

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch vendors
      const { data: vendorsData } = await supabase
        .from('vendors')
        .select('id, business_name')
        .eq('status', 'approved')
        .order('business_name');
      
      setVendors(vendorsData || []);

      // Fetch rewards with codes
      const { data: rewardsData } = await supabase
        .from('rewards')
        .select(`
          *,
          vendors (business_name),
          reward_codes (status, used_at)
        `)
        .order('created_at', { ascending: false })
        .limit(100);
      
      setRewards(rewardsData || []);

      // Fetch top customers from orders
      const { data: ordersData } = await supabase
        .from('orders')
        .select('customer_name, user_id, total_amount')
        .eq('status', 'completed');

      if (ordersData) {
        const customerStats: Record<string, TopCustomer> = {};
        ordersData.forEach(order => {
          const key = order.user_id || order.customer_name;
          if (!customerStats[key]) {
            customerStats[key] = {
              customer_name: order.customer_name,
              user_id: order.user_id,
              total_spent: 0,
              order_count: 0,
            };
          }
          customerStats[key].total_spent += Number(order.total_amount);
          customerStats[key].order_count += 1;
        });
        
        const sorted = Object.values(customerStats)
          .sort((a, b) => b.total_spent - a.total_spent)
          .slice(0, 20);
        
        // Fetch emails for users with IDs
        for (const customer of sorted) {
          if (customer.user_id) {
            const { data: profile } = await supabase
              .from('profiles')
              .select('email')
              .eq('user_id', customer.user_id)
              .single();
            if (profile) {
              customer.email = profile.email;
            }
          }
        }
        
        setTopCustomers(sorted);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReward = async () => {
    if (!rewardType || !rewardValue || !description || !customerEmail || !selectedVendor || !expiryDays) {
      toast.error('Please fill in all fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(customerEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    try {
      setCreating(true);
      
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(expiryDays));

      const { data: { session } } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke('generate-reward-code', {
        body: {
          reward_type: rewardType,
          reward_value: rewardValue,
          description,
          customer_email: customerEmail,
          vendor_id: selectedVendor,
          expires_at: expiresAt.toISOString(),
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create reward');
      }

      toast.success('Reward created and sent to customer!');
      
      // Reset form
      setRewardType('');
      setRewardValue('');
      setDescription('');
      setCustomerEmail('');
      setSelectedVendor('');
      setExpiryDays('30');
      
      // Refresh data
      fetchData();
    } catch (error: any) {
      console.error('Error creating reward:', error);
      toast.error(error.message || 'Failed to create reward');
    } finally {
      setCreating(false);
    }
  };

  const getStatusBadge = (reward: Reward) => {
    const code = reward.reward_codes?.[0];
    if (!code) return <Badge variant="secondary">Unknown</Badge>;
    
    switch (code.status) {
      case 'active':
        return <Badge className="bg-primary text-primary-foreground">Active</Badge>;
      case 'used':
        return <Badge variant="secondary">Used</Badge>;
      case 'expired':
        return <Badge variant="destructive">Expired</Badge>;
      default:
        return <Badge variant="secondary">{code.status}</Badge>;
    }
  };

  const getRewardTypeLabel = (type: string, value: string) => {
    switch (type) {
      case 'percentage_discount':
        return `${value}% Discount`;
      case 'fixed_discount':
        return `R${value} Off`;
      case 'free_item':
        return value;
      default:
        return value;
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-6 md:py-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent flex items-center gap-3">
            <Gift className="h-8 w-8 text-primary" />
            Loyalty Rewards
          </h1>
          <p className="text-muted-foreground">
            Create and manage customer loyalty rewards
          </p>
        </div>

        <Tabs defaultValue="create" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="create" className="flex items-center gap-2">
              <Send className="h-4 w-4" />
              Create Reward
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <History className="h-4 w-4" />
              History
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2">
              <Users className="h-4 w-4" />
              Top Customers
            </TabsTrigger>
          </TabsList>

          {/* Create Reward Tab */}
          <TabsContent value="create">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-5 w-5" />
                  Create New Reward
                </CardTitle>
                <CardDescription>
                  Generate a unique reward code and send it to a loyal customer
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Reward Type *</Label>
                    <Select value={rewardType} onValueChange={setRewardType}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select reward type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage_discount">Percentage Discount</SelectItem>
                        <SelectItem value="fixed_discount">Fixed Amount Discount</SelectItem>
                        <SelectItem value="free_item">Free Item</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Reward Value *</Label>
                    {rewardType === 'percentage_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select percentage" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10%</SelectItem>
                          <SelectItem value="15">15%</SelectItem>
                          <SelectItem value="20">20%</SelectItem>
                          <SelectItem value="25">25%</SelectItem>
                          <SelectItem value="30">30%</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'fixed_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select amount" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">R5</SelectItem>
                          <SelectItem value="7.50">R7.50</SelectItem>
                          <SelectItem value="10">R10</SelectItem>
                          <SelectItem value="15">R15</SelectItem>
                          <SelectItem value="20">R20</SelectItem>
                          <SelectItem value="25">R25</SelectItem>
                          <SelectItem value="30">R30</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'free_item' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select free item" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Free Kota">Free Kota</SelectItem>
                          <SelectItem value="Free Chips">Free Chips</SelectItem>
                          <SelectItem value="Free Coke">Free Coke</SelectItem>
                          <SelectItem value="Free Burger">Free Burger</SelectItem>
                          <SelectItem value="Free Vetkoek">Free Vetkoek</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {!rewardType && (
                      <Input placeholder="Select reward type first" disabled />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Description *</Label>
                  <Textarea
                    placeholder="E.g., Thank you for being a loyal customer! Enjoy this special discount on your next order."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Customer Email *</Label>
                    <Input
                      type="email"
                      placeholder="customer@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Redeemable At Store *</Label>
                    <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select store" />
                      </SelectTrigger>
                      <SelectContent>
                        {vendors.map((vendor) => (
                          <SelectItem key={vendor.id} value={vendor.id}>
                            {vendor.business_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Valid For (Days)</Label>
                  <Select value={expiryDays} onValueChange={setExpiryDays}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="7">7 days</SelectItem>
                      <SelectItem value="14">14 days</SelectItem>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={handleCreateReward} 
                  disabled={creating}
                  className="w-full md:w-auto"
                  size="lg"
                >
                  {creating ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Creating Reward...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-4 w-4" />
                      Create & Send Reward
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* History Tab */}
          <TabsContent value="history">
            <Card>
              <CardHeader>
                <CardTitle>Reward History</CardTitle>
                <CardDescription>
                  View all created rewards and their status
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Reward</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Store</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Created</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {rewards.map((reward) => (
                        <TableRow key={reward.id}>
                          <TableCell className="font-medium">
                            {getRewardTypeLabel(reward.reward_type, reward.reward_value)}
                          </TableCell>
                          <TableCell>{reward.customer_email}</TableCell>
                          <TableCell>{reward.vendors?.business_name}</TableCell>
                          <TableCell>{getStatusBadge(reward)}</TableCell>
                          <TableCell>
                            {format(new Date(reward.expires_at), 'dd MMM yyyy')}
                          </TableCell>
                          <TableCell>
                            {format(new Date(reward.created_at), 'dd MMM yyyy')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {rewards.length === 0 && (
                  <div className="text-center py-8">
                    <Gift className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No rewards created yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Top Customers Tab */}
          <TabsContent value="customers">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Top Customers
                </CardTitle>
                <CardDescription>
                  Your most valuable customers based on order history
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rank</TableHead>
                        <TableHead>Customer</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Total Spent</TableHead>
                        <TableHead>Orders</TableHead>
                        <TableHead>Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {topCustomers.map((customer, index) => (
                        <TableRow key={customer.user_id || customer.customer_name}>
                          <TableCell>
                            <Badge variant={index < 3 ? 'default' : 'secondary'}>
                              #{index + 1}
                            </Badge>
                          </TableCell>
                          <TableCell className="font-medium">
                            {customer.customer_name}
                          </TableCell>
                          <TableCell>
                            {customer.email || 'No email on file'}
                          </TableCell>
                          <TableCell className="font-semibold text-primary">
                            R{customer.total_spent.toFixed(2)}
                          </TableCell>
                          <TableCell>{customer.order_count}</TableCell>
                          <TableCell>
                            {customer.email && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setCustomerEmail(customer.email!);
                                  const tabsList = document.querySelector('[data-state="active"][value="customers"]');
                                  const createTab = document.querySelector('[value="create"]') as HTMLButtonElement;
                                  if (createTab) createTab.click();
                                }}
                              >
                                <Gift className="h-4 w-4 mr-1" />
                                Reward
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {topCustomers.length === 0 && (
                  <div className="text-center py-8">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <p className="text-muted-foreground">No customer data available yet.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminRewards;
