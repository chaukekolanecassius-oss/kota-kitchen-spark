// Admin Dashboard Component
import { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/cloudClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, Users, Crown, Store, UserCog } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { stores } from '@/config/stores';

interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string | null;
  created_at: string;
  role?: string;
}

interface Vendor {
  id: string;
  business_name: string;
  slug: string;
  owner_id: string | null;
  owner_name?: string | null;
}

interface VendorRole {
  id: string;
  user_id: string;
  vendor_id: string;
  role: string;
}

const Admin = () => {
  const { user, isAdmin, loading: authLoading } = useAuth();
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingRoles, setUpdatingRoles] = useState<Set<string>>(new Set());
  const [assigningOwner, setAssigningOwner] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (isAdmin) {
      fetchData();
    }
  }, [isAdmin]);

  // Redirect if not authenticated or not admin
  if (!authLoading && (!user || !isAdmin)) {
    return <Navigate to="/auth" replace />;
  }

  const fetchData = async () => {
    try {
      setLoading(true);
      
      // Fetch all profiles with their roles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false });

      if (profilesError) throw profilesError;

      // Fetch all user roles
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role');

      if (rolesError) throw rolesError;

      // Fetch all vendors with owner info
      const { data: vendorsData, error: vendorsError } = await supabase
        .from('vendors')
        .select('id, business_name, slug, owner_id')
        .order('business_name');

      if (vendorsError) throw vendorsError;

      // Fetch vendor roles
      const { data: vendorRoles, error: vendorRolesError } = await supabase
        .from('vendor_roles')
        .select('user_id, vendor_id, role');

      if (vendorRolesError) throw vendorRolesError;

      // Combine vendors with owner names
      const vendorsWithOwners = vendorsData?.map(vendor => {
        const ownerRole = vendorRoles?.find(
          r => r.vendor_id === vendor.id && r.role === 'owner'
        );
        const ownerProfile = profiles?.find(p => p.user_id === ownerRole?.user_id);
        return {
          ...vendor,
          owner_name: ownerProfile?.full_name || ownerProfile?.email
        };
      }) || [];

      // Combine profiles with roles
      const usersWithRoles = profiles?.map(profile => ({
        ...profile,
        role: roles?.find(r => r.user_id === profile.user_id)?.role || 'user'
      })) || [];

      setUsers(usersWithRoles);
      setVendors(vendorsWithOwners);
    } catch (error) {
      console.error('Error fetching data:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to fetch data. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      setUpdatingRoles(prev => new Set(prev).add(userId));
      
      // Delete existing role
      await supabase
        .from('user_roles')
        .delete()
        .eq('user_id', userId);

      // Insert new role
      const { error } = await supabase
        .from('user_roles')
        .insert({
          user_id: userId,
          role: newRole as 'admin' | 'user'
        });

      if (error) throw error;

      // Update local state
      setUsers(prev => prev.map(user => 
        user.user_id === userId ? { ...user, role: newRole } : user
      ));

      toast({
        title: "Role updated",
        description: `User role has been updated to ${newRole}.`,
      });
    } catch (error) {
      console.error('Error updating role:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update user role. Please try again.",
      });
    } finally {
      setUpdatingRoles(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const assignStoreOwner = async (vendorId: string, userId: string | null) => {
    try {
      setAssigningOwner(prev => new Set(prev).add(vendorId));

      if (!userId) {
        // Remove owner - delete vendor role
        await supabase
          .from('vendor_roles')
          .delete()
          .eq('vendor_id', vendorId)
          .eq('role', 'owner');

        toast({
          title: "Owner removed",
          description: "Store owner has been removed successfully.",
        });
      } else {
        // First, remove any existing owner for this vendor
        await supabase
          .from('vendor_roles')
          .delete()
          .eq('vendor_id', vendorId)
          .eq('role', 'owner');

        // Then assign new owner
        const { error } = await supabase
          .from('vendor_roles')
          .insert({
            user_id: userId,
            vendor_id: vendorId,
            role: 'owner'
          });

        if (error) throw error;

        toast({
          title: "Owner assigned",
          description: "Store owner has been assigned successfully.",
        });
      }

      // Refresh data
      await fetchData();
    } catch (error: any) {
      console.error('Error assigning owner:', error);
      toast({
        variant: "destructive",
        title: "Error",
        description: error.message || "Failed to assign store owner.",
      });
    } finally {
      setAssigningOwner(prev => {
        const newSet = new Set(prev);
        newSet.delete(vendorId);
        return newSet;
      });
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const adminUsers = users.filter(u => u.role === 'admin');
  const storesWithOwners = vendors.filter(v => v.owner_name);
  const storesWithoutOwners = vendors.filter(v => !v.owner_name);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-muted">
      <div className="container mx-auto px-4 py-6 md:py-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-3xl md:text-4xl font-bold mb-2 bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
            Admin Dashboard
          </h1>
          <p className="text-muted-foreground">
            Manage users, roles, and store assignments
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 md:gap-6 mb-6 md:mb-8 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Users</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{users.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Admins</CardTitle>
              <Crown className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{adminUsers.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Stores</CardTitle>
              <Store className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{vendors.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Store Owners</CardTitle>
              <UserCog className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{storesWithOwners.length}</div>
              <p className="text-xs text-muted-foreground mt-1">
                {storesWithoutOwners.length} unassigned
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs for different management sections */}
        <Tabs defaultValue="users" className="space-y-4">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="users">User Management</TabsTrigger>
            <TabsTrigger value="stores">Store Management</TabsTrigger>
          </TabsList>

          {/* Users Tab */}
          <TabsContent value="users">
            <Card>
              <CardHeader>
                <CardTitle>User Management</CardTitle>
                <CardDescription>
                  View and manage user roles and permissions
                </CardDescription>
              </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">
                        {user.full_name || 'No name provided'}
                      </TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(user.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Select
                            value={user.role}
                            onValueChange={(value) => updateUserRole(user.user_id, value)}
                            disabled={updatingRoles.has(user.user_id)}
                          >
                            <SelectTrigger className="w-24">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="user">User</SelectItem>
                              <SelectItem value="admin">Admin</SelectItem>
                            </SelectContent>
                          </Select>
                          {updatingRoles.has(user.user_id) && (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {users.length === 0 && (
              <div className="text-center py-8">
                <p className="text-muted-foreground">No users found.</p>
              </div>
            )}

            <div className="mt-4 flex justify-end">
              <Button onClick={fetchData} variant="outline">
                Refresh
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Admin;
