import { useEffect, useState } from 'react';
import { fetchFitEnabled, isApiConfigured } from '../services/api';

// One shared, memoised status check for the whole app (Navbar + FitSection).
// null = still checking. The feature stays hidden unless the backend answers
// "enabled", so a static deploy or a backend without an AI key never shows a
// dead section.
let status: Promise<boolean> | null = null;
const check = () => (status ??= isApiConfigured() ? fetchFitEnabled() : Promise.resolve(false));

export function useFitEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void check().then((v) => { if (alive) setEnabled(v); });
    return () => { alive = false; };
  }, []);
  return enabled;
}
