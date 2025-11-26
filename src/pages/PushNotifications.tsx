import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { Send, Loader2, Bell } from 'lucide-react';

interface User {
  user_id: string;
  full_name: string | null;
  email: string;
}

export default function PushNotifications() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [url, setUrl] = useState('/orders');
  const [sendMode, setSendMode] = useState<'all' | 'specific'>('all');
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(true);

  useEffect(() => {
    if (!user || !isAdmin) {
      navigate('/');
      return;
    }
    fetchUsers();
  }, [user, isAdmin, navigate]);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      
      // Get all users with profiles
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('user_id, full_name, email')
        .order('full_name', { ascending: true });

      if (error) throw error;
      
      setUsers(profiles || []);
    } catch (error: any) {
      console.error('Error fetching users:', error);
      toast({
        title: "Error",
        description: "Failed to load users",
        variant: "destructive",
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleSendNotification = async () => {
    if (!title.trim() || !body.trim()) {
      toast({
        title: "Validation Error",
        description: "Title and message are required",
        variant: "destructive",
      });
      return;
    }

    if (sendMode === 'specific' && selectedUsers.length === 0) {
      toast({
        title: "Validation Error",
        description: "Please select at least one user",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('send-custom-notification', {
        body: {
          title,
          body,
          url: url || '/orders',
          sendToAll: sendMode === 'all',
          userIds: sendMode === 'specific' ? selectedUsers : [],
        },
      });

      if (error) throw error;

      toast({
        title: "Success",
        description: data.message || "Notifications sent successfully",
      });

      // Reset form
      setTitle('');
      setBody('');
      setUrl('/orders');
      setSelectedUsers([]);
    } catch (error: any) {
      console.error('Error sending notification:', error);
      toast({
        title: "Error",
        description: error.message || "Failed to send notifications",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const toggleUserSelection = (userId: string) => {
    setSelectedUsers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedUsers.length === users.length) {
      setSelectedUsers([]);
    } else {
      setSelectedUsers(users.map(u => u.user_id));
    }
  };

  if (!user || !isAdmin) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-4xl">
      <div className="flex items-center gap-3 mb-6">
        <Bell className="h-8 w-8 text-primary" />
        <div>
          <h1 className="text-3xl font-bold text-foreground">Send Push Notifications</h1>
          <p className="text-muted-foreground">Send custom notifications to users</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Compose Notification</CardTitle>
          <CardDescription>
            Create and send push notifications to specific users or everyone
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Notification Content */}
          <div className="space-y-4">
            <div>
              <Label htmlFor="title">Notification Title</Label>
              <Input
                id="title"
                placeholder="New Update Available"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={50}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {title.length}/50 characters
              </p>
            </div>

            <div>
              <Label htmlFor="body">Message</Label>
              <Textarea
                id="body"
                placeholder="Check out our latest menu items..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                maxLength={200}
              />
              <p className="text-xs text-muted-foreground mt-1">
                {body.length}/200 characters
              </p>
            </div>

            <div>
              <Label htmlFor="url">Destination URL (optional)</Label>
              <Input
                id="url"
                placeholder="/orders"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
              />
              <p className="text-xs text-muted-foreground mt-1">
                Where users will go when they click the notification
              </p>
            </div>
          </div>

          {/* Send Mode Selection */}
          <div className="space-y-4">
            <Label>Recipients</Label>
            <RadioGroup value={sendMode} onValueChange={(value) => setSendMode(value as 'all' | 'specific')}>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="all" id="all" />
                <Label htmlFor="all" className="font-normal cursor-pointer">
                  Send to all users with push notifications enabled
                </Label>
              </div>
              <div className="flex items-center space-x-2">
                <RadioGroupItem value="specific" id="specific" />
                <Label htmlFor="specific" className="font-normal cursor-pointer">
                  Send to specific users
                </Label>
              </div>
            </RadioGroup>
          </div>

          {/* User Selection */}
          {sendMode === 'specific' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Select Users</Label>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={toggleSelectAll}
                  disabled={loadingUsers}
                >
                  {selectedUsers.length === users.length ? 'Deselect All' : 'Select All'}
                </Button>
              </div>

              {loadingUsers ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : (
                <div className="border rounded-lg max-h-64 overflow-y-auto">
                  {users.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No users found</p>
                  ) : (
                    <div className="divide-y">
                      {users.map((user) => (
                        <div
                          key={user.user_id}
                          className="flex items-center space-x-3 p-3 hover:bg-muted/50 cursor-pointer"
                          onClick={() => toggleUserSelection(user.user_id)}
                        >
                          <Checkbox
                            checked={selectedUsers.includes(user.user_id)}
                            onCheckedChange={() => toggleUserSelection(user.user_id)}
                          />
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-sm truncate">
                              {user.full_name || 'Unknown User'}
                            </p>
                            <p className="text-xs text-muted-foreground truncate">
                              {user.email}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {selectedUsers.length > 0 && (
                <p className="text-sm text-muted-foreground">
                  {selectedUsers.length} user(s) selected
                </p>
              )}
            </div>
          )}

          {/* Send Button */}
          <Button
            onClick={handleSendNotification}
            disabled={loading || !title.trim() || !body.trim()}
            className="w-full"
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Sending...
              </>
            ) : (
              <>
                <Send className="mr-2 h-4 w-4" />
                Send Notification
              </>
            )}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}