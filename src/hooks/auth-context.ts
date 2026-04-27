import { createContext } from 'react';
import type { Session, User } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  user_id: string;
  email: string;
  full_name?: string;
  nearest_shop?: string;
  onesignal_player_id?: string;
  created_at: string;
  updated_at: string;
}

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<{ error: any }>;
  signUp: (email: string, password: string, displayName: string, nearestShop?: string) => Promise<{ error: any }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  isVendorOwner: boolean;
  vendorIds: string[];
  updateNearestShop: (shopId: string) => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);