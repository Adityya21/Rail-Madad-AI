"use client";

import { useEffect, useState } from "react";

/**
 * Component that runs once on app startup to clear any persistent auth data
 * This ensures manual login is required
 */
export function AuthStartupClear() {
  const [hasCleared, setHasCleared] = useState(false);

  useEffect(() => {
    // Only run once when the app starts
    const clearStoredAuth = () => {
      if (typeof window !== 'undefined' && !hasCleared) {
        try {
          // Clear localStorage
          const authKeys = [
            'auth-token',
            'auth_token', 
            'user',
            'userToken',
            'session',
            'adminToken',
            'accessToken'
          ];

          authKeys.forEach(key => {
            localStorage.removeItem(key);
            sessionStorage.removeItem(key);
          });

          // Clear any cookies by setting them to expire
          document.cookie = 'auth-token=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
          document.cookie = 'session=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';
          document.cookie = 'user=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/;';

          console.log('🧹 Client-side auth storage cleared');
          setHasCleared(true);
        } catch (error) {
          console.error('Error clearing client storage:', error);
          setHasCleared(true); // Continue even if error
        }
      }
    };

    // Clear immediately when component mounts
    clearStoredAuth();

    // Also clear when the page becomes visible (in case of tab switching)
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && !hasCleared) {
        clearStoredAuth();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [hasCleared]);

  // This component doesn't render anything visible
  return null;
}

export default AuthStartupClear;