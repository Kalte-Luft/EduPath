import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { supabase } from '../../lib/supabase';

export const db = supabase;
export type Result<T> = { data: T | null; error: { message: string } | null };
export async function read<T>(request: PromiseLike<Result<unknown>>) {
  const result = await request;
  if (result.error) throw new Error(result.error.message);
  return result.data as T;
}

export function useData<T>(load: () => Promise<T>, keys: readonly unknown[]) {
  const request = useRef(load);
  request.current = load;
  const version = useRef(0);
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  const refresh = useCallback(async () => {
    const current = ++version.current;
    setState(old => ({ ...old, error: undefined, loading: true }));
    try {
      const data = await request.current();
      if (current === version.current) setState({ data, loading: false });
    } catch (e) {
      if (current === version.current) setState(old => ({ ...old, loading: false, error: message(e) }));
    }
  }, []);
  useFocusEffect(useCallback(() => {
    void refresh();
    return () => { version.current++; };
  }, [refresh, ...keys]));
  return { ...state, refresh };
}

export function message(error: unknown) {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function useAction() {
  const lock = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function run(action: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try { await action(); }
    catch (e) { setError(message(e)); }
    finally { lock.current = false; setBusy(false); }
  }
  return { busy, error, run };
}
