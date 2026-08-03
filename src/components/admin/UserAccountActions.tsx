import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { MoreHorizontal, ShieldOff, Ban, UserX, UserCheck, Mail, Trash2 } from 'lucide-react';
import { AccountActionsDialog, type AccountAction } from './AccountActionsDialog';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from 'sonner';

interface UserAccountActionsProps {
  userId: string;
  userName: string;
  userEmail: string;
  currentStatus?: string;
  onStatusChange: () => void;
}

export function UserAccountActions({
  userId,
  userName,
  userEmail,
  currentStatus = 'active',
  onStatusChange,
}: UserAccountActionsProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<AccountAction | null>(null);
  const [deleting, setDeleting] = useState(false);

  const handleAction = (action: AccountAction) => {
    setSelectedAction(action);
    setDialogOpen(true);
  };

  const handleConfirm = async (reason: string, suspendUntil?: Date) => {
    if (!selectedAction) return;

    const statusMap: Record<AccountAction, string> = {
      suspend: 'suspended',
      ban: 'banned',
      block: 'blocked',
      activate: 'active',
    };

    try {
      // Check if status record exists
      const { data: existing } = await supabase
        .from('user_account_status')
        .select('id')
        .eq('user_id', userId)
        .single();

      if (existing) {
        // Update existing record
        const { error } = await supabase
          .from('user_account_status')
          .update({
            status: statusMap[selectedAction] as any,
            reason: selectedAction === 'activate' ? null : reason,
            suspended_until: suspendUntil?.toISOString() || null,
            action_by: (await supabase.auth.getUser()).data.user?.id,
          })
          .eq('user_id', userId);

        if (error) throw error;
      } else {
        // Insert new record
        const { error } = await supabase
          .from('user_account_status')
          .insert({
            user_id: userId,
            status: statusMap[selectedAction] as any,
            reason: selectedAction === 'activate' ? null : reason,
            suspended_until: suspendUntil?.toISOString() || null,
            action_by: (await supabase.auth.getUser()).data.user?.id,
          });

        if (error) throw error;
      }

      toast.success(`Account ${statusMap[selectedAction]} successfully`);
      onStatusChange();
    } catch (error: any) {
      console.error('Error updating account status:', error);
      toast.error('Failed to update account status', { description: error.message });
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm(`Are you sure you want to permanently delete ${userName || userEmail}'s account? This cannot be undone.`)) {
      return;
    }

    setDeleting(true);
    try {
      const { error } = await supabase.functions.invoke('delete-user-account', {
        body: { userId },
      });

      if (error) throw error;

      toast.success('Account deleted successfully');
      onStatusChange();
    } catch (error: any) {
      console.error('Error deleting account:', error);
      toast.error('Failed to delete account', { description: error.message });
    } finally {
      setDeleting(false);
    }
  };

  const getStatusBadge = () => {
    switch (currentStatus) {
      case 'suspended':
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Suspended</Badge>;
      case 'banned':
        return <Badge variant="destructive">Banned</Badge>;
      case 'blocked':
        return <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">Blocked</Badge>;
      default:
        return <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">Active</Badge>;
    }
  };

  return (
    <>
      <div className="flex items-center gap-2">
        {getStatusBadge()}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">Open menu</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuLabel>Account Actions</DropdownMenuLabel>
            <DropdownMenuSeparator />
            
            {currentStatus !== 'active' && (
              <DropdownMenuItem onClick={() => handleAction('activate')} className="text-green-600">
                <UserCheck className="mr-2 h-4 w-4" />
                Activate Account
              </DropdownMenuItem>
            )}
            
            {currentStatus !== 'suspended' && (
              <DropdownMenuItem onClick={() => handleAction('suspend')} className="text-emerald-600">
                <ShieldOff className="mr-2 h-4 w-4" />
                Suspend Account
              </DropdownMenuItem>
            )}
            
            {currentStatus !== 'blocked' && (
              <DropdownMenuItem onClick={() => handleAction('block')} className="text-emerald-600">
                <UserX className="mr-2 h-4 w-4" />
                Block Account
              </DropdownMenuItem>
            )}
            
            {currentStatus !== 'banned' && (
              <DropdownMenuItem onClick={() => handleAction('ban')} className="text-destructive">
                <Ban className="mr-2 h-4 w-4" />
                Ban Account
              </DropdownMenuItem>
            )}
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem onClick={() => window.location.href = `mailto:${userEmail}`}>
              <Mail className="mr-2 h-4 w-4" />
              Send Email
            </DropdownMenuItem>
            
            <DropdownMenuSeparator />
            
            <DropdownMenuItem 
              onClick={handleDeleteAccount} 
              className="text-destructive focus:text-destructive"
              disabled={deleting}
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Account
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <AccountActionsDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        action={selectedAction}
        userName={userName}
        userEmail={userEmail}
        onConfirm={handleConfirm}
      />
    </>
  );
}
