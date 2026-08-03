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
const DeliveryGroupStatus: React.FC<DeliveryGroupStatusProps> = ({
  showForCustomer = true
}) => {
  const [group, setGroup] = useState<DeliveryGroup | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<string>("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    fetchActiveGroup();
    const channel = supabase.channel('delivery-groups-changes').on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'delivery_groups',
      filter: 'status=in.(waiting,active)'
    }, () => {
      fetchActiveGroup();
    }).subscribe();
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
      const minutes = Math.floor(distance % (1000 * 60 * 60) / (1000 * 60));
      const seconds = Math.floor(distance % (1000 * 60) / 1000);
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
      const {
        data,
        error
      } = await supabase.from('delivery_groups').select('*').in('status', ['waiting', 'active']).order('created_at', {
        ascending: true
      }).limit(1).maybeSingle();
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
    return <Card className="border-2 border-primary/20">
        <CardContent className="py-6">
          <p className="text-center text-muted-foreground">Loading delivery status...</p>
        </CardContent>
      </Card>;
  }
  if (!group) {
    return <Card className="border-2 border-primary/20">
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
      </Card>;
  }
  const ordersNeeded = Math.max(0, 3 - group.order_count);
  const spotsRemaining = Math.max(0, 6 - group.order_count);
  const statusColor = {
    waiting: 'bg-emerald-500',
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
  return <Card className="border-2 border-primary/20 bg-gradient-to-br from-card to-card/50 shadow-lg">
      
      
    </Card>;
};
export default DeliveryGroupStatus;