import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { DEFAULT_LOCALE, DICTS, LOCALES, type Dict, type Locale } from './i18n';

/** Which side of the app the person is using. null = not chosen yet (show the welcome screen). */
export type Role = 'traveler' | 'guide';

type Prefs = {
  ready: boolean; // saved prefs have been read from the device
  role: Role | null;
  setRole: (role: Role | null) => void;
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Dict;
};

const KEY_ROLE = 'eodiga.role';
const KEY_LOCALE = 'eodiga.locale';

const PrefsContext = createContext<Prefs | null>(null);

async function read(key: string) {
  try {
    return await AsyncStorage.getItem(key);
  } catch {
    return null; // storage can be unavailable (private browsing etc.) — fall back to defaults
  }
}
function write(key: string, value: string | null) {
  (value == null ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, value)).catch(() => {});
}

export function PrefsProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [role, setRoleState] = useState<Role | null>(null);
  const [locale, setLocaleState] = useState<Locale>(DEFAULT_LOCALE);

  useEffect(() => {
    Promise.all([read(KEY_ROLE), read(KEY_LOCALE)]).then(([r, l]) => {
      if (r === 'traveler' || r === 'guide') setRoleState(r);
      if (l && (LOCALES as string[]).includes(l)) setLocaleState(l as Locale);
      setReady(true);
    });
  }, []);

  const setRole = useCallback((r: Role | null) => {
    setRoleState(r);
    write(KEY_ROLE, r);
  }, []);

  const setLocale = useCallback((l: Locale) => {
    setLocaleState(l);
    write(KEY_LOCALE, l);
  }, []);

  const value = useMemo(
    () => ({ ready, role, setRole, locale, setLocale, t: DICTS[locale] }),
    [ready, role, setRole, locale, setLocale],
  );
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>;
}

export function usePrefs() {
  const ctx = useContext(PrefsContext);
  if (!ctx) throw new Error('usePrefs must be used inside <PrefsProvider>');
  return ctx;
}

/** Shorthand for the current UI strings. */
export const useT = () => usePrefs().t;
