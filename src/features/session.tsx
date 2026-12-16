import { Session } from '@supabase/supabase-js';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, message, read } from './data';
import { Preferences, Profile, defaultPreferences } from './model';

type Auth = {
  session: Session | null; profile: Profile | null; preferences: Preferences | null;
  ready: boolean; error: string; onboarding: boolean;
  login: (email: string, password: string) => Promise<void>; logout: () => Promise<void>;
  savePreferences: (changes: Partial<Preferences>) => Promise<void>;
  finishOnboarding: (changes: Partial<Preferences>) => Promise<void>;
  refresh: () => void;
};
const Context = createContext<Auth | null>(null);
export function useAuth() {
  const state = useContext(Context);
  if (!state) throw new Error('AuthProvider is required');
  return state;
}
const onboardingKey = (session: Session) => `edupath.onboarding.${session.user.id}`;
export function AuthProvider({children}: {children: ReactNode}) {
  const [session, setSession] = useState<Session | null>(null);
  const [account, setAccount] = useState<{ id: string; profile: Profile; preferences: Preferences } | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const [onboarding, setOnboarding] = useState(false);
  const id = session?.user.id;

  useEffect(() => {
    const listener = db.auth.onAuthStateChange((event, next) => {
      setSession(next);
      setAuthReady(true);
      if (event === 'SIGNED_IN') setSignedIn(true);
      if (event === 'SIGNED_OUT') {
        setAccount(null); setError(''); setSignedIn(false); setOnboarding(false);
      }
    });
    if (Platform.OS !== 'web' && AppState.currentState === 'active') void db.auth.startAutoRefresh();
    const lifecycle = AppState.addEventListener('change', state => {
      if (Platform.OS === 'web') return;
      if (state === 'active') void db.auth.startAutoRefresh();
      else void db.auth.stopAutoRefresh();
    });
    return () => { listener.data.subscription.unsubscribe(); lifecycle.remove(); void db.auth.stopAutoRefresh(); };
  }, []);

  useEffect(() => {
    if (!id || !session) return;
    let active = true;
    setLoading(true);
    setError('');
    const key = onboardingKey(session);
    Promise.all([
      read<Profile | null>(db.from('profiles').select('id,name,bio,avatar,role').eq('id', id).maybeSingle()),
      read<Preferences | null>(db.from('preferences').select('*').eq('user_id', id).maybeSingle()),
      AsyncStorage.getItem(key),
    ]).then(([profile, prefs, onboarded]) => {
      if (!active) return;
      if (!profile) throw new Error('Your account has no EduPath profile. Ask the demo owner to complete setup.');
      setAccount({ id, profile, preferences: prefs ?? defaultPreferences(id) });
      setOnboarding(profile.role === 'learner' && (signedIn || onboarded !== 'done'));
    }).catch(e => { if (active) setError(message(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id, revision, signedIn]);

  const current = account?.id === id ? account : null;
  async function savePreferences(changes: Partial<Preferences>) {
    if (!id || !current) return;
    const prefs = await read<Preferences>(db.from('preferences')
      .upsert({ user_id: id, ...changes }).select().single());
    setAccount(old => old?.id === id ? { ...old, preferences: prefs } : old);
  }
  async function finishOnboarding(changes: Partial<Preferences>) {
    if (!session) return;
    await savePreferences(changes);
    await AsyncStorage.setItem(onboardingKey(session), 'done');
    setSignedIn(false);
    setOnboarding(false);
  }
  async function login(email: string, password: string) {
    const { error } = await db.auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw new Error(error.message);
  }
  async function logout() {
    if (session) await AsyncStorage.removeItem(onboardingKey(session));
    const { error } = await db.auth.signOut({ scope: 'local' });
    if (error) throw new Error(error.message);
  }
  return <Context.Provider value={{ session, profile: current?.profile ?? null, preferences: current?.preferences ?? null,
    ready: authReady && (!id || (!loading && (!!current || !!error))), error, onboarding, login, logout, savePreferences, finishOnboarding,
    refresh: () => setRevision(n => n + 1),
  }}>{children}</Context.Provider>;
}
