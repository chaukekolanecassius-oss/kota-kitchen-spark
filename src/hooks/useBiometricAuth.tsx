import { useState, useEffect, useCallback } from 'react';
import { Capacitor } from '@capacitor/core';

// Types for NativeBiometric plugin
interface BiometryResult {
  isAvailable: boolean;
  biometryType: number;
  errorCode?: number;
}

interface Credentials {
  username: string;
  password: string;
}

// Dynamically import to avoid issues on web
let NativeBiometric: any = null;

export const useBiometricAuth = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [biometryType, setBiometryType] = useState<'fingerprint' | 'face' | 'none'>('none');

  // Determine if we're running inside a native Capacitor shell (Android/iOS)
  const platform = Capacitor.getPlatform();
  const isNativePlatform = platform === 'android' || platform === 'ios';

  useEffect(() => {
    const checkBiometricAvailability = async () => {
      if (!isNativePlatform) {
        setIsChecking(false);
        setIsAvailable(false);
        return;
      }

      try {
        // Dynamic import for native platforms only
        const biometricModule = await import('capacitor-native-biometric');
        NativeBiometric = biometricModule.NativeBiometric;

        const result: BiometryResult = await NativeBiometric.isAvailable();
        
        setIsAvailable(result.isAvailable);
        
        // BiometryType: 1 = Touch ID / Fingerprint, 2 = Face ID
        if (result.biometryType === 2) {
          setBiometryType('face');
        } else if (result.biometryType === 1) {
          setBiometryType('fingerprint');
        } else {
          setBiometryType('none');
        }
      } catch (error) {
        console.log('Biometric not available:', error);
        setIsAvailable(false);
      } finally {
        setIsChecking(false);
      }
    };

    checkBiometricAvailability();
  }, [isNativePlatform]);

  const verifyIdentity = useCallback(async (reason?: string): Promise<boolean> => {
    if (!isAvailable || !NativeBiometric) {
      return false;
    }

    try {
      await NativeBiometric.verifyIdentity({
        reason: reason || 'Authenticate to continue',
        title: 'Kota Kings Authentication',
        subtitle: biometryType === 'face' ? 'Use Face ID' : 'Use your fingerprint',
        description: 'Verify your identity to access your account',
      });
      return true;
    } catch (error) {
      console.log('Biometric verification failed:', error);
      return false;
    }
  }, [isAvailable, biometryType]);

  const saveCredentials = useCallback(async (email: string, password: string): Promise<boolean> => {
    if (!isAvailable || !NativeBiometric) {
      return false;
    }

    try {
      await NativeBiometric.setCredentials({
        username: email,
        password: password,
        server: 'app.kotakings.co.za',
      });
      return true;
    } catch (error) {
      console.log('Failed to save credentials:', error);
      return false;
    }
  }, [isAvailable]);

  const getCredentials = useCallback(async (): Promise<Credentials | null> => {
    if (!isAvailable || !NativeBiometric) {
      return null;
    }

    try {
      const credentials = await NativeBiometric.getCredentials({
        server: 'app.kotakings.co.za',
      });
      return credentials;
    } catch (error) {
      console.log('No saved credentials found:', error);
      return null;
    }
  }, [isAvailable]);

  const deleteCredentials = useCallback(async (): Promise<boolean> => {
    if (!NativeBiometric) {
      return false;
    }

    try {
      await NativeBiometric.deleteCredentials({
        server: 'app.kotakings.co.za',
      });
      return true;
    } catch (error) {
      console.log('Failed to delete credentials:', error);
      return false;
    }
  }, []);

  const hasStoredCredentials = useCallback(async (): Promise<boolean> => {
    const creds = await getCredentials();
    return creds !== null && !!creds.username && !!creds.password;
  }, [getCredentials]);

  return {
    isAvailable,
    isChecking,
    biometryType,
    isNativePlatform,
    verifyIdentity,
    saveCredentials,
    getCredentials,
    deleteCredentials,
    hasStoredCredentials,
  };
};
