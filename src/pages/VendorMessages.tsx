import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { MessageSquare, Mail, Phone, Clock, Send, Loader2, CheckCircle, User, Reply, Store } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface ContactMessage {
  id: string;
  vendor_id: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  message: string;
  is_read: boolean;
  reply_message: string | null;
  replied_at: string | null;
  replied_by: string | null;
  created_at: string;
}

interface Vendor {
  id: string;
  business_name: string;
}

const VendorMessages = () => {
  const { user, loading: authLoading, isVendorOwner, vendorIds } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [vendors, setVendors] = useState<Record<string, Vendor>>({});
  const [loading, setLoading] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<ContactMessage | null>(null);
  const [replyDialogOpen, setReplyDialogOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
      return;
    }

    if (!authLoading && user && !isVendorOwner) {
      toast.error('You must be a store owner to access this page');
      navigate('/');
      return;
    }

    if (isVendorOwner && vendorIds && vendorIds.length > 0) {
      fetchMessages();
    }
  }, [user, authLoading, isVendorOwner, vendorIds, navigate]);

  const fetchMessages = async () => {
    if (!vendorIds || vendorIds.length === 0) return;

    try {
      // Fetch vendor details
      const { data: vendorData } = await supabase
        .from('vendors')
        .select('id, business_name')
        .in('id', vendorIds);

      const vendorMap: Record<string, Vendor> = {};
      vendorData?.forEach(v => {
        vendorMap[v.id] = v;
      });
      setVendors(vendorMap);

      // Fetch messages for all owned vendors
      const { data, error } = await supabase
        .from('contact_messages')
        .select('*')
        .in('vendor_id', vendorIds)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setMessages(data || []);
    } catch (error: any) {
      console.error('Error fetching messages:', error);
      toast.error('Failed to load messages');
    } finally {
      setLoading(false);
    }
  };

  const openReplyDialog = (message: ContactMessage) => {
    setSelectedMessage(message);
    setReplyText(message.reply_message || '');
    setReplyDialogOpen(true);

    // Mark as read if not already
    if (!message.is_read) {
      markAsRead(message.id);
    }
  };

  const markAsRead = async (messageId: string) => {
    try {
      await supabase
        .from('contact_messages')
        .update({ is_read: true })
        .eq('id', messageId);

      setMessages(prev =>
        prev.map(m => (m.id === messageId ? { ...m, is_read: true } : m))
      );
    } catch (error) {
      console.error('Error marking message as read:', error);
    }
  };

  const handleSendReply = async () => {
    if (!selectedMessage || !replyText.trim() || !user) return;

    setSubmitting(true);

    try {
      const { error } = await supabase
        .from('contact_messages')
        .update({
          reply_message: replyText.trim(),
          replied_at: new Date().toISOString(),
          replied_by: user.id,
          is_read: true,
        })
        .eq('id', selectedMessage.id);

      if (error) throw error;

      // Send email notification to customer
      try {
        const { error: notifyError } = await supabase.functions.invoke('notify-customer-reply', {
          body: {
            messageId: selectedMessage.id,
            replyMessage: replyText.trim(),
          },
        });

        if (notifyError) {
          console.error('Error sending notification:', notifyError);
          // Don't fail the whole operation if notification fails
        } else {
          console.log('Customer notified via email');
        }
      } catch (notifyErr) {
        console.error('Failed to send customer notification:', notifyErr);
      }

      // Update local state
      setMessages(prev =>
        prev.map(m =>
          m.id === selectedMessage.id
            ? {
                ...m,
                reply_message: replyText.trim(),
                replied_at: new Date().toISOString(),
                replied_by: user.id,
                is_read: true,
              }
            : m
        )
      );

      toast.success('Reply saved and customer notified');
      setReplyDialogOpen(false);
      setSelectedMessage(null);
      setReplyText('');
    } catch (error: any) {
      console.error('Error sending reply:', error);
      toast.error('Failed to save reply');
    } finally {
      setSubmitting(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const unreadCount = messages.filter(m => !m.is_read).length;
  const unrepliedCount = messages.filter(m => !m.reply_message).length;

  return (
    <div className="min-h-screen bg-background py-8">
      <div className="container max-w-4xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <MessageSquare className="h-8 w-8 text-primary" />
            Customer Messages
          </h1>
          <p className="text-muted-foreground mt-2">
            View and reply to messages from your customers
          </p>
          <div className="flex gap-4 mt-4">
            {unreadCount > 0 && (
              <Badge variant="destructive">{unreadCount} Unread</Badge>
            )}
            {unrepliedCount > 0 && (
              <Badge variant="secondary">{unrepliedCount} Awaiting Reply</Badge>
            )}
          </div>
        </div>

        {messages.length === 0 ? (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <MessageSquare className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No Messages Yet</h3>
              <p className="text-muted-foreground text-center">
                When customers send you messages, they'll appear here.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {messages.map(message => (
              <Card
                key={message.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  !message.is_read ? 'border-primary bg-primary/5' : ''
                }`}
                onClick={() => openReplyDialog(message)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-semibold">{message.customer_name}</span>
                        {!message.is_read && (
                          <Badge variant="destructive" className="text-xs">New</Badge>
                        )}
                        {message.reply_message && (
                          <Badge variant="outline" className="text-xs text-green-600 border-green-600">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Replied
                          </Badge>
                        )}
                      </div>
                      
                      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground mb-2">
                        <span className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {message.customer_email}
                        </span>
                        {message.customer_phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-3 w-3" />
                            +27{message.customer_phone.replace(/-/g, '')}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {format(new Date(message.created_at), 'MMM d, yyyy h:mm a')}
                        </span>
                      </div>

                      {Object.keys(vendors).length > 1 && vendors[message.vendor_id] && (
                        <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                          <Store className="h-3 w-3" />
                          {vendors[message.vendor_id].business_name}
                        </div>
                      )}

                      <p className="text-foreground line-clamp-2">{message.message}</p>

                      {message.reply_message && (
                        <div className="mt-3 p-3 bg-muted rounded-lg">
                          <div className="flex items-center gap-1 text-xs text-muted-foreground mb-1">
                            <Reply className="h-3 w-3" />
                            Your reply • {message.replied_at && format(new Date(message.replied_at), 'MMM d, yyyy')}
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {message.reply_message}
                          </p>
                        </div>
                      )}
                    </div>

                    <Button variant="ghost" size="icon" className="flex-shrink-0">
                      <Reply className="h-5 w-5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Reply Dialog */}
      <Dialog open={replyDialogOpen} onOpenChange={setReplyDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Reply className="h-5 w-5" />
              Reply to Message
            </DialogTitle>
            <DialogDescription>
              Send a reply to {selectedMessage?.customer_name}
            </DialogDescription>
          </DialogHeader>

          {selectedMessage && (
            <div className="space-y-4">
              {/* Customer Info */}
              <div className="p-3 bg-muted rounded-lg space-y-2">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{selectedMessage.customer_name}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4" />
                  <a href={`mailto:${selectedMessage.customer_email}`} className="text-primary hover:underline">
                    {selectedMessage.customer_email}
                  </a>
                </div>
                {selectedMessage.customer_phone && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4" />
                    <a href={`tel:+27${selectedMessage.customer_phone.replace(/-/g, '')}`} className="text-primary hover:underline">
                      +27{selectedMessage.customer_phone.replace(/-/g, '')}
                    </a>
                  </div>
                )}
              </div>

              {/* Original Message */}
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Original Message:</h4>
                <p className="text-sm bg-muted/50 p-3 rounded-lg">{selectedMessage.message}</p>
              </div>

              {/* Reply Text */}
              <div>
                <h4 className="text-sm font-medium text-muted-foreground mb-2">Your Reply:</h4>
                <Textarea
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Type your reply here..."
                  rows={4}
                  maxLength={2000}
                />
                <p className="text-xs text-muted-foreground text-right mt-1">
                  {replyText.length}/2000
                </p>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setReplyDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendReply}
              disabled={!replyText.trim() || submitting}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Saving...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 mr-2" />
                  {selectedMessage?.reply_message ? 'Update Reply' : 'Save Reply'}
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default VendorMessages;
