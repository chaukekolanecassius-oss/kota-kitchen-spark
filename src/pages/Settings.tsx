import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Bell, Palette, FileText, Shield, HelpCircle, Mail, Info, User, Trash2, Key, AtSign, MapPin, Receipt, MessageSquare, Gift, RefreshCw, Crown, Store, Package, Ticket } from "lucide-react";
import { UserRewardsBanner } from "@/components/UserRewardsBanner";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Link, useNavigate } from "react-router-dom";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useAppUpdate } from "@/hooks/useAppUpdate";
import { supabase } from "@/integrations/supabase/cloudClient";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApprovedVendors } from "@/hooks/useApprovedVendors";
import PreferredStorePicker from "@/components/PreferredStorePicker";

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
    isAdmin,
    isSuperAdmin,
    isVendorOwner
  } = useAuth();
  const navigate = useNavigate();
  const {
    vendors,
    vendorOptions,
    loading: vendorsLoading
  } = useApprovedVendors();

  const { updateAvailable, applyUpdate, checkForUpdates } = useAppUpdate();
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
  const [isChecking, setIsChecking] = useState(false);

  const handleCheckForUpdates = async () => {
    setIsChecking(true);
    await checkForUpdates();
    // Give time for SW to detect updates
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsChecking(false);
  };
  // Rufus disabled for now - uncomment when ready to re-enable
  // const [rufusEnabled, setRufusEnabled] = useState(() => {
  //   const stored = localStorage.getItem("rufus-enabled");
  //   return stored === null ? false : stored === "true";
  // });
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
      return;
    }
    try {
      const {
        error
      } = await supabase.from('profiles').update({
        full_name: displayName.trim()
      }).eq('user_id', user?.id);
      if (error) throw error;
      setIsNameDialogOpen(false);
    } catch (error: any) {
      console.error("Error updating display name:", error);
    }
  };
  const handleChangeEmail = async () => {
    if (!newEmail.trim() || !currentPassword) {
      return;
    }
    try {
      const {
        error: signInError
      } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword
      });
      if (signInError) {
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
      setIsEmailDialogOpen(false);
      setNewEmail("");
      setCurrentPassword("");
      await signOut();
      navigate('/auth');
    } catch (error: any) {
      console.error("Error changing email:", error);
    }
  };
  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      return;
    }
    if (newPassword !== confirmPassword) {
      return;
    }
    if (newPassword.length < 6) {
      return;
    }
    try {
      const {
        error: signInError
      } = await supabase.auth.signInWithPassword({
        email: user?.email || "",
        password: currentPassword
      });
      if (signInError) {
        return;
      }
      const {
        error
      } = await supabase.auth.updateUser({
        password: newPassword
      });
      if (error) throw error;
      setIsPasswordDialogOpen(false);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      await signOut();
      navigate('/auth');
    } catch (error: any) {
      console.error("Error changing password:", error);
    }
  };
  const handleDeleteAccount = async () => {
    if (!user) return;
    setIsDeleting(true);
    try {
      const {
        error
      } = await supabase.functions.invoke('delete-user-account');
      if (error) throw error;
      await signOut();
      navigate('/auth');
    } catch (error: any) {
      console.error("Error deleting account:", error);
    } finally {
      setIsDeleting(false);
    }
  };
  return <div className="container max-w-4xl mx-auto px-4 pt-20 pb-8">
      <h1 className="text-3xl font-bold mb-8">Settings</h1>

      {/* Active Rewards Section */}
      {user && (
        <div className="mb-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Gift className="h-5 w-5 text-emerald-500" />
                Your Rewards
              </CardTitle>
              <CardDescription>
                Active rewards and discounts available to you
              </CardDescription>
            </CardHeader>
            <CardContent>
              <UserRewardsBanner />
            </CardContent>
          </Card>
        </div>
      )}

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
              <Label>Select Your Nearest Store</Label>
              <PreferredStorePicker
                vendors={vendors}
                loading={vendorsLoading}
                selectedId={nearestShop}
                onSelect={handleStoreChange}
              />
            </div>
          </CardContent>

        </Card>

        {/* Rufus disabled for now - uncomment when ready to re-enable */}
        {/* <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mic className="h-5 w-5" />
              Voice Assistant
            </CardTitle>
            <CardDescription>
              Control the Rufus voice assistant
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <Label htmlFor="rufus-toggle" className="flex flex-col space-y-1">
                <span>Enable Rufus</span>
                <span className="font-normal text-sm text-muted-foreground">
                  Show the voice assistant button on all pages
                </span>
              </Label>
              <Switch
                id="rufus-toggle"
                checked={rufusEnabled}
                onCheckedChange={(checked) => {
                  setRufusEnabled(checked);
                  localStorage.setItem("rufus-enabled", String(checked));
                }}
              />
            </div>
          </CardContent>
        </Card> */}

        {(isAdmin || isSuperAdmin || isVendorOwner) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5" />
                Management
              </CardTitle>
              <CardDescription>
                Tools for administrators and store owners
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              <Link to="/orders">
                <Button variant="outline" className="w-full justify-start">
                  <Package className="h-4 w-4 mr-2" />
                  Orders Management
                </Button>
              </Link>
              {isSuperAdmin && (
                <Link to="/admin">
                  <Button variant="outline" className="w-full justify-start">
                    <Crown className="h-4 w-4 mr-2" />
                    Admin Panel
                  </Button>
                </Link>
              )}
              {(isSuperAdmin || isVendorOwner) && (
                <Link to="/vendors">
                  <Button variant="outline" className="w-full justify-start">
                    <Store className="h-4 w-4 mr-2" />
                    Vendor Management
                  </Button>
                </Link>
              )}
              <Link to="/admin/rewards">
                <Button variant="outline" className="w-full justify-start">
                  <Gift className="h-4 w-4 mr-2" />
                  Loyalty Rewards
                </Button>
              </Link>
              {(isSuperAdmin || isVendorOwner) && (
                <Link to="/redeem-reward">
                  <Button variant="outline" className="w-full justify-start">
                    <Ticket className="h-4 w-4 mr-2" />
                    Redeem Reward
                  </Button>
                </Link>
              )}
              {isVendorOwner && (
                <Link to="/vendor-dashboard">
                  <Button variant="outline" className="w-full justify-start">
                    <Store className="h-4 w-4 mr-2" />
                    My Store
                  </Button>
                </Link>
              )}
            </CardContent>
          </Card>
        )}

        {/* Vendor Messages - Only visible to vendor owners */}
        {isVendorOwner && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" />
                Customer Messages
              </CardTitle>
              <CardDescription>
                View and reply to messages from your customers
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link to="/vendor/messages">
                <Button className="w-full">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  View Messages
                </Button>
              </Link>
            </CardContent>
          </Card>
        )}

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