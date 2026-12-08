import { useEffect, useState } from 'react';

import { useSession } from '@/auth/session';
import { fetchOptions } from '@/features/predict/api';

const listeners = new Set<() => void>();

/** Asks every mounted `useActiveModel` to refetch (e.g. after a retrain activates a new version). */
export function reloadActiveModel(): void {
  listeners.forEach((listener) => listener());
}

/**
 * Version of the active model, read from `GET /options` (`model_version`).
 * `version` is null while loading, when there is no active model (503) or on any other error.
 */
export function useActiveModel(): { version: number | null; reload: () => void } {
  const { token } = useSession();
  const [version, setVersion] = useState<number | null>(null);
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    const listener = () => setNonce((n) => n + 1);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchOptions(token).then(
      (options) => {
        if (!cancelled) setVersion(options.model_version);
      },
      () => {
        if (!cancelled) setVersion(null);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [token, nonce]);

  return { version: token ? version : null, reload: reloadActiveModel };
}
