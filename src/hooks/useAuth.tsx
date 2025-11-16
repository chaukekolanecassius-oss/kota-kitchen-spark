import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/cloudClient';
import { toast } from '@/hooks/use-toast';

interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name?: string;
  nearest_shop?: string;
  created_at: string;
  updated_at: string;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, displayName: string, nearestShop?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isOwner: boolean;
  ownerVendorId: string | null;
  updateNearestShop: (shopId: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [ownerVendorId, setOwnerVendorId] = useState<string | null>(null);

  useEffect(() => {
    // Set up auth state listener first
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        setSession(session);
        setUser(session?.user ?? null);
        
        // Check admin status, owner status and fetch profile when user changes
        if (session?.user) {
          setTimeout(() => {
            checkAdminStatus(session.user.id);
            checkOwnerStatus(session.user.id);
            fetchProfile(session.user.id);
          }, 0);
        } else {
          setIsAdmin(false);
          setIsOwner(false);
          setOwnerVendorId(null);
          setProfile(null);
        }
        
        setLoading(false);
      }
    );

    // Then check for existing session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        checkAdminStatus(session.user.id);
        checkOwnerStatus(session.user.id);
        fetchProfile(session.user.id);
      }
      
      setLoading(false);
    });

    return () => subscription.unsubscribe();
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
      
      setIsAdmin(!!data);
    } catch (error) {
      console.error('Error checking admin status:', error);
      setIsAdmin(false);
    }
  };

  const checkOwnerStatus = async (userId: string) => {
    try {
      const { data } = await supabase
        .from('vendor_roles')
        .select('vendor_id, role')
        .eq('user_id', userId)
        .eq('role', 'owner')
        .maybeSingle();
      
      if (data) {
        setIsOwner(true);
        setOwnerVendorId(data.vendor_id);
      } else {
        setIsOwner(false);
        setOwnerVendorId(null);
      }
    } catch (error) {
      console.error('Error checking owner status:', error);
      setIsOwner(false);
      setOwnerVendorId(null);
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      
      if (error) {
        toast({
          variant: "destructive",
          title: "Sign in failed",
          description: error.message,
        });
      }
      
      return { error };
    } catch (error) {
      const message = 'An unexpected error occurred during sign in';
      toast({
        variant: "destructive",
        title: "Sign in failed",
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
        toast({
          variant: "destructive",
          title: "Sign up failed",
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
        }
      }
      
      return { error };
    } catch (error) {
      const message = 'An unexpected error occurred during sign up';
      toast({
        variant: "destructive",
        title: "Sign up failed",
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

      toast({
        title: "Store updated",
        description: "Your preferred store has been updated successfully.",
      });
    } catch (error: any) {
      console.error('Error updating nearest shop:', error);
      toast({
        variant: "destructive",
        title: "Update failed",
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
        
        toast({
          title: "Signed out",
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
      setIsOwner(false);
      setOwnerVendorId(null);
      
      toast({
        title: "Signed out",
        description: "You have been signed out successfully.",
      });
      
    } catch (error: any) {
      console.error('Sign out error:', error);
      
      // Even if sign out fails, clear local state
      setUser(null);
      setSession(null);
      setProfile(null);
      setIsAdmin(false);
      setIsOwner(false);
      setOwnerVendorId(null);
      
      // Show a more gentle error message
      toast({
        title: "Signed out",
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
    isOwner,
    ownerVendorId,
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