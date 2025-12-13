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

// Local storage key for web credentials (encrypted in production, simplified here)
const WEB_CREDENTIALS_KEY = 'kota_kings_biometric_creds';

export const useBiometricAuth = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [isChecking, setIsChecking] = useState(true);
  const [biometryType, setBiometryType] = useState<'fingerprint' | 'face' | 'none'>('none');

  // Determine if we're running inside a native Capacitor shell (Android/iOS)
  const platform = Capacitor.getPlatform();
  const isNativePlatform = platform === 'android' || platform === 'ios';

  // Check if WebAuthn is available in the browser
  const isWebAuthnAvailable = typeof window !== 'undefined' && 
    window.PublicKeyCredential !== undefined &&
    typeof window.PublicKeyCredential === 'function';

  useEffect(() => {
    const checkBiometricAvailability = async () => {
      // For native platforms, use Capacitor plugin
      if (isNativePlatform) {
        try {
          const biometricModule = await import('capacitor-native-biometric');
          NativeBiometric = biometricModule.NativeBiometric;

          const result: BiometryResult = await NativeBiometric.isAvailable();
          
          setIsAvailable(result.isAvailable);
          
          if (result.biometryType === 2) {
            setBiometryType('face');
          } else if (result.biometryType === 1) {
            setBiometryType('fingerprint');
          } else {
            setBiometryType('fingerprint'); // Default to fingerprint
          }
        } catch (error) {
          console.log('Native biometric not available:', error);
          setIsAvailable(false);
        } finally {
          setIsChecking(false);
        }
        return;
      }

      // For web, check WebAuthn/platform authenticator support
      if (isWebAuthnAvailable) {
        try {
          // Check if platform authenticator (fingerprint/face) is available
          const available = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
          setIsAvailable(available);
          setBiometryType('fingerprint'); // Generic for web
        } catch (error) {
          console.log('WebAuthn check failed:', error);
          setIsAvailable(false);
        }
      } else {
        setIsAvailable(false);
      }
      
      setIsChecking(false);
    };

    checkBiometricAvailability();
  }, [isNativePlatform, isWebAuthnAvailable]);

  const verifyIdentity = useCallback(async (reason?: string): Promise<boolean> => {
    // Native platform verification
    if (isNativePlatform && NativeBiometric) {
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
    }

    // Web platform verification using WebAuthn
    if (!isNativePlatform && isWebAuthnAvailable) {
      try {
        // Create a simple challenge for authentication
        const challenge = new Uint8Array(32);
        crypto.getRandomValues(challenge);

        // Check if we have a stored credential ID
        const storedCredId = localStorage.getItem('kota_kings_cred_id');
        
        if (storedCredId) {
          // Use existing credential
          const credential = await navigator.credentials.get({
            publicKey: {
              challenge,
              timeout: 60000,
              userVerification: 'required',
              allowCredentials: [{
                id: Uint8Array.from(atob(storedCredId), c => c.charCodeAt(0)),
                type: 'public-key',
              }],
            },
          });
          return credential !== null;
        } else {
          // Create new credential for first-time setup
          const credential = await navigator.credentials.create({
            publicKey: {
              challenge,
              rp: {
                name: 'Kota Kings SA',
                id: window.location.hostname,
              },
              user: {
                id: new Uint8Array(16),
                name: 'user@kotakings.co.za',
                displayName: 'Kota Kings User',
              },
              pubKeyCredParams: [
                { alg: -7, type: 'public-key' },
                { alg: -257, type: 'public-key' },
              ],
              timeout: 60000,
              authenticatorSelection: {
                authenticatorAttachment: 'platform',
                userVerification: 'required',
              },
            },
          });

          if (credential && 'rawId' in credential) {
            // Store credential ID for future use
            const credId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId as ArrayBuffer)));
            localStorage.setItem('kota_kings_cred_id', credId);
            return true;
          }
        }
        return false;
      } catch (error) {
        console.log('WebAuthn verification failed:', error);
        return false;
      }
    }

    return false;
  }, [isNativePlatform, isWebAuthnAvailable, biometryType]);

  const saveCredentials = useCallback(async (email: string, password: string): Promise<boolean> => {
    if (isNativePlatform && NativeBiometric) {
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
    }

    // For web, store encrypted credentials (simplified - in production use proper encryption)
    if (!isNativePlatform) {
      try {
        const encoded = btoa(JSON.stringify({ username: email, password }));
        localStorage.setItem(WEB_CREDENTIALS_KEY, encoded);
        return true;
      } catch (error) {
        console.log('Failed to save web credentials:', error);
        return false;
      }
    }

    return false;
  }, [isNativePlatform]);

  const getCredentials = useCallback(async (): Promise<Credentials | null> => {
    if (isNativePlatform && NativeBiometric) {
      try {
        const credentials = await NativeBiometric.getCredentials({
          server: 'app.kotakings.co.za',
        });
        return credentials;
      } catch (error) {
        console.log('No saved credentials found:', error);
        return null;
      }
    }

    // For web, retrieve from localStorage
    if (!isNativePlatform) {
      try {
        const encoded = localStorage.getItem(WEB_CREDENTIALS_KEY);
        if (encoded) {
          return JSON.parse(atob(encoded)) as Credentials;
        }
      } catch (error) {
        console.log('Failed to get web credentials:', error);
      }
    }

    return null;
  }, [isNativePlatform]);

  const deleteCredentials = useCallback(async (): Promise<boolean> => {
    if (isNativePlatform && NativeBiometric) {
      try {
        await NativeBiometric.deleteCredentials({
          server: 'app.kotakings.co.za',
        });
        return true;
      } catch (error) {
        console.log('Failed to delete credentials:', error);
        return false;
      }
    }

    // For web
    if (!isNativePlatform) {
      localStorage.removeItem(WEB_CREDENTIALS_KEY);
      localStorage.removeItem('kota_kings_cred_id');
      return true;
    }

    return false;
  }, [isNativePlatform]);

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
