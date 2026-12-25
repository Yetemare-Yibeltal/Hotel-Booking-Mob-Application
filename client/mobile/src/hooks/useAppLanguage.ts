import { useLanguage } from '../providers/LanguageProvider';

export function useAppLanguage() {
  const { language, isLanguageReady, setLanguage, t } = useLanguage();

  return {
    language,
    isLanguageReady,
    setLanguage,
    t,
  };
}
