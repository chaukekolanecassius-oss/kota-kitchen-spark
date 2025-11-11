import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, DollarSign, CheckCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/cloudClient";

interface DeliveryGroup {
  id: string;
  status: 'waiting' | 'active' | 'closed' | 'delivered';
  order_count: number;
  delivery_fee_per_person: number;
  countdown_started_at: string | null;
  countdown_ends_at: string | null;
  closed_at: string | null;
}

interface DeliveryGroupStatusProps {
  showForCustomer?: boolean;
}

const DeliveryGroupStatus: React.FC<DeliveryGroupStatusProps> = ({ showForCustomer = true }) => {
  const [group, setGroup] = useState<DeliveryGroup | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchActiveGroup();
    const channel = supabase
      .channel('delivery-groups-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'delivery_groups',
          filter: 'status=in.(waiting,active)'
        },
        () => {
          fetchActiveGroup();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    if (!group?.countdown_ends_at) {
      setTimeRemaining("");
      return;
    }

    // Update immediately
    const updateTimer = () => {
      const now = new Date().getTime();
      const end = new Date(group.countdown_ends_at!).getTime();
      const distance = end - now;

      if (distance < 0) {
        setTimeRemaining("Delivery closed!");
        closeExpiredGroups();
        return false;
      }

      const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((distance % (1000 * 60)) / 1000);
      setTimeRemaining(`${minutes}m ${seconds}s`);
      return true;
    };

    // Run immediately
    const shouldContinue = updateTimer();
    
    // Set up interval only if time remaining
    if (shouldContinue) {
      const interval = setInterval(() => {
        const shouldContinue = updateTimer();
        if (!shouldContinue) {
          clearInterval(interval);
        }
      }, 1000);

      return () => clearInterval(interval);
    }
  }, [group?.countdown_ends_at]);

  const fetchActiveGroup = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_groups')
        .select('*')
        .in('status', ['waiting', 'active'])
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

        if (error) throw error;
        setGroup(data as DeliveryGroup);
    } catch (error) {
      console.error('Error fetching delivery group:', error);
    } finally {
      setLoading(false);
    }
  };

  const closeExpiredGroups = async () => {
    try {
      await supabase.rpc('close_expired_delivery_groups');
      fetchActiveGroup();
    } catch (error) {
      console.error('Error closing expired groups:', error);
    }
  };

  if (loading) {
    return (
      <Card className="border-2 border-primary/20">
        <CardContent className="py-6">
          <p className="text-center text-muted-foreground">Loading delivery status...</p>
        </CardContent>
      </Card>
    );
  }

  if (!group) {
    return (
      <Card className="border-2 border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Delivery Group Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">
            Be the first to start a new delivery group! Minimum 3 orders needed.
          </p>
        </CardContent>
      </Card>
    );
  }

  const ordersNeeded = Math.max(0, 3 - group.order_count);
  const spotsRemaining = Math.max(0, 6 - group.order_count);
  
  const statusColor = {
    waiting: 'bg-yellow-500',
    active: 'bg-green-500',
    closed: 'bg-red-500',
    delivered: 'bg-blue-500'
  }[group.status];

  const statusText = {
    waiting: 'Waiting for More Orders',
    active: 'Active - Countdown Started!',
    closed: 'Closed - Ready for Delivery',
    delivered: 'Delivered'
  }[group.status];

  return (
    <Card className="border-2 border-primary/20 bg-gradient-to-br from-card to-card/50 shadow-lg">
      <CardHeader>
        <div className="flex items-center justify-between flex-wrap gap-2">
          <CardTitle className="flex items-center gap-2 text-base md:text-lg">
            <Users className="h-5 w-5" />
            Delivery Group Status
          </CardTitle>
          <Badge className={statusColor + " text-xs md:text-sm"}>{statusText}</Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Key Stats - Always Visible */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
          <div className="flex items-center gap-2 md:gap-3 p-3 bg-background/50 rounded-lg border border-primary/10">
            <Users className="h-6 w-6 md:h-8 md:w-8 text-primary flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs md:text-sm text-muted-foreground">Orders</p>
              <p className="text-xl md:text-2xl font-bold">{group.order_count} / 6</p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 p-3 bg-background/50 rounded-lg border border-green-500/20">
            <DollarSign className="h-6 w-6 md:h-8 md:w-8 text-green-500 flex-shrink-0" />
            <div className="min-w-0">
              <p className="text-xs md:text-sm text-muted-foreground">Fee Each</p>
              <p className="text-xl md:text-2xl font-bold">R{group.delivery_fee_per_person?.toFixed(2) || '16.67'}</p>
            </div>
          </div>

          {group.status === 'active' && (
            <div className="flex items-center gap-2 md:gap-3 p-3 bg-orange-500/10 rounded-lg border-2 border-orange-500/30 animate-pulse col-span-2 md:col-span-1">
              <Clock className="h-6 w-6 md:h-8 md:w-8 text-orange-500 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs md:text-sm text-muted-foreground">Time Left</p>
                <p className="text-xl md:text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {timeRemaining || 'Calculating...'}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-2">
          {group.status === 'waiting' && ordersNeeded > 0 && (
            <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-500">
              <Clock className="h-4 w-4" />
              <p className="text-sm font-medium">
                {ordersNeeded} more {ordersNeeded === 1 ? 'order' : 'orders'} needed to start delivery countdown
              </p>
            </div>
          )}

          {group.status === 'active' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-green-600 dark:text-green-500">
                <CheckCircle className="h-4 w-4" />
                <p className="text-sm font-medium">
                  Delivery confirmed! 15-minute countdown active.
                </p>
              </div>
              {spotsRemaining > 0 && (
                <p className="text-sm text-muted-foreground">
                  {spotsRemaining} {spotsRemaining === 1 ? 'spot' : 'spots'} still available. Join now for lower fees!
                </p>
              )}
            </div>
          )}

          {group.status === 'closed' && (
            <div className="flex items-center gap-2 text-red-600 dark:text-red-500">
              <CheckCircle className="h-4 w-4" />
              <p className="text-sm font-medium">
                Group closed with {group.order_count} orders. Delivery fee: R{group.delivery_fee_per_person?.toFixed(2)} each.
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default DeliveryGroupStatus;
