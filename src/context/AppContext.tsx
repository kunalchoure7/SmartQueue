import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { apiFetch, setAuthToken } from '../lib/api.ts';
import { auth, signInWithGooglePopup, signOutFirebase } from '../lib/firebase.ts';
import { getLanguageDef, translate, type TranslationKeys } from '../shared/i18n.ts';
import type { CountryNode, OrganisationCategory, UserAccount } from '../shared/types.ts';

interface AccessibilitySettings {
  easyAccessMode: boolean;
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
}

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

interface AppContextValue {
  user: UserAccount | null;
  authLoading: boolean;
  language: string;
  setLanguage: (code: string) => void;
  t: (key: TranslationKeys) => string;
  accessibility: AccessibilitySettings;
  updateAccessibility: (patch: Partial<AccessibilitySettings>) => void;
  countries: CountryNode[];
  categories: OrganisationCategory[];
  refreshRegions: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<UserAccount>;
  registerWithEmail: (payload: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    isSeniorCitizen?: boolean;
  }) => Promise<{ user: UserAccount; devVerificationCode?: string; emailDeliveryStatus: string }>;
  loginWithGoogle: () => Promise<UserAccount>;
  claimBootstrapAdmin: (email: string, password: string, fullName?: string) => Promise<UserAccount>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  pwa: {
    isInstallable: boolean;
    isInstalled: boolean;
    isIOS: boolean;
    isOnline: boolean;
    install: () => Promise<boolean>;
  };
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = 'queueless_language';
const A11Y_STORAGE_KEY = 'queueless_a11y';

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [countries, setCountries] = useState<CountryNode[]>([]);
  const [categories, setCategories] = useState<OrganisationCategory[]>([]);
  const [languageOverrides, setLanguageOverrides] = useState<Record<string, Record<string, string>>>({});

  const [language, setLanguageState] = useState<string>(() => {
    try {
      return window.localStorage.getItem(LANG_STORAGE_KEY) || 'en';
    } catch {
      return 'en';
    }
  });

  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(() => {
    try {
      const saved = window.localStorage.getItem(A11Y_STORAGE_KEY);
      if (saved) return JSON.parse(saved) as AccessibilitySettings;
    } catch {
      // ignore
    }
    return { easyAccessMode: false, largeText: false, highContrast: false, reducedMotion: false };
  });

  // PWA install & online state
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  // Sync HTML dir, lang, and accessibility classes
  useEffect(() => {
    const def = getLanguageDef(language);
    document.documentElement.lang = def.code;
    document.documentElement.dir = def.dir;
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('ql-easy-access', accessibility.easyAccessMode);
    root.classList.toggle('ql-large-text', accessibility.largeText);
    root.classList.toggle('ql-high-contrast', accessibility.highContrast);
    root.classList.toggle('ql-reduced-motion', accessibility.reducedMotion);
    try {
      window.localStorage.setItem(A11Y_STORAGE_KEY, JSON.stringify(accessibility));
    } catch {
      // ignore
    }
  }, [accessibility]);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);
    setIsIOS(/iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase()));

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const refreshRegions = useCallback(async () => {
    try {
      const data = await apiFetch<{
        countries: CountryNode[];
        categories: OrganisationCategory[];
        languageOverrides: Record<string, Record<string, string>>;
      }>('/api/regions');
      setCountries(data.countries);
      setCategories(data.categories);
      setLanguageOverrides(data.languageOverrides || {});
    } catch (err) {
      console.error('Failed to load regions:', err);
    }
  }, []);

  useEffect(() => {
    void refreshRegions();
  }, [refreshRegions]);

  // Listen for Firebase Auth state on boot (for users already signed in with Google)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          const data = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/firebase-sync', {
            method: 'POST',
            body: { idToken },
          });
          setAuthToken(data.token);
          setUser(data.user);
        } catch (err) {
          console.error('Firebase session sync error:', err);
        }
      }
      setAuthLoading(false);
    });
    return () => unsub();
  }, []);

  const setLanguage = useCallback(
    (code: string) => {
      setLanguageState(code);
      if (user) {
        void apiFetch('/api/auth/profile', { method: 'PATCH', body: { language: code } }).catch(() => {});
      }
    },
    [user]
  );

  const updateAccessibility = useCallback(
    (patch: Partial<AccessibilitySettings>) => {
      setAccessibility((prev) => {
        const next = { ...prev, ...patch };
        if (user && typeof patch.easyAccessMode === 'boolean') {
          void apiFetch('/api/auth/profile', {
            method: 'PATCH',
            body: { easyAccessMode: patch.easyAccessMode },
          }).catch(() => {});
        }
        return next;
      });
    },
    [user]
  );

  const t = useCallback(
    (key: TranslationKeys) => translate(language, key, languageOverrides),
    [language, languageOverrides]
  );

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    const data = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/login', {
      method: 'POST',
      body: { email, password },
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const registerWithEmail = useCallback(
    async (payload: {
      email: string;
      password: string;
      fullName: string;
      phone?: string;
      isSeniorCitizen?: boolean;
    }) => {
      const data = await apiFetch<{
        token: string;
        user: UserAccount;
        devVerificationCode?: string;
        emailDeliveryStatus: string;
      }>('/api/auth/register', {
        method: 'POST',
        body: { ...payload, language },
      });
      setAuthToken(data.token);
      setUser(data.user);
      return {
        user: data.user,
        devVerificationCode: data.devVerificationCode,
        emailDeliveryStatus: data.emailDeliveryStatus,
      };
    },
    [language]
  );

  const loginWithGoogle = useCallback(async () => {
    const idToken = await signInWithGooglePopup();
    const data = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/firebase-sync', {
      method: 'POST',
      body: { idToken },
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const claimBootstrapAdmin = useCallback(async (email: string, password: string, fullName?: string) => {
    const data = await apiFetch<{ token: string; user: UserAccount }>('/api/auth/claim-admin', {
      method: 'POST',
      body: { email, password, fullName },
    });
    setAuthToken(data.token);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    await signOutFirebase();
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiFetch<{ user: UserAccount }>('/api/auth/me');
      setUser(data.user);
    } catch {
      // ignore
    }
  }, []);

  const installPwa = useCallback(async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  return (
    <AppContext.Provider
      value={{
        user,
        authLoading,
        language,
        setLanguage,
        t,
        accessibility,
        updateAccessibility,
        countries,
        categories,
        refreshRegions,
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        claimBootstrapAdmin,
        logout,
        refreshUser,
        pwa: {
          isInstallable: Boolean(deferredPrompt),
          isInstalled,
          isIOS,
          isOnline,
          install: installPwa,
        },
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
