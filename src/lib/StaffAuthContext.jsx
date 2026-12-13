import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { staffSupabase } from './supabaseClient';

const StaffAuthContext = createContext();

// In-memory cache for staff roles keyed by user ID
const memoryRoleCache = new Map();

function getCachedRole(userId) {
  if (!userId) return null;
  if (memoryRoleCache.has(userId)) return memoryRoleCache.get(userId);
  try {
    const stored = sessionStorage.getItem(`auth_role_${userId}`);
    if (stored) {
      memoryRoleCache.set(userId, stored);
      return stored;
    }
  } catch {
    // ignore sessionStorage errors
  }
  return null;
}

function setCachedRole(userId, role) {
  if (!userId) return;
  if (role) {
    memoryRoleCache.set(userId, role);
    try {
      sessionStorage.setItem(`auth_role_${userId}`, role);
    } catch {
      // ignore sessionStorage errors
    }
  } else {
    memoryRoleCache.delete(userId);
    try {
      sessionStorage.removeItem(`auth_role_${userId}`);
    } catch {
      // ignore
    }
  }
}

export function StaffAuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Track the current staff user ID to detect actual account changes
  const currentUserIdRef = useRef(null);

  useEffect(() => {
    let mounted = true;

    async function fetchRoleForUser(sessionUser, shouldBlockWithLoading = false) {
      if (!sessionUser) {
        currentUserIdRef.current = null;
        if (mounted) {
          setUser(null);
          setRole(null);
          setLoading(false);
        }
        return;
      }

      currentUserIdRef.current = sessionUser.id;
      const cached = getCachedRole(sessionUser.id);

      // If we have a cached role, adopt it immediately so rendering is unblocked
      if (cached && mounted) {
        setUser(sessionUser);
        setRole(cached);
        setLoading(false);
      } else if (shouldBlockWithLoading && mounted) {
        setUser(sessionUser);
        setLoading(true);
      }

      try {
        const { data, error } = await staffSupabase
          .from('user_roles')
          .select('role')
          .eq('id', sessionUser.id)
          .maybeSingle();

        if (error) throw error;

        const fetchedRole = data?.role || null;

        // If the staff client holds a session with no row in user_roles, treat it as signed out.
        if (!fetchedRole) {
          setCachedRole(sessionUser.id, null);
          currentUserIdRef.current = null;
          try {
            await staffSupabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore
          }
          if (mounted) {
            setUser(null);
            setRole(null);
            setLoading(false);
          }
          return;
        }

        setCachedRole(sessionUser.id, fetchedRole);

        if (mounted) {
          setUser(sessionUser);
          setRole(fetchedRole);
          setLoading(false);
        }
      } catch (error) {
        console.error('[StaffAuthContext] Error fetching user role:', error);
        // A rejected token (401) means the saved login is broken: clear it locally.
        if (error?.status === 401 || error?.code === 'PGRST301' || /jwt/i.test(String(error?.message || ''))) {
          setCachedRole(sessionUser.id, null);
          currentUserIdRef.current = null;
          try {
            await staffSupabase.auth.signOut({ scope: 'local' });
          } catch {
            // ignore
          }
          if (mounted) {
            setUser(null);
            setRole(null);
            setLoading(false);
          }
          return;
        }
        if (mounted) {
          setUser(sessionUser);
          // If we had a cached role, keep it; otherwise set null
          if (!cached) setRole(null);
          setLoading(false);
        }
      }
    }

    // 1. Initial session check on mount
    staffSupabase.auth.getSession()
      .then(({ data }) => {
        const sessionUser = data?.session?.user;
        if (sessionUser) {
          const cached = getCachedRole(sessionUser.id);
          fetchRoleForUser(sessionUser, !cached);
        } else {
          if (mounted) setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('[StaffAuthContext] Auth session error:', err);
        if (mounted) setLoading(false);
      });

    // 2. Listen for staff auth changes
    const { data: authListener } = staffSupabase.auth.onAuthStateChange(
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
          if (currentUserIdRef.current) {
            setCachedRole(currentUserIdRef.current, null);
          }
          currentUserIdRef.current = null;
          if (mounted) {
            setUser(null);
            setRole(null);
            setLoading(false);
          }
          return;
        }

        // Only re-fetch role if user id actually changed
        if (sessionUser.id !== currentUserIdRef.current) {
          const cached = getCachedRole(sessionUser.id);
          fetchRoleForUser(sessionUser, !cached);
        } else {
          if (mounted) {
            setUser(sessionUser);
          }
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
    <StaffAuthContext.Provider value={{ user, role, loading }}>
      {children}
    </StaffAuthContext.Provider>
  );
}

export function useStaffAuth() {
  return useContext(StaffAuthContext);
}
