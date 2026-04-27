import { useContext, useEffect, useRef, useState, ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast as sonnerToast } from 'sonner';
import { AuthContext, type UserProfile } from './auth-context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [isVendorOwner, setIsVendorOwner] = useState(false);
  const [vendorIds, setVendorIds] = useState<string[]>([]);
  const userRef = useRef<User | null>(null);
  const sessionRef = useRef<Session | null>(null);

  useEffect(() => {
    userRef.current = user;
    sessionRef.current = session;
  }, [user, session]);

  useEffect(() => {
    let isMounted = true;
    
    // Batch all user data fetches into a single async operation
    const fetchUserData = async (userId: string) => {
      if (!isMounted) return;
      
      // Run all fetches in parallel for faster loading
      await Promise.all([
        checkAdminStatus(userId),
        fetchProfile(userId),
        fetchVendorRoles(userId),
      ]);
    };
    
    // Set up auth state listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!isMounted) return;
        
        setSession(session);
        setUser(session?.user ?? null);
        sessionRef.current = session;
        userRef.current = session?.user ?? null;
        
        if (session?.user) {
          // Use queueMicrotask for better performance than setTimeout
          queueMicrotask(() => fetchUserData(session.user.id));

          // On sign-in, defensively sync vendor owner roles (handles edge cases
          // where the approval-time trigger could not find the auth user).
          if (event === 'SIGNED_IN') {
            queueMicrotask(async () => {
              try {
                await supabase.functions.invoke('sync-vendor-owner');
                // Re-fetch roles so the navbar reflects new owner status immediately
                await fetchVendorRoles(session.user.id);
              } catch (e) {
                console.error('sync-vendor-owner failed', e);
              }
            });
          }
        } else {
          setIsAdmin(false);
          setIsSuperAdmin(false);
          setIsVendorOwner(false);
          setVendorIds([]);
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Then check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!isMounted) return;
      
      setSession(session);
      setUser(session?.user ?? null);
      sessionRef.current = session;
      userRef.current = session?.user ?? null;
      
      if (session?.user) {
        fetchUserData(session.user.id);
      }
      
      setLoading(false);
    });

    // Listen for vendor_roles changes so newly-approved owners get instant access
    const rolesChannel = supabase
      .channel('user-vendor-roles')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vendor_roles' }, (payload: any) => {
        const row = (payload.new || payload.old) as { user_id?: string } | null;
        const currentUserId = row?.user_id;
        if (currentUserId && currentUserId === (userRef.current?.id || sessionRef.current?.user?.id)) {
          fetchVendorRoles(currentUserId);
        }
      })
      .subscribe();

    // Listen for business_application approval — auto sign-out so vendor roles refresh
    const appsChannel = supabase
      .channel('user-business-apps')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'business_applications' }, async (payload: any) => {
        const newRow = payload.new as { status?: string; user_id?: string; email?: string; business_name?: string } | null;
        if (!newRow || newRow.status !== 'approved') return;
        const currentUser = userRef.current || sessionRef.current?.user;
        if (!currentUser) return;
        const matchesUser = newRow.user_id && newRow.user_id === currentUser.id;
        const matchesEmail = newRow.email && currentUser.email && newRow.email.toLowerCase() === currentUser.email.toLowerCase();
        if (matchesUser || matchesEmail) {
          sonnerToast.success('🎉 Your business has been approved!', {
            description: `${newRow.business_name || 'Your store'} is approved. Signing you out — please sign back in with the same email and password to unlock My Store, Order Management, Loyalty Rewards and Redeem Reward.`,
            duration: 12000,
          });
          // Auto sign-out after a short delay so the toast is visible, then redirect to /auth
          setTimeout(async () => {
            try { await supabase.auth.signOut(); } catch (e) { console.error(e); }
            window.location.hash = '#/auth';
            window.location.reload();
          }, 4000);
        }
      })
      .subscribe();

    return () => {
      isMounted = false;
      subscription.unsubscribe();
      supabase.removeChannel(rolesChannel);
      supabase.removeChannel(appsChannel);
    };
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.error('Error fetching profile:', error);
        return;
      }
      
      setProfile(data);
    } catch (error) {
      console.error('Error fetching profile:', error);
    }
  };

  const checkAdminStatus = async (userId: string) => {
    try {
      const { data } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', userId)
        .eq('role', 'admin')
        .maybeSingle();
      
      const hasAdminRole = !!data;
      // Only set isSuperAdmin here - isAdmin is managed by fetchVendorRoles too
      setIsSuperAdmin(hasAdminRole);
      // If user has global admin role, they're also admin
      if (hasAdminRole) {
        setIsAdmin(true);
      }
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsSuperAdmin(false);
    }
  };

  const fetchVendorRoles = async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('vendor_roles')
        .select('vendor_id, role')
        .eq('user_id', userId);
      
      if (error) {
        console.error('Error fetching vendor roles:', error);
        return;
      }
      
      const ids = data?.map(vr => vr.vendor_id) || [];
      setVendorIds(ids);
      
      // Check if user is a vendor owner (has 'owner' role for any vendor)
      const hasOwnerRole = data?.some(vr => vr.role === 'owner') || false;
      setIsVendorOwner(hasOwnerRole);
      
      // If user has vendor roles but no admin role, they're a vendor admin
      if (ids.length > 0) {
        setIsAdmin(true); // Grant admin UI access for vendor staff
      }
    } catch (error) {
      console.error('Error fetching vendor roles:', error);
      setVendorIds([]);
      setIsVendorOwner(false);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        sonnerToast.error("Sign in failed", {
          description: error.message,
        });
      }
      
      return { error };
    } catch (error) {
      const message = 'An unexpected error occurred during sign in';
      sonnerToast.error("Sign in failed", {
        description: message,
      });
      return { error: new Error(message) };
    }
  };

  const signUp = async (email: string, password: string, displayName: string, nearestShop?: string) => {
    try {
      const redirectUrl = `${window.location.origin}/`;
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: redirectUrl,
          data: {
            full_name: displayName,
          },
        },
      });
      
      if (error) {
        sonnerToast.error("Sign up failed", {
          description: error.message,
        });
        return { error };
      }

      // Update profile with nearest_shop if provided and user was created
      if (data.user && nearestShop) {
        const { error: profileError } = await supabase
          .from('profiles')
          .update({ nearest_shop: nearestShop })
          .eq('user_id', data.user.id);
        
        if (profileError) {
          console.error('Error updating profile with nearest shop:', profileError);
        } else {
          // Re-fetch profile to update local state
          await fetchProfile(data.user.id);
        }
      }
      
      return { error };
    } catch (error) {
      const message = 'An unexpected error occurred during sign up';
      sonnerToast.error("Sign up failed", {
        description: message,
      });
      return { error: new Error(message) };
    }
  };

  const updateNearestShop = async (shopId: string) => {
    if (!user) {
      throw new Error('No user logged in');
    }

    try {
      const { error } = await supabase
        .from('profiles')
        .update({ nearest_shop: shopId })
        .eq('user_id', user.id);

      if (error) throw error;

      // Update local profile state
      if (profile) {
        setProfile({ ...profile, nearest_shop: shopId });
      }

      sonnerToast.success("Store updated", {
        description: "Your preferred store has been updated successfully.",
      });
    } catch (error: any) {
      console.error('Error updating nearest shop:', error);
      sonnerToast.error("Update failed", {
        description: error.message || "Failed to update preferred store",
      });
      throw error;
    }
  };

  const signOut = async () => {
    try {
      setLoading(true);
      
      // Check if there's actually a session to sign out from
      const { data: { session: currentSession } } = await supabase.auth.getSession();
      
      if (!currentSession) {
        // No session exists, just clear local state
        console.log('No active session found, clearing local state');
        setUser(null);
        setSession(null);
        setProfile(null);
        setIsAdmin(false);
        
        sonnerToast.success("Signed out", {
          description: "You have been signed out successfully.",
        });
        return;
      }
      
      // Attempt to sign out from Supabase
      const { error } = await supabase.auth.signOut();
      
      if (error && error.message !== "Auth session missing!") {
        // Only throw if it's not the session missing error
        throw error;
      }
      
      // Clear local state regardless of the sign out result
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsAdmin(false);
      
      sonnerToast.success("Signed out", {
        description: "You have been signed out successfully.",
      });
      
    } catch (error: any) {
      console.error('Sign out error:', error);
      
      // Even if sign out fails, clear local state
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsAdmin(false);
      
      // Show a more gentle error message
      sonnerToast.success("Signed out", {
        description: "You have been signed out (session may have already expired).",
      });
    } finally {
      setLoading(false);
    }
  };

  const value = {
    user,
    session,
    profile,
    loading,
    signIn,
    signUp,
    signOut,
    isAdmin,
    isSuperAdmin,
    isVendorOwner,
    vendorIds,
    updateNearestShop,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}