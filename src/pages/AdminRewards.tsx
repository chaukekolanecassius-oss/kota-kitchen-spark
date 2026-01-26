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
import { 
  Loader2, 
  Gift, 
  Send, 
  History, 
  Users, 
  TrendingUp, 
  Award, 
  Crown,
  Sparkles,
  CheckCircle2,
  XCircle,
  Clock,
  Mail,
  Store,
  Percent,
  DollarSign,
  Package
} from 'lucide-react';
import { format } from 'date-fns';

// Only this email can access
const SUPER_ADMIN_EMAIL = 'chaukekolanecassius@gmail.com';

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

  // Check if user is the super admin
  const canAccess = (user?.email ?? '').toLowerCase() === SUPER_ADMIN_EMAIL;

  useEffect(() => {
    if (canAccess) {
      fetchData();
    }
  }, [canAccess]);

  if (!authLoading && (!user || !canAccess)) {
    return <Navigate to="/orders" replace />;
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
    const recipientEmail = customerEmail.trim().toLowerCase();

    if (!rewardType || !rewardValue || !description || !recipientEmail || !selectedVendor || !expiryDays) {
      toast.error('Please fill in all fields');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipientEmail)) {
      toast.error('Please enter a valid email address');
      return;
    }

    try {
      setCreating(true);
      
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + parseInt(expiryDays));

      toast.message(`Sending reward to ${recipientEmail}…`);

      const response = await supabase.functions.invoke('generate-reward-code', {
        body: {
          reward_type: rewardType,
          reward_value: rewardValue,
          description,
          customer_email: recipientEmail,
          vendor_id: selectedVendor,
          expires_at: expiresAt.toISOString(),
        },
      });

      if (response.error) {
        throw new Error(response.error.message || 'Failed to create reward');
      }

      toast.success('🎉 Reward created! Email is being sent.');
      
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

  const selectCustomerEmail = (email: string) => {
    setCustomerEmail(email);
    toast.success(`Selected ${email}`);
  };

  const getStatusBadge = (reward: Reward) => {
    const code = reward.reward_codes?.[0];
    if (!code) return <Badge variant="secondary">Unknown</Badge>;
    
    switch (code.status) {
      case 'active':
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Active
          </Badge>
        );
      case 'used':
        return (
          <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30">
            <Gift className="w-3 h-3 mr-1" />
            Redeemed
          </Badge>
        );
      case 'expired':
        return (
          <Badge className="bg-red-500/20 text-red-400 border border-red-500/30">
            <XCircle className="w-3 h-3 mr-1" />
            Expired
          </Badge>
        );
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

  const getRewardIcon = (type: string) => {
    switch (type) {
      case 'percentage_discount':
        return <Percent className="h-4 w-4" />;
      case 'fixed_discount':
        return <DollarSign className="h-4 w-4" />;
      case 'free_item':
        return <Package className="h-4 w-4" />;
      default:
        return <Gift className="h-4 w-4" />;
    }
  };

  // Stats calculation
  const activeRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'active').length;
  const usedRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'used').length;
  const expiredRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'expired').length;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary/5">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
          <p className="mt-4 text-muted-foreground">Loading rewards system...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5">
      <div className="container mx-auto px-4 py-6 md:py-8">
        {/* Premium Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-primary to-accent shadow-lg shadow-primary/25">
              <Crown className="h-8 w-8 text-white" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent">
                VIP Rewards Center
              </h1>
              <p className="text-muted-foreground mt-1">
                Reward your loyal customers with exclusive offers
              </p>
            </div>
          </div>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <Card className="bg-gradient-to-br from-background to-emerald-500/5 border-emerald-500/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Active</p>
                    <p className="text-2xl font-bold text-emerald-500">{activeRewards}</p>
                  </div>
                  <CheckCircle2 className="h-8 w-8 text-emerald-500/40" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-background to-blue-500/5 border-blue-500/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Redeemed</p>
                    <p className="text-2xl font-bold text-blue-500">{usedRewards}</p>
                  </div>
                  <Gift className="h-8 w-8 text-blue-500/40" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-background to-red-500/5 border-red-500/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Expired</p>
                    <p className="text-2xl font-bold text-red-500">{expiredRewards}</p>
                  </div>
                  <Clock className="h-8 w-8 text-red-500/40" />
                </div>
              </CardContent>
            </Card>
            <Card className="bg-gradient-to-br from-background to-primary/5 border-primary/20">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">Total</p>
                    <p className="text-2xl font-bold text-primary">{rewards.length}</p>
                  </div>
                  <Award className="h-8 w-8 text-primary/40" />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="create" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 p-1 bg-muted/50 backdrop-blur">
            <TabsTrigger value="create" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span> Reward
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <History className="h-4 w-4" />
              History
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <TrendingUp className="h-4 w-4" />
              Top <span className="hidden sm:inline">Customers</span>
            </TabsTrigger>
          </TabsList>

          {/* Create Reward Tab */}
          <TabsContent value="create">
            <Card className="border-2 border-primary/20 shadow-xl shadow-primary/5">
              <CardHeader className="bg-gradient-to-r from-primary/10 to-accent/10 border-b">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-xl bg-primary/20">
                    <Award className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle>Create New VIP Reward</CardTitle>
                    <CardDescription>
                      Generate a unique reward code and send it directly to a customer's email
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-6 space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  {/* Reward Type */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Gift className="h-4 w-4 text-primary" />
                      Reward Type
                    </Label>
                    <Select value={rewardType} onValueChange={(v) => { setRewardType(v); setRewardValue(''); }}>
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Select reward type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage_discount">
                          <div className="flex items-center gap-2">
                            <Percent className="h-4 w-4 text-primary" />
                            Percentage Discount
                          </div>
                        </SelectItem>
                        <SelectItem value="fixed_discount">
                          <div className="flex items-center gap-2">
                            <DollarSign className="h-4 w-4 text-primary" />
                            Fixed Amount Off
                          </div>
                        </SelectItem>
                        <SelectItem value="free_item">
                          <div className="flex items-center gap-2">
                            <Package className="h-4 w-4 text-primary" />
                            Free Item
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Reward Value */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-primary" />
                      Reward Value
                    </Label>
                    {rewardType === 'percentage_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select percentage" />
                        </SelectTrigger>
                        <SelectContent>
                          {[10, 15, 20, 25, 30, 40, 50].map(p => (
                            <SelectItem key={p} value={p.toString()}>{p}% Off</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'fixed_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select amount" />
                        </SelectTrigger>
                        <SelectContent>
                          {['5', '7.50', '10', '15', '20', '25', '30', '50'].map(a => (
                            <SelectItem key={a} value={a}>R{a} Off</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'free_item' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select free item" />
                        </SelectTrigger>
                        <SelectContent>
                          {['Free Kota', 'Free Chips', 'Free Coke', 'Free Burger', 'Free Vetkoek', 'Free Meal'].map(item => (
                            <SelectItem key={item} value={item}>{item}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                    {!rewardType && (
                      <Input placeholder="Select reward type first" disabled className="h-12" />
                    )}
                  </div>
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-primary" />
                    Personal Message
                  </Label>
                  <Textarea
                    placeholder="E.g., Thank you for being a loyal customer! We appreciate your continued support and hope you enjoy this special reward."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  {/* Customer Email */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-primary" />
                      Customer Email
                    </Label>
                    <Input
                      type="email"
                      placeholder="customer@example.com"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      className="h-12"
                    />
                  </div>

                  {/* Store */}
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-primary" />
                      Redeemable at Store
                    </Label>
                    <Select value={selectedVendor} onValueChange={setSelectedVendor}>
                      <SelectTrigger className="h-12">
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

                {/* Expiry */}
                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-primary" />
                    Valid For
                  </Label>
                  <Select value={expiryDays} onValueChange={setExpiryDays}>
                    <SelectTrigger className="w-48 h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {[7, 14, 30, 60, 90].map(d => (
                        <SelectItem key={d} value={d.toString()}>{d} days</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button 
                  onClick={handleCreateReward} 
                  disabled={creating || !rewardType || !rewardValue || !description || !customerEmail || !selectedVendor}
                  className="w-full md:w-auto h-12 px-8 bg-gradient-to-r from-primary to-accent hover:opacity-90 shadow-lg shadow-primary/25"
                  size="lg"
                >
                  {creating ? (
                    <>
                      <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                      Creating Reward...
                    </>
                  ) : (
                    <>
                      <Send className="mr-2 h-5 w-5" />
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
                <CardTitle className="flex items-center gap-2">
                  <History className="h-5 w-5 text-primary" />
                  Reward History
                </CardTitle>
                <CardDescription>
                  Track all rewards created and their redemption status
                </CardDescription>
              </CardHeader>
              <CardContent>
                {rewards.length === 0 ? (
                  <div className="text-center py-12">
                    <Gift className="h-12 w-12 mx-auto text-muted-foreground/50" />
                    <h3 className="mt-4 text-lg font-medium">No rewards yet</h3>
                    <p className="text-muted-foreground">Create your first reward to get started</p>
                  </div>
                ) : (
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
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {getRewardIcon(reward.reward_type)}
                                <span className="font-medium">
                                  {getRewardTypeLabel(reward.reward_type, reward.reward_value)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="font-mono text-sm">{reward.customer_email}</TableCell>
                            <TableCell>{reward.vendors?.business_name}</TableCell>
                            <TableCell>{getStatusBadge(reward)}</TableCell>
                            <TableCell>{format(new Date(reward.expires_at), 'dd MMM yyyy')}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(reward.created_at), 'dd MMM yyyy')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Top Customers
                </CardTitle>
                <CardDescription>
                  Your most valuable customers based on order history. Click to select for reward.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {topCustomers.length === 0 ? (
                  <div className="text-center py-12">
                    <Users className="h-12 w-12 mx-auto text-muted-foreground/50" />
                    <h3 className="mt-4 text-lg font-medium">No customer data yet</h3>
                    <p className="text-muted-foreground">Completed orders will appear here</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Rank</TableHead>
                          <TableHead>Customer</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Orders</TableHead>
                          <TableHead>Total Spent</TableHead>
                          <TableHead>Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {topCustomers.map((customer, index) => (
                          <TableRow key={customer.user_id || customer.customer_name}>
                            <TableCell>
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${
                                index === 0 ? 'bg-yellow-500/20 text-yellow-500' :
                                index === 1 ? 'bg-gray-400/20 text-gray-400' :
                                index === 2 ? 'bg-amber-600/20 text-amber-600' :
                                'bg-muted text-muted-foreground'
                              }`}>
                                {index + 1}
                              </div>
                            </TableCell>
                            <TableCell className="font-medium">{customer.customer_name}</TableCell>
                            <TableCell className="font-mono text-sm">
                              {customer.email || <span className="text-muted-foreground italic">No email</span>}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{customer.order_count} orders</Badge>
                            </TableCell>
                            <TableCell className="font-bold text-primary">
                              R{customer.total_spent.toFixed(2)}
                            </TableCell>
                            <TableCell>
                              {customer.email && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => selectCustomerEmail(customer.email!)}
                                  className="gap-2"
                                >
                                  <Gift className="h-3 w-3" />
                                  Reward
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
