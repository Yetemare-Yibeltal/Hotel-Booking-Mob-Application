import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { getSavedLanguage, saveLanguage, type AppLanguage } from '../store/languageStore';

import { translate } from '../i18n';

interface LanguageContextValue {
  language: AppLanguage;
  isLanguageReady: boolean;
  setLanguage: (language: AppLanguage) => Promise<void>;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

interface LanguageProviderProps {
  children: ReactNode;
}

export function LanguageProvider({ children }: LanguageProviderProps) {
  const [language, setCurrentLanguage] = useState<AppLanguage>('en');
  const [isLanguageReady, setIsLanguageReady] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function restoreLanguage() {
      const savedLanguage = await getSavedLanguage();

      if (mounted) {
        setCurrentLanguage(savedLanguage);
        setIsLanguageReady(true);
      }
    }

    void restoreLanguage();

    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (nextLanguage: AppLanguage) => {
    await saveLanguage(nextLanguage);
    setCurrentLanguage(nextLanguage);
  }, []);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>) => translate(language, key, params),
    [language],
  );

  const value = useMemo(
    () => ({
      language,
      isLanguageReady,
      setLanguage,
      t,
    }),
    [language, isLanguageReady, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error('useLanguage must be used inside LanguageProvider');
  }

  return context;
}
