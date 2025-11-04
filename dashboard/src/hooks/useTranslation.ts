import { useState, useEffect } from 'react';
import { Language, t as translate, getCurrentLanguage, setCurrentLanguage } from '@/utils/i18n';

// Custom event for language changes
const LANGUAGE_CHANGE_EVENT = 'languageChange';

/**
 * Hook for using translations in components
 */
export function useTranslation() {
  const [language, setLanguage] = useState<Language>(getCurrentLanguage());

  useEffect(() => {
    // Listen for custom language change events
    const handleLanguageChange = (e: Event) => {
      const customEvent = e as CustomEvent<{ language: Language }>;
      const newLanguage = customEvent.detail?.language || getCurrentLanguage();
      setLanguage(newLanguage);
    };

    window.addEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);
    return () => window.removeEventListener(LANGUAGE_CHANGE_EVENT, handleLanguageChange);
  }, []);

  const changeLanguage = (newLang: Language) => {
    setCurrentLanguage(newLang);
    setLanguage(newLang);
    // Dispatch custom event to notify all components
    window.dispatchEvent(new CustomEvent(LANGUAGE_CHANGE_EVENT, { detail: { language: newLang } }));
  };

  const t = (key: string, params?: Record<string, string | number>): string => {
    return translate(key, language, params);
  };

  return {
    t,
    language,
    changeLanguage,
    isUzbek: language === 'uz',
    isEnglish: language === 'en',
  };
}
