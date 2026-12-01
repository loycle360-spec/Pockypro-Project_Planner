import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from 'expo-router';

type LoadState<T> =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; data: T };

export function useFocusedLoad<T>(read: () => Promise<T>) {
  const request = useRef(0);
  const focused = useRef(false);
  const [result, setResult] = useState<{ read: typeof read; state: LoadState<T> }>();

  const reload = useCallback(async () => {
    if (!focused.current) return;
    const current = ++request.current;
    setResult({ read, state: { status: 'loading' } });
    try {
      const data = await read();
      if (current === request.current) setResult({ read, state: { status: 'ready', data } });
    } catch {
      if (current === request.current) setResult({ read, state: { status: 'error' } });
    }
  }, [read]);

  useFocusEffect(useCallback(() => {
    focused.current = true;
    void reload();
    return () => {
      focused.current = false;
      request.current += 1;
    };
  }, [reload]));

  const state: LoadState<T> = result?.read === read ? result.state : { status: 'loading' };
  return { state, reload };
}
