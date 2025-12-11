import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Palette, FileText, Shield, HelpCircle, Mail, Info, User, Trash2, Key, AtSign, MapPin, Receipt } from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { supabase } from "@/integrations/supabase/cloudClient";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApprovedVendors } from "@/hooks/useApprovedVendors";
const Settings = () => {
  const {
    permission,
    isSupported,
    requestPermission,
    unsubscribe,
    subscription
  } = usePushNotifications();
  const {
    user,
    profile,
    signOut,
    updateNearestShop,
    isAdmin
  } = useAuth();
  const navigate = useNavigate();
  const {
    vendorOptions,
    loading: vendorsLoading
  } = useApprovedVendors();
  const [displayName, setDisplayName] = useState(profile?.full_name || "");
  const [nearestShop, setNearestShop] = useState(profile?.nearest_shop || "");
  const [newEmail, setNewEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isNameDialogOpen, setIsNameDialogOpen] = useState(false);
  const [isEmailDialogOpen, setIsEmailDialogOpen] = useState(false);
  const [isPasswordDialogOpen, setIsPasswordDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  useEffect(() => {
    if (profile) {
      setDisplayName(profile.full_name || "");
      setNearestShop(profile.nearest_shop || "");
    }
  }, [profile]);
  const handlePushToggle = async (checked: boolean) => {
    if (checked) {
      await requestPermission();
    } else {
      await unsubscribe();
    }
  };
  const handleStoreChange = async (storeId: string) => {
    try {
      await updateNearestShop(storeId);
      setNearestShop(storeId);
    } catch (error) {
      console.error('Failed to update store:', error);
    }
  };
  const handleUpdateDisplayName = async () => {
    if (!displayName.trim()) {
      toast.error("Display name cannot be empty");
      return;
    }
    try {
      const {
        error
      } = await supabase.from('profiles').update({
        full_name: displayName.trim()
      }).eq('user_id', user?.id);
      if (error) throw error;
      toast.success("Display name updated successfully");
      setIsNameDialogOpen(false);
    } catch (error: any) {
      console.error("Error updating display name:", error);
      toast.error(error.message || "Failed to update display name");
    }
  };
  const handleChangeEmail = async () => {
    if (!newEmail.trim() || !currentPassword) {
      toast.error("Please provide both email and password");
      return;
    }
    try {
      // Verify current password by attempting to sign in
      const {
        error: signInError
      } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword
      });
      if (signInError) {
        toast.error("Current password is incorrect");
        return;
      }
      const {
        data,
        error
      } = await supabase.functions.invoke('change-user-email', {
        body: {
          newEmail: newEmail.trim()
        }
      });
      if (error) throw error;
      toast.success("Email changed successfully. Please log in with your new email.");
      setIsEmailDialogOpen(false);
      setNewEmail("");
      setCurrentPassword("");

      // Sign out and redirect to login
      await signOut();
      navigate('/auth');
    } catch (error: any) {
      console.error("Error changing email:", error);
      toast.error(error.message || "Failed to change email");
    }
  };
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill in all password fields");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    try {
      // Verify current password
      const {
        error: signInError
      } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword
      });
      if (signInError) {
        toast.error("Current password is incorrect");
        return;
      }
      const {
        error
      } = await supabase.auth.updateUser({
        password: newPassword
      });
      if (error) throw error;
      toast.success("Password changed successfully. Please log in with your new password.");
      setIsPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");

      // Sign out and redirect to login
      await signOut();
      navigate('/auth');
    } catch (error: any) {
      console.error("Error changing password:", error);
      toast.error(error.message || "Failed to change password");
    }
  };
  const handleDeleteAccount = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      // Call edge function to delete user account and all related data
      const {
        error
      } = await supabase.functions.invoke('delete-user-account');
      if (error) throw error;

      // Sign out the user
      await signOut();
      toast.success("Account deleted successfully");
      navigate('/auth');
    } catch (error: any) {
      console.error("Error deleting account:", error);
      toast.error(error.message || "Failed to delete account");
    } finally {
      setIsDeleting(false);
    }
  };
  return <div className="container max-w-4xl mx-auto px-4 pt-20 pb-8">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>

      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="h-5 w-5" />
              Account
            </CardTitle>
            <CardDescription>
              Manage your account settings and preferences
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label>Display Name</Label>
                  <p className="text-sm text-muted-foreground">{profile?.full_name || "Not set"}</p>
                </div>
                <Dialog open={isNameDialogOpen} onOpenChange={setIsNameDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">Change</Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Change Display Name</DialogTitle>
                      <DialogDescription>
                        Enter your new display name below.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="displayName">Display Name</Label>
                        <Input id="displayName" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="Enter your name" />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsNameDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleUpdateDisplayName}>
                        Save Changes
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <Separator />

              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="min-w-0">
                  <Label>Email</Label>
                  <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
                </div>
                <Dialog open={isEmailDialogOpen} onOpenChange={setIsEmailDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm" className="self-start sm:self-center shrink-0">
                      <AtSign className="h-4 w-4 mr-2" />
                      Change Email
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Change Email</DialogTitle>
                      <DialogDescription>
                        You'll need to confirm your new email address.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="newEmail">New Email</Label>
                        <Input id="newEmail" type="email" value={newEmail} onChange={e => setNewEmail(e.target.value.toLowerCase())} placeholder="Enter new email" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="currentPasswordEmail">Current Password</Label>
                        <PasswordInput id="currentPasswordEmail" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsEmailDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleChangeEmail}>
                        Change Email
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <Label>Password</Label>
                  <p className="text-sm text-muted-foreground">••••••••</p>
                </div>
                <Dialog open={isPasswordDialogOpen} onOpenChange={setIsPasswordDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      <Key className="h-4 w-4 mr-2" />
                      Change Password
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Change Password</DialogTitle>
                      <DialogDescription>
                        Enter your current password and choose a new one.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="currentPasswordChange">Current Password</Label>
                        <PasswordInput id="currentPasswordChange" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="newPassword">New Password</Label>
                        <PasswordInput id="newPassword" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="Enter new password" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirm New Password</Label>
                        <PasswordInput id="confirmPassword" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Confirm new password" />
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIsPasswordDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleChangePassword}>
                        Change Password
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-destructive">Delete Account</Label>
                  <p className="text-sm text-muted-foreground">
                    Permanently delete your account and all data
                  </p>
                </div>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="sm">
                      <Trash2 className="h-4 w-4 mr-2" />
                      Delete
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete your
                        account and remove all your data from our servers.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction onClick={handleDeleteAccount} disabled={isDeleting} className="bg-destructive hover:bg-destructive/90">
                        {isDeleting ? "Deleting..." : "Delete Account"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Preferred Store
            </CardTitle>
            <CardDescription>
              Select your nearest Kota Kings location for delivery and menu
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <Label htmlFor="store-select">Select Your Nearest Store</Label>
              <div className="relative">
                <MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4 z-10" />
                {vendorsLoading ? <Input value="Loading stores..." disabled className="pl-10 cursor-not-allowed" /> : vendorOptions.length === 0 ? <Input value="No stores available yet" disabled className="pl-10 cursor-not-allowed" /> : <Select value={nearestShop} onValueChange={handleStoreChange}>
                    <SelectTrigger className="pl-10">
                      <SelectValue placeholder="Select your nearest store" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendorOptions.map(option => <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>)}
                    </SelectContent>
                  </Select>}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5" />
              Notifications
            </CardTitle>
            <CardDescription>
              Receive order updates and delivery notifications
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isSupported ? (
              <Alert>
                <Info className="h-4 w-4" />
                <AlertDescription>
                  Push notifications are not supported in your browser.
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <div className="flex items-center justify-between">
                  <Label htmlFor="push-toggle" className="flex flex-col space-y-1">
                    <span>Push Notifications</span>
                    <span className="font-normal text-sm text-muted-foreground">
                      {permission === 'granted' && subscription
                        ? 'Enabled - You will receive order updates'
                        : permission === 'denied'
                        ? 'Blocked - Enable in browser settings'
                        : 'Enable to receive order updates'}
                    </span>
                  </Label>
                  <Switch
                    id="push-toggle"
                    checked={permission === 'granted' && !!subscription}
                    onCheckedChange={handlePushToggle}
                    disabled={permission === 'denied'}
                  />
                </div>
                
                {permission === 'denied' && (
                  <Alert variant="destructive">
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Notifications are blocked. Please enable them in your browser settings to receive order updates.
                    </AlertDescription>
                  </Alert>
                )}
                
                {permission === 'default' && (
                  <Button 
                    onClick={() => handlePushToggle(true)}
                    className="w-full"
                    variant="outline"
                  >
                    <Bell className="h-4 w-4 mr-2" />
                    Enable Notifications
                  </Button>
                )}
                
                {permission === 'granted' && !subscription && (
                  <Alert>
                    <Info className="h-4 w-4" />
                    <AlertDescription>
                      Notifications are allowed but not fully set up. Click the toggle to complete setup.
                    </AlertDescription>
                  </Alert>
                )}

                {profile?.onesignal_player_id && (
                  <p className="text-xs text-muted-foreground">
                    ✓ Device registered for notifications
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>


        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Appearance
            </CardTitle>
            <CardDescription>
              Customize the look and feel of the app
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Label htmlFor="theme-toggle" className="flex flex-col space-y-1">
                <span>Dark Mode</span>
                <span className="font-normal text-sm text-muted-foreground">
                  Switch between light and dark theme
                </span>
              </Label>
              <ThemeToggle />
            </div>
          </CardContent>
        </Card>

        {isAdmin && <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Receipt Management
              </CardTitle>
              <CardDescription>
                View, download, and print customer receipts
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/receipts">
                <Button variant="outline" className="w-full justify-start">
                  <Receipt className="h-4 w-4 mr-2" />
                  View Receipt History
                </Button>
              </Link>
            </CardContent>
          </Card>}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              Legal & Privacy
            </CardTitle>
            <CardDescription>
              View our policies and legal documents
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/terms">
              <Button variant="outline" className="w-full justify-start">
                <FileText className="h-4 w-4 mr-2" />
                Terms and Conditions
              </Button>
            </Link>
            <Link to="/privacy">
              <Button variant="outline" className="w-full justify-start">
                <Shield className="h-4 w-4 mr-2" />
                Privacy Policy
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="h-5 w-5" />
              Support & Information
            </CardTitle>
            <CardDescription>
              Get help and learn more about us
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link to="/about">
              <Button variant="outline" className="w-full justify-start">
                <Info className="h-4 w-4 mr-2" />
                About Kota Kings
              </Button>
            </Link>
            <Link to="/contact">
              <Button variant="outline" className="w-full justify-start">
                <Mail className="h-4 w-4 mr-2" />
                Contact Us
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Separator className="my-6" />
        
        <div className="text-center text-sm text-muted-foreground">
          <p>Kota Kings © 2025. All rights reserved.</p>
          <p className="mt-1">Version 1.6.0</p>
        </div>
      </div>
    </div>;
};
export default Settings;