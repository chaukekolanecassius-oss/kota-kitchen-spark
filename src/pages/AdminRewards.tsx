import { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { getFunctionErrorMessage } from '@/lib/functionError';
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
  Sparkles,
  ArrowLeft,
  Mail,
  Store,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
  Crown
} from 'lucide-react';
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
      if (!session) {
        toast.error('Your session expired. Please sign in again.');
        return;
      }
      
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
        const msg = await getFunctionErrorMessage(response.error, 'Failed to create reward');
        throw new Error(msg);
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
        return (
          <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Active
          </Badge>
        );
      case 'used':
        return (
          <Badge variant="secondary" className="bg-muted">
            <Clock className="w-3 h-3 mr-1" />
            Used
          </Badge>
        );
      case 'expired':
        return (
          <Badge variant="destructive" className="bg-destructive/10 text-destructive border-0">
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
        return `${value}% Off`;
      case 'fixed_discount':
        return `R${value} Off`;
      case 'free_item':
        return value;
      default:
        return value;
    }
  };

  // Stats
  const activeRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'active').length;
  const usedRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'used').length;
  const expiredRewards = rewards.filter(r => r.reward_codes?.[0]?.status === 'expired').length;

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-muted/50 to-background">
        <div className="text-center space-y-4">
          <div className="relative">
            <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin mx-auto"></div>
            <Gift className="h-6 w-6 text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-muted-foreground">Loading rewards dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background">
      <div className="container mx-auto px-4 py-8 md:py-10">
        
        {/* Back Button */}
        <Link 
          to="/" 
          className="inline-flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-6"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start gap-4 mb-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-primary/20 to-accent/20 blur-xl rounded-full"></div>
              <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg">
                <Gift className="h-7 w-7 text-white" />
              </div>
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold bg-gradient-to-r from-primary via-accent to-primary bg-clip-text text-transparent">
                Loyalty Rewards
              </h1>
              <p className="text-muted-foreground mt-1">
                Reward your loyal customers and drive repeat business
              </p>
            </div>
          </div>
          
          {/* Stats Cards */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <Card className="border-0 shadow-sm bg-gradient-to-br from-emerald-50 to-emerald-100/50 dark:from-emerald-950/30 dark:to-emerald-900/20">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">{activeRewards}</p>
                <p className="text-sm text-emerald-700 dark:text-emerald-300">Active</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-muted to-muted/50">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-muted-foreground">{usedRewards}</p>
                <p className="text-sm text-muted-foreground">Redeemed</p>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm bg-gradient-to-br from-destructive/10 to-destructive/5">
              <CardContent className="p-4 text-center">
                <p className="text-3xl font-bold text-destructive/80">{expiredRewards}</p>
                <p className="text-sm text-destructive/70">Expired</p>
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="create" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 h-12 p-1">
            <TabsTrigger value="create" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Create</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <History className="h-4 w-4" />
              <span className="hidden sm:inline">History</span>
            </TabsTrigger>
            <TabsTrigger value="customers" className="flex items-center gap-2 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
              <Crown className="h-4 w-4" />
              <span className="hidden sm:inline">Top Customers</span>
            </TabsTrigger>
          </TabsList>

          {/* Create Reward Tab */}
          <TabsContent value="create">
            <Card className="border shadow-sm">
              <CardHeader className="border-b bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                    <Award className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">Create New Reward</CardTitle>
                    <CardDescription>
                      Generate a unique code and send it to a loyal customer
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-6">
                {/* Reward Type & Value */}
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Gift className="h-4 w-4 text-muted-foreground" />
                      Reward Type
                    </Label>
                    <Select value={rewardType} onValueChange={(v) => { setRewardType(v); setRewardValue(''); }}>
                      <SelectTrigger className="h-12">
                        <SelectValue placeholder="Choose reward type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="percentage_discount">
                          <span className="flex items-center gap-2">
                            <span>💯</span> Percentage Discount
                          </span>
                        </SelectItem>
                        <SelectItem value="fixed_discount">
                          <span className="flex items-center gap-2">
                            <span>💵</span> Fixed Amount Off
                          </span>
                        </SelectItem>
                        <SelectItem value="free_item">
                          <span className="flex items-center gap-2">
                            <span>🎁</span> Free Item
                          </span>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                      Reward Value
                    </Label>
                    {rewardType === 'percentage_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select discount %" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="10">10% Off</SelectItem>
                          <SelectItem value="15">15% Off</SelectItem>
                          <SelectItem value="20">20% Off</SelectItem>
                          <SelectItem value="25">25% Off</SelectItem>
                          <SelectItem value="30">30% Off</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'fixed_discount' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select amount" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="5">R5 Off</SelectItem>
                          <SelectItem value="7.50">R7.50 Off</SelectItem>
                          <SelectItem value="10">R10 Off</SelectItem>
                          <SelectItem value="15">R15 Off</SelectItem>
                          <SelectItem value="20">R20 Off</SelectItem>
                          <SelectItem value="25">R25 Off</SelectItem>
                          <SelectItem value="30">R30 Off</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                    {rewardType === 'free_item' && (
                      <Select value={rewardValue} onValueChange={setRewardValue}>
                        <SelectTrigger className="h-12">
                          <SelectValue placeholder="Select free item" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Free Kota">🍔 Free Kota</SelectItem>
                          <SelectItem value="Free Chips">🍟 Free Chips</SelectItem>
                          <SelectItem value="Free Coke">🥤 Free Coke</SelectItem>
                          <SelectItem value="Free Burger">🍔 Free Burger</SelectItem>
                          <SelectItem value="Free Vetkoek">🥧 Free Vetkoek</SelectItem>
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
                    <span className="text-muted-foreground">📝</span>
                    Personal Message
                  </Label>
                  <Textarea
                    placeholder="E.g., Thank you for being a loyal customer! Enjoy this special discount on your next order."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="resize-none"
                  />
                </div>

                {/* Customer & Store */}
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-muted-foreground" />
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

                  <div className="space-y-2">
                    <Label className="flex items-center gap-2">
                      <Store className="h-4 w-4 text-muted-foreground" />
                      Redeemable At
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
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    Valid For
                  </Label>
                  <Select value={expiryDays} onValueChange={setExpiryDays}>
                    <SelectTrigger className="w-full sm:w-48 h-12">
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
                  className="w-full sm:w-auto h-12 px-8 bg-gradient-to-r from-primary to-accent hover:from-primary/90 hover:to-accent/90"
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
            <Card className="border shadow-sm">
              <CardHeader className="border-b bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                    <History className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <div>
                    <CardTitle>Reward History</CardTitle>
                    <CardDescription>
                      Track all rewards you've created
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {rewards.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="font-semibold">Reward</TableHead>
                          <TableHead className="font-semibold">Customer</TableHead>
                          <TableHead className="font-semibold">Store</TableHead>
                          <TableHead className="font-semibold">Status</TableHead>
                          <TableHead className="font-semibold">Expires</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {rewards.map((reward) => (
                          <TableRow key={reward.id} className="hover:bg-muted/30">
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                                  <Gift className="h-4 w-4 text-primary" />
                                </div>
                                <span className="font-medium">
                                  {getRewardTypeLabel(reward.reward_type, reward.reward_value)}
                                </span>
                              </div>
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {reward.customer_email}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {reward.vendors?.business_name}
                            </TableCell>
                            <TableCell>{getStatusBadge(reward)}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {format(new Date(reward.expires_at), 'dd MMM yyyy')}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                      <Gift className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground font-medium">No rewards created yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Create your first reward to see it here</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Top Customers Tab */}
          <TabsContent value="customers">
            <Card className="border shadow-sm">
              <CardHeader className="border-b bg-muted/30">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-500 flex items-center justify-center">
                    <Crown className="h-5 w-5 text-white" />
                  </div>
                  <div>
                    <CardTitle>Top Customers</CardTitle>
                    <CardDescription>
                      Your most valuable customers by total spending
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {topCustomers.length > 0 ? (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/30">
                          <TableHead className="font-semibold w-16">Rank</TableHead>
                          <TableHead className="font-semibold">Customer</TableHead>
                          <TableHead className="font-semibold">Email</TableHead>
                          <TableHead className="font-semibold text-right">Spent</TableHead>
                          <TableHead className="font-semibold text-center">Orders</TableHead>
                          <TableHead className="font-semibold">Action</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {topCustomers.map((customer, index) => (
                          <TableRow key={customer.user_id || customer.customer_name} className="hover:bg-muted/30">
                            <TableCell>
                              {index < 3 ? (
                                <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                                  index === 0 ? 'bg-gradient-to-br from-emerald-300 to-emerald-500 text-emerald-900' :
                                  index === 1 ? 'bg-gradient-to-br from-slate-300 to-slate-400 text-slate-800' :
                                  'bg-gradient-to-br from-emerald-300 to-emerald-500 text-emerald-900'
                                }`}>
                                  {index + 1}
                                </div>
                              ) : (
                                <Badge variant="secondary" className="w-8 justify-center">
                                  {index + 1}
                                </Badge>
                              )}
                            </TableCell>
                            <TableCell className="font-medium">
                              {customer.customer_name}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-sm">
                              {customer.email || <span className="italic">No email</span>}
                            </TableCell>
                            <TableCell className="text-right font-semibold text-primary">
                              R{customer.total_spent.toFixed(2)}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="secondary">{customer.order_count}</Badge>
                            </TableCell>
                            <TableCell>
                              {customer.email && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    setCustomerEmail(customer.email!);
                                    const createTab = document.querySelector('[value="create"]') as HTMLButtonElement;
                                    if (createTab) createTab.click();
                                  }}
                                  className="h-8"
                                >
                                  <Gift className="h-3.5 w-3.5 mr-1.5" />
                                  Reward
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                ) : (
                  <div className="text-center py-16">
                    <div className="w-16 h-16 rounded-full bg-muted mx-auto mb-4 flex items-center justify-center">
                      <Users className="h-8 w-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground font-medium">No customer data yet</p>
                    <p className="text-sm text-muted-foreground mt-1">Customer rankings will appear after orders are completed</p>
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