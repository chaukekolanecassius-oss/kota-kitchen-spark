import React, { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Users, DollarSign, Package, Trash2, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/cloudClient";
import { toast } from "sonner";

interface DeliveryGroup {
  id: string;
  status: 'waiting' | 'active' | 'closed' | 'delivered';
  order_count: number;
  delivery_fee_per_person: number;
  countdown_started_at: string | null;
  countdown_ends_at: string | null;
  closed_at: string | null;
  created_at: string;
}

const AdminDeliveryGroups: React.FC = () => {
  const [groups, setGroups] = useState<DeliveryGroup[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date().getTime());
  const [resetting, setResetting] = useState(false);
  const [deletingGroups, setDeletingGroups] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchGroups();
    
    const channel = supabase
      .channel('admin-delivery-groups')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'delivery_groups'
        },
        () => {
          fetchGroups();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Update timer every second for active groups
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date().getTime());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const fetchGroups = async () => {
    try {
      const { data, error } = await supabase
        .from('delivery_groups')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;
      setGroups((data || []) as DeliveryGroup[]);
    } catch (error) {
      console.error('Error fetching delivery groups:', error);
      toast.error('Failed to load delivery groups');
    } finally {
      setLoading(false);
    }
  };

  const markAsDelivered = async (groupId: string) => {
    try {
      const { error } = await supabase
        .from('delivery_groups')
        .update({ status: 'delivered' })
        .eq('id', groupId);

      if (error) throw error;
      toast.success('Group marked as delivered');
      fetchGroups();
    } catch (error) {
      console.error('Error updating group:', error);
      toast.error('Failed to update group status');
    }
  };

  const resetGroups = async () => {
    if (!confirm('Are you sure you want to reset all delivery groups? This will clear all waiting/active/closed groups and remove group assignments from pending orders.')) {
      return;
    }

    try {
      setResetting(true);
      const { error } = await supabase.rpc('reset_delivery_groups');

      if (error) throw error;
      toast.success('All delivery groups have been reset');
      fetchGroups();
    } catch (error) {
      console.error('Error resetting groups:', error);
      toast.error('Failed to reset delivery groups');
    } finally {
      setResetting(false);
    }
  };

  const deleteGroup = async (groupId: string) => {
    if (!confirm('Are you sure you want to delete this delivery group? All orders in this group will have their delivery_group_id removed.')) {
      return;
    }

    try {
      setDeletingGroups(prev => new Set(prev).add(groupId));

      // First, remove delivery_group_id from all orders in this group
      const { error: ordersError } = await supabase
        .from('orders')
        .update({ delivery_group_id: null })
        .eq('delivery_group_id', groupId);

      if (ordersError) throw ordersError;

      // Then delete the group
      const { error: groupError } = await supabase
        .from('delivery_groups')
        .delete()
        .eq('id', groupId);

      if (groupError) throw groupError;

      toast.success('Delivery group deleted successfully');
      fetchGroups();
    } catch (error) {
      console.error('Error deleting group:', error);
      toast.error('Failed to delete delivery group');
    } finally {
      setDeletingGroups(prev => {
        const newSet = new Set(prev);
        newSet.delete(groupId);
        return newSet;
      });
    }
  };

  const getTimeRemaining = (endsAt: string | null) => {
    if (!endsAt) return null;
    
    const end = new Date(endsAt).getTime();
    const distance = end - currentTime;

    if (distance < 0) return "Expired";

    const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((distance % (1000 * 60)) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const statusColor = (status: string) => ({
    waiting: 'bg-yellow-500',
    active: 'bg-green-500',
    closed: 'bg-red-500',
    delivered: 'bg-blue-500'
  }[status] || 'bg-gray-500');

  if (loading) {
    return (
      <Card>
        <CardContent className="py-6">
          <p className="text-center text-muted-foreground">Loading delivery groups...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              Delivery Groups Management
            </CardTitle>
            <Button
              onClick={resetGroups}
              disabled={resetting || groups.filter(g => g.status !== 'delivered').length === 0}
              variant="destructive"
              size="sm"
            >
              {resetting ? 'Resetting...' : 'Reset All Groups'}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-4 bg-yellow-500/10 rounded-lg">
              <p className="text-2xl font-bold">{groups.filter(g => g.status === 'waiting').length}</p>
              <p className="text-sm text-muted-foreground">Waiting</p>
            </div>
            <div className="text-center p-4 bg-green-500/10 rounded-lg">
              <p className="text-2xl font-bold">{groups.filter(g => g.status === 'active').length}</p>
              <p className="text-sm text-muted-foreground">Active</p>
            </div>
            <div className="text-center p-4 bg-red-500/10 rounded-lg">
              <p className="text-2xl font-bold">{groups.filter(g => g.status === 'closed').length}</p>
              <p className="text-sm text-muted-foreground">Ready</p>
            </div>
            <div className="text-center p-4 bg-blue-500/10 rounded-lg">
              <p className="text-2xl font-bold">{groups.filter(g => g.status === 'delivered').length}</p>
              <p className="text-sm text-muted-foreground">Delivered</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {groups.length === 0 ? (
        <Card>
          <CardContent className="py-6">
            <p className="text-center text-muted-foreground">No delivery groups yet</p>
          </CardContent>
        </Card>
      ) : (
        groups.map((group) => (
          <Card key={group.id} className="border-2">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">Group #{group.id.slice(0, 8)}</CardTitle>
                <Badge className={statusColor(group.status)}>
                  {group.status.toUpperCase()}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  <div>
                    <p className="text-sm text-muted-foreground">Orders</p>
                    <p className="font-bold">{group.order_count} / 6</p>
                  </div>
                </div>

                {group.delivery_fee_per_person && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-green-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Fee per Person</p>
                      <p className="font-bold">R{group.delivery_fee_per_person.toFixed(2)}</p>
                    </div>
                  </div>
                )}

                {group.status === 'active' && group.countdown_ends_at && (
                  <div className="flex items-center gap-2">
                    <Clock className="h-5 w-5 text-orange-500" />
                    <div>
                      <p className="text-sm text-muted-foreground">Time Remaining</p>
                      <p className="font-bold">{getTimeRemaining(group.countdown_ends_at)}</p>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center pt-4 border-t">
                <p className="text-sm text-muted-foreground">
                  Created: {new Date(group.created_at).toLocaleString()}
                </p>
                <div className="flex gap-2">
                  {group.status === 'closed' && (
                    <Button 
                      onClick={() => markAsDelivered(group.id)}
                      size="sm"
                      variant="default"
                      disabled={deletingGroups.has(group.id)}
                    >
                      Mark as Delivered
                    </Button>
                  )}
                  <Button
                    onClick={() => deleteGroup(group.id)}
                    size="sm"
                    variant="destructive"
                    disabled={deletingGroups.has(group.id)}
                  >
                    {deletingGroups.has(group.id) ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
};

export default AdminDeliveryGroups;
