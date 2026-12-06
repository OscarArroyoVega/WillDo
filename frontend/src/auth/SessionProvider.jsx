import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../supabase.js';

const SessionContext = createContext(null);

export function SessionProvider({ children }) {
  const [session, setSession] = useState(null);
  // Stays true until the first getSession call finishes, so protected
  // screens do not flash the login page on reload.
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (active) setSession(data.session);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
    });

    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  async function signUp(email, password) {
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;
    if (data.session) setSession(data.session);
    return data;
  }

  async function signIn(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    setSession(data.session);
    return data;
  }

  async function signOut() {
    const { error } = await supabase.auth.signOut();
    // If Supabase could not be reached, still end the session in this browser.
    if (error) await supabase.auth.signOut({ scope: 'local' });
    setSession(null);
  }

  const value = {
    session,
    user: session?.user ?? null,
    accessToken: session?.access_token ?? null,
    signUp,
    signIn,
    signOut,
    loading,
  };

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const context = useContext(SessionContext);
  if (!context) throw new Error('useSession must be used inside <SessionProvider>.');
  return context;
}
