import { useState, useEffect } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from './supabaseClient';

/**
 * Hook for customer-facing pages.
 *
 * Returns:
 *  - user:            the Supabase auth user (or null)
 *  - isCustomer:      true when signed in on the customer client
 *  - profile:         the public.profiles row (or null)
 *  - profileComplete: true when full_name, phone, city, and area are filled
 *  - profileLoaded:   true once the profile fetch has finished (even when no row exists)
 *  - loading:         true while auth or profile data is still loading
 */
export function useCustomer() {
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [loadedUserId, setLoadedUserId] = useState(null);

  const isCustomer = !!user;

  useEffect(() => {
    if (!user) {
      setProfile(null);
      setLoadedUserId(null);
      setProfileLoading(false);
      return;
    }

    let mounted = true;
    const targetUserId = user.id;
    setProfileLoading(true);

    supabase
      .from('profiles')
      .select('*')
      .eq('id', targetUserId)
      .maybeSingle()
      .then(({ data }) => {
        if (mounted) {
          setProfile(data || null);
          setLoadedUserId(targetUserId);
          setProfileLoading(false);
        }
      })
      .catch(() => {
        if (mounted) {
          setProfile(null);
          setLoadedUserId(targetUserId);
          setProfileLoading(false);
        }
      });

    return () => {
      mounted = false;
    };
  }, [user]);

  const profileComplete = !!(
    profile?.full_name?.trim() &&
    profile?.phone?.trim() &&
    profile?.city?.trim() &&
    profile?.area?.trim()
  );
  const profileLoaded = !!user && !profileLoading && loadedUserId === user.id;

  return {
    user,
    isCustomer,
    profile,
    profileComplete,
    profileLoaded,
    loading: authLoading || profileLoading,
  };
}

export default useCustomer;

