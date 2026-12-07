import { useEffect, useState } from 'react';
import { fetchFitEnabled, isApiConfigured } from '../services/api';

// One shared, memoised status check for the whole app (Navbar + FitSection).
// null = still checking. The feature stays hidden unless the backend answers
// "enabled", so a static deploy or a backend without an AI key never shows a
// dead section.
//
// Free hosts (Render) put the backend to sleep and take up to a minute to wake
// it, so an unreachable backend is retried a few times before giving up.
const RETRIES = 4;
const RETRY_DELAY_MS = 8000;

async function resolveEnabled(): Promise<boolean> {
  if (!isApiConfigured()) return false;
  for (let attempt = 0; attempt < RETRIES; attempt++) {
    const answer = await fetchFitEnabled();
    if (answer !== null) return answer;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
  return false;
}

let status: Promise<boolean> | null = null;
const check = () => (status ??= resolveEnabled());

export function useFitEnabled(): boolean | null {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    void check().then((v) => { if (alive) setEnabled(v); });
    return () => { alive = false; };
  }, []);
  return enabled;
}
