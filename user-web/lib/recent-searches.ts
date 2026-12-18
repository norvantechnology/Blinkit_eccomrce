const RECENT_STORAGE_KEY = 'tapi_recent_searches';

export function readLocalRecent(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

export function saveLocalRecent(term: string): string[] {
  const clean = term.trim();
  if (!clean || typeof window === 'undefined') return readLocalRecent();
  const prev = readLocalRecent().filter((item) => item.toLowerCase() !== clean.toLowerCase());
  const next = [...prev, clean].slice(-10);
  try {
    window.localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export function clearLocalRecent() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECENT_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}
