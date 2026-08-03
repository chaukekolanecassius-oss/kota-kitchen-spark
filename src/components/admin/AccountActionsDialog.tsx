import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { format } from 'date-fns';
import { CalendarIcon, Loader2, Ban, Shield, ShieldOff, UserX, UserCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AccountAction = 'suspend' | 'ban' | 'block' | 'activate';

interface AccountActionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  action: AccountAction | null;
  userName: string;
  userEmail: string;
  onConfirm: (reason: string, suspendUntil?: Date) => Promise<void>;
}

const actionConfig = {
  suspend: {
    title: 'Suspend Account',
    description: 'Temporarily suspend this user\'s account. They will not be able to access the app until the suspension ends.',
    icon: ShieldOff,
    color: 'text-emerald-500',
    buttonColor: 'bg-emerald-500 hover:bg-emerald-600',
    requiresDate: true,
  },
  ban: {
    title: 'Ban Account',
    description: 'Permanently ban this user from the platform. This action can be reversed by an admin.',
    icon: Ban,
    color: 'text-destructive',
    buttonColor: 'bg-destructive hover:bg-destructive/90',
    requiresDate: false,
  },
  block: {
    title: 'Block Account',
    description: 'Block this user from accessing certain features. They can still view content but cannot interact.',
    icon: UserX,
    color: 'text-emerald-500',
    buttonColor: 'bg-emerald-500 hover:bg-emerald-600',
    requiresDate: false,
  },
  activate: {
    title: 'Activate Account',
    description: 'Remove all restrictions and restore full access to this user\'s account.',
    icon: UserCheck,
    color: 'text-green-500',
    buttonColor: 'bg-green-500 hover:bg-green-600',
    requiresDate: false,
  },
};

export function AccountActionsDialog({
  open,
  onOpenChange,
  action,
  userName,
  userEmail,
  onConfirm,
}: AccountActionsDialogProps) {
  const [reason, setReason] = useState('');
  const [suspendUntil, setSuspendUntil] = useState<Date>();
  const [loading, setLoading] = useState(false);

  if (!action) return null;

  const config = actionConfig[action];
  const Icon = config.icon;

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await onConfirm(reason, suspendUntil);
      setReason('');
      setSuspendUntil(undefined);
      onOpenChange(false);
    } finally {
      setLoading(false);
    }
  };

  const isValid = action === 'activate' || (reason.trim().length > 0 && (!config.requiresDate || suspendUntil));

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className={cn('h-5 w-5', config.color)} />
            {config.title}
          </DialogTitle>
          <DialogDescription>{config.description}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="rounded-lg bg-muted p-3">
            <p className="font-medium">{userName || 'No name provided'}</p>
            <p className="text-sm text-muted-foreground">{userEmail}</p>
          </div>

          {action !== 'activate' && (
            <div className="space-y-2">
              <Label htmlFor="reason">Reason *</Label>
              <Textarea
                id="reason"
                placeholder="Enter the reason for this action..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="min-h-[100px]"
              />
            </div>
          )}

          {config.requiresDate && (
            <div className="space-y-2">
              <Label>Suspend Until *</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className={cn(
                      'w-full justify-start text-left font-normal',
                      !suspendUntil && 'text-muted-foreground'
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {suspendUntil ? format(suspendUntil, 'PPP') : 'Pick a date'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={suspendUntil}
                    onSelect={setSuspendUntil}
                    disabled={(date) => date < new Date()}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
            Cancel
          </Button>
          <Button
            className={cn('text-white', config.buttonColor)}
            onClick={handleConfirm}
            disabled={!isValid || loading}
          >
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Confirm {config.title.split(' ')[0]}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
