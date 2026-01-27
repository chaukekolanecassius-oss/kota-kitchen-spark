import { useState, useEffect } from 'react';
import { Gift, Clock, MapPin, Copy, Check, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/cloudClient';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

interface Reward {
  id: string;
  reward_type: 'percentage_discount' | 'fixed_discount' | 'free_item';
  reward_value: string;
  description: string;
  expires_at: string;
  vendor_id: string;
  vendor_name?: string;
  code_prefix?: string;
}

export const UserRewardsBanner = () => {
  const { user, profile } = useAuth();
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [loading, setLoading] = useState(true);
  const [dismissedRewards, setDismissedRewards] = useState<string[]>([]);

  useEffect(() => {
    const fetchRewards = async () => {
      if (!user) {
        setLoading(false);
        return;
      }

      // Wait a bit for profile to load if user exists but profile doesn't
      if (!profile?.email) {
        // Try to get email from user object directly
        const userEmail = user.email;
        if (!userEmail) {
          setLoading(false);
          return;
        }
      }

      const customerEmail = (profile?.email || user.email || '').toLowerCase();
      
      if (!customerEmail) {
        setLoading(false);
        return;
      }

      try {
        console.log('Fetching rewards for email:', customerEmail);
        
        // Fetch active rewards for this user's email with joined data
        const { data: rewardsData, error: rewardsError } = await supabase
          .from('rewards')
          .select(`
            id,
            reward_type,
            reward_value,
            description,
            expires_at,
            vendor_id,
            customer_email
          `)
          .ilike('customer_email', customerEmail)
          .gt('expires_at', new Date().toISOString())
          .order('expires_at', { ascending: true });

        console.log('Rewards query result:', { rewardsData, rewardsError });

        if (rewardsError) {
          console.error('Rewards query error:', rewardsError);
          throw rewardsError;
        }

        if (!rewardsData || rewardsData.length === 0) {
          console.log('No rewards found for this user');
          setRewards([]);
          setLoading(false);
          return;
        }

        // Check which rewards have active (not used/expired) codes
        const rewardIds = rewardsData.map(r => r.id);
        const { data: codesData, error: codesError } = await supabase
          .from('reward_codes')
          .select('reward_id, code_prefix, status')
          .in('reward_id', rewardIds)
          .eq('status', 'active');

        console.log('Reward codes query result:', { codesData, codesError });

        if (codesError) {
          console.error('Reward codes query error:', codesError);
          throw codesError;
        }

        // Filter to only rewards with active codes
        const activeRewardIds = new Set(codesData?.map(c => c.reward_id) || []);
        const activeRewards = rewardsData.filter(r => activeRewardIds.has(r.id));

        console.log('Active rewards:', activeRewards);

        // Get vendor names
        const vendorIds = [...new Set(activeRewards.map(r => r.vendor_id))];
        
        if (vendorIds.length === 0) {
          setRewards([]);
          setLoading(false);
          return;
        }

        const { data: vendorsData } = await supabase
          .from('vendors')
          .select('id, business_name')
          .in('id', vendorIds);

        const vendorMap = new Map(vendorsData?.map(v => [v.id, v.business_name]) || []);
        const codeMap = new Map(codesData?.map(c => [c.reward_id, c.code_prefix]) || []);

        const rewardsWithVendors = activeRewards.map(r => ({
          ...r,
          vendor_name: vendorMap.get(r.vendor_id) || 'Unknown Store',
          code_prefix: codeMap.get(r.id) || undefined,
        }));

        console.log('Final rewards with vendors:', rewardsWithVendors);
        setRewards(rewardsWithVendors);
      } catch (error) {
        console.error('Error fetching rewards:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchRewards();

    // Load dismissed rewards from localStorage
    const dismissed = localStorage.getItem('dismissedRewards');
    if (dismissed) {
      setDismissedRewards(JSON.parse(dismissed));
    }
  }, [user, profile?.email]);

  const getTimeRemaining = (expiresAt: string) => {
    const now = new Date();
    const expiry = new Date(expiresAt);
    const diff = expiry.getTime() - now.getTime();
    
    if (diff <= 0) return 'Expired';
    
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    
    if (days > 0) return `${days} day${days > 1 ? 's' : ''} left`;
    if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} left`;
    return 'Expires soon';
  };

  const getRewardLabel = (reward: Reward) => {
    switch (reward.reward_type) {
      case 'percentage_discount':
        return `${reward.reward_value}% OFF`;
      case 'fixed_discount':
        return `R${reward.reward_value} OFF`;
      case 'free_item':
        return reward.reward_value;
      default:
        return reward.reward_value;
    }
  };

  const dismissReward = (rewardId: string) => {
    const updated = [...dismissedRewards, rewardId];
    setDismissedRewards(updated);
    localStorage.setItem('dismissedRewards', JSON.stringify(updated));
  };

  // Filter out dismissed rewards
  const visibleRewards = rewards.filter(r => !dismissedRewards.includes(r.id));

  if (loading || visibleRewards.length === 0) return null;

  return (
    <div className="space-y-3">
      {visibleRewards.map((reward) => (
        <Card key={reward.id} className="border-2 border-amber-400/50 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 overflow-hidden relative">
          {/* Dismiss button */}
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-2 right-2 h-6 w-6 text-muted-foreground hover:text-foreground z-10"
            onClick={() => dismissReward(reward.id)}
          >
            <X className="h-4 w-4" />
          </Button>
          
          <CardContent className="p-4">
            <div className="flex items-start gap-4">
              {/* Reward Icon */}
              <div className="flex-shrink-0 w-12 h-12 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center shadow-lg">
                <Gift className="h-6 w-6 text-white" />
              </div>
              
              {/* Reward Details */}
              <div className="flex-1 min-w-0 pr-6">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-sm px-2 py-0.5">
                    {getRewardLabel(reward)}
                  </Badge>
                  <Badge variant="outline" className="text-xs border-amber-400 text-amber-700 dark:text-amber-300">
                    <Clock className="h-3 w-3 mr-1" />
                    {getTimeRemaining(reward.expires_at)}
                  </Badge>
                </div>
                
                <p className="text-sm font-medium text-foreground mb-1">
                  {reward.description}
                </p>
                
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" />
                  <span>Redeem at: <strong className="text-foreground">{reward.vendor_name}</strong></span>
                </div>
                
                {reward.code_prefix && (
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">Code starts with:</span>
                    <code className="text-xs font-mono bg-black/10 dark:bg-white/10 px-2 py-0.5 rounded">
                      {reward.code_prefix}...
                    </code>
                  </div>
                )}
                
                <p className="text-xs text-amber-600 dark:text-amber-400 mt-2 font-medium">
                  📧 Check your email for the full reward code!
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
