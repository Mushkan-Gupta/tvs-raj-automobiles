import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from './supabaseClient';

const AuthContext = createContext();

const STAFF_ACCOUNT_ERROR = 'Staff accounts cannot use customer login. Please use Staff Login.';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Track the current verified customer user ID and avoid wiping the staff rejection message on local signOut.
  const currentUserIdRef = useRef(null);
  const staffRejectedRef = useRef(false);

  const clearError = useCallback(() => {
    staffRejectedRef.current = false;
    setError(null);
  }, []);

  useEffect(() => {
    let mounted = true;

    async function verifyCustomerUser(sessionUser) {
      if (!sessionUser) {
        currentUserIdRef.current = null;
        if (mounted) {
          setUser(null);
          setLoading(false);
        }
        return;
      }

      if (mounted) {
        setLoading(true);
      }

      try {
        const { data, error: roleError } = await supabase
          .from('user_roles')
          .select('role')
          .eq('id', sessionUser.id)
          .maybeSingle();

        if (roleError) throw roleError;

        // Staff accounts must use the separate staff portal login, not customer auth.
        if (data) {
          staffRejectedRef.current = true;
          currentUserIdRef.current = null;
          if (mounted) {
            setUser(null);
            setError(STAFF_ACCOUNT_ERROR);
            setLoading(false);
          }
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore
          }
          return;
        }

        staffRejectedRef.current = false;
        currentUserIdRef.current = sessionUser.id;
        if (mounted) {
          setUser(sessionUser);
          setError(null);
          setLoading(false);
        }
      } catch (err) {
        console.error('[AuthContext] Error verifying customer session:', err);
        // A rejected token (401) means the saved login is broken: clear it locally
        // so the visitor is treated as signed out instead of failing every request.
        if (err?.status === 401 || err?.code === 'PGRST301' || /jwt/i.test(String(err?.message || ''))) {
          currentUserIdRef.current = null;
          try {
            await supabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore
          }
          if (mounted) {
            setUser(null);
            setLoading(false);
          }
          return;
        }
        currentUserIdRef.current = sessionUser.id;
        if (mounted) {
          setUser(sessionUser);
          setLoading(false);
        }
      }
    }

    // 1. Initial session check on mount
    supabase.auth.getSession()
      .then(({ data }) => {
        const sessionUser = data?.session?.user;
        if (sessionUser) {
          verifyCustomerUser(sessionUser);
        } else {
          if (mounted) setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('[AuthContext] Auth session error:', err);
        if (mounted) setLoading(false);
      });

    // 2. Listen for customer auth changes
    const { data: authListener } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        const sessionUser = session?.user;

        if (event === 'INITIAL_SESSION') {
          return;
        }

        if (event === 'TOKEN_REFRESHED') {
          if (sessionUser && sessionUser.id === currentUserIdRef.current && mounted) {
            setUser(sessionUser);
          }
          return;
        }

        if (event === 'SIGNED_OUT' || !sessionUser) {
          currentUserIdRef.current = null;
          if (mounted) {
            setUser(null);
            if (staffRejectedRef.current) {
              staffRejectedRef.current = false;
            } else {
              setError(null);
            }
            setLoading(false);
          }
          return;
        }

        // Only verify if user id actually changed
        if (sessionUser.id !== currentUserIdRef.current) {
          verifyCustomerUser(sessionUser);
        } else if (mounted) {
          setUser(sessionUser);
        }
      }
    );

    return () => {
      mounted = false;
      if (authListener?.subscription) {
        authListener.subscription.unsubscribe();
      }
    };
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, error, clearError }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
