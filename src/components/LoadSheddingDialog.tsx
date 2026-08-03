import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Loader2, Plus, Trash2, Zap, AlertTriangle, Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';

interface LoadSheddingSchedule {
  id: string;
  vendor_id: string;
  start_datetime: string;
  end_datetime: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

interface LoadSheddingDialogProps {
  isOpen: boolean;
  onClose: () => void;
  vendorId: string;
  vendorName: string;
  onSuccess?: () => void;
}

export function LoadSheddingDialog({
  isOpen,
  onClose,
  vendorId,
  vendorName,
  onSuccess,
}: LoadSheddingDialogProps) {
  const [schedules, setSchedules] = useState<LoadSheddingSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  
  // Form state for new schedule
  const [startDate, setStartDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endDate, setEndDate] = useState('');
  const [endTime, setEndTime] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (isOpen && vendorId) {
      fetchSchedules();
    }
  }, [isOpen, vendorId]);

  const fetchSchedules = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('load_shedding_schedules')
        .select('*')
        .eq('vendor_id', vendorId)
        .order('start_datetime', { ascending: true });

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
      console.error('Error fetching schedules:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!startDate || !startTime || !endDate || !endTime) {
      return;
    }

    const startDatetime = new Date(`${startDate}T${startTime}`);
    const endDatetime = new Date(`${endDate}T${endTime}`);

    if (endDatetime <= startDatetime) {
      alert('End time must be after start time');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('load_shedding_schedules')
        .insert({
          vendor_id: vendorId,
          start_datetime: startDatetime.toISOString(),
          end_datetime: endDatetime.toISOString(),
          notes: notes.trim() || null,
          is_active: true,
        });

      if (error) throw error;

      // Reset form
      setStartDate('');
      setStartTime('');
      setEndDate('');
      setEndTime('');
      setNotes('');
      
      fetchSchedules();
      onSuccess?.();
    } catch (error) {
      console.error('Error creating schedule:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteSchedule = async (scheduleId: string) => {
    setDeletingId(scheduleId);
    try {
      const { error } = await supabase
        .from('load_shedding_schedules')
        .delete()
        .eq('id', scheduleId);

      if (error) throw error;
      
      fetchSchedules();
      onSuccess?.();
    } catch (error) {
      console.error('Error deleting schedule:', error);
    } finally {
      setDeletingId(null);
    }
  };

  const getScheduleStatus = (schedule: LoadSheddingSchedule) => {
    const now = new Date();
    const start = new Date(schedule.start_datetime);
    const end = new Date(schedule.end_datetime);

    if (now < start) {
      return { label: 'Upcoming', variant: 'secondary' as const };
    } else if (now >= start && now <= end) {
      return { label: 'Active', variant: 'destructive' as const };
    } else {
      return { label: 'Ended', variant: 'outline' as const };
    }
  };

  // Set min date to today for scheduling
  const today = new Date().toISOString().split('T')[0];

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-emerald-500" />
            Load Shedding Schedule - {vendorName}
          </DialogTitle>
          <DialogDescription>
            Schedule load shedding times. The store will automatically be set to not operating during these periods.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Add New Schedule Form */}
          <form onSubmit={handleSubmit} className="space-y-4 p-4 border rounded-lg bg-muted/50">
            <h3 className="font-semibold flex items-center gap-2">
              <Plus className="h-4 w-4" />
              Add New Schedule
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  Start Date
                </Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  min={today}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  Start Time
                </Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  End Date
                </Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  min={startDate || today}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label className="flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  End Time
                </Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Notes (optional)</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Stage 4 load shedding in the area"
                rows={2}
              />
            </div>
            
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Adding Schedule...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Load Shedding Schedule
                </>
              )}
            </Button>
          </form>

          {/* Existing Schedules */}
          <div className="space-y-3">
            <h3 className="font-semibold">Scheduled Load Shedding</h3>
            
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : schedules.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Zap className="h-12 w-12 mx-auto mb-2 opacity-50" />
                <p>No load shedding schedules set</p>
              </div>
            ) : (
              <div className="space-y-2">
                {schedules.map((schedule) => {
                  const status = getScheduleStatus(schedule);
                  return (
                    <div
                      key={schedule.id}
                      className={`p-4 border rounded-lg ${
                        status.label === 'Active' ? 'border-destructive bg-destructive/5' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <Badge variant={status.variant}>
                              {status.label === 'Active' && <AlertTriangle className="h-3 w-3 mr-1" />}
                              {status.label}
                            </Badge>
                            {schedule.notes && (
                              <span className="text-sm text-muted-foreground">
                                {schedule.notes}
                              </span>
                            )}
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">Start:</span>{' '}
                            {format(new Date(schedule.start_datetime), 'PPP p')}
                          </div>
                          <div className="text-sm">
                            <span className="font-medium">End:</span>{' '}
                            {format(new Date(schedule.end_datetime), 'PPP p')}
                          </div>
                        </div>
                        
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive hover:text-destructive"
                              disabled={deletingId === schedule.id}
                            >
                              {deletingId === schedule.id ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <Trash2 className="h-4 w-4" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Schedule</AlertDialogTitle>
                              <AlertDialogDescription>
                                Are you sure you want to delete this load shedding schedule?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => deleteSchedule(schedule.id)}>
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
