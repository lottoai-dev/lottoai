// contexts/AuthContext.tsx
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Session, User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { track } from '../lib/analytics';
import { logError } from '../lib/logger';
import { registerPushToken, unregisterPushToken } from '../lib/push-token';
import { supabase } from '../lib/supabase';

type AuthContextType = {
  /** Gerçek hesap. Misafir (anonim) oturumda null: hesap isteyen her kapı bunu kullanır. */
  user: User | null;
  session: Session | null;
  /** Misafir oturumu açık mı (kolon kaydı + bildirim için, hesap değil). */
  isGuest: boolean;
  isLoading: boolean;
  /** Oturum yoksa misafir oturumu açar. Kolon kaydı buna bağlı değildir (kolonlar telefonda). */
  ensureGuestSession: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  isGuest: false,
  isLoading: true,
  ensureGuestSession: async () => {},
  signOut: async () => {},
});

let guestSignInFlight: Promise<void> | null = null;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [sessionUser, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Mevcut oturumu kontrol et
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
      // _layout mount'ta registerPushToken oturumdan önce koşabilir; girişliyse burada yaz.
      if (session?.user) void registerPushToken();
    });

    // Oturum değişikliklerini dinle (giriş/çıkış)
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      setIsLoading(false);
      if (session?.user) void registerPushToken();
    });

    return () => subscription.unsubscribe();
  }, []);

  const ensureGuestSession = useCallback(async () => {
    if (guestSignInFlight) return guestSignInFlight;
    guestSignInFlight = (async () => {
      try {
        const { data: { session: current } } = await supabase.auth.getSession();
        if (current) return;
        const { error } = await supabase.auth.signInAnonymously();
        if (error) {
          logError('ensureGuestSession', error);
          return;
        }
        // Push kaydı onAuthStateChange → registerPushToken ile yapılır.
        track({ name: 'guest_session_started' });
      } catch (err) {
        logError('ensureGuestSession', err);
      } finally {
        guestSignInFlight = null;
      }
    })();
    return guestSignInFlight;
  }, []);

  const isGuest = !!sessionUser?.is_anonymous;
  const user = sessionUser && !sessionUser.is_anonymous ? sessionUser : null;

  const signOut = async () => {
    // Oturum açıkken silinmeli; sonrası RLS'e takılır.
    await unregisterPushToken();
    await supabase.auth.signOut();
    // Kullanıcıya ait lokal verileri temizle
    await AsyncStorage.multiRemove([
      'savedCoupons',
      'generationHistory',
    ]);
  };

  return (
    <AuthContext.Provider value={{ user, session, isGuest, isLoading, ensureGuestSession, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}