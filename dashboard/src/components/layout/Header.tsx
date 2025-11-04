import { format } from 'date-fns';
import { enGB, uz } from 'date-fns/locale';
import { useEffect, useState } from 'react';
import { useTranslation } from '@/hooks/useTranslation';
import { Globe } from 'lucide-react';

export function Header() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const { t, language, changeLanguage } = useTranslation();
  const [showLangMenu, setShowLangMenu] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Get locale based on current language
  const locale = language === 'uz' ? uz : enGB;

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold">{t('dashboard.welcome')}</h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-gray-600">
            {format(currentTime, 'EEEE, dd MMMM yyyy • HH:mm:ss', { locale })}
          </div>

          {/* Language Switcher */}
          <div className="relative">
            <button
              onClick={() => setShowLangMenu(!showLangMenu)}
              className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
              title={t('settings.language')}
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-medium">
                {language === 'en' ? '🇬🇧 EN' : '🇺🇿 UZ'}
              </span>
            </button>

            {showLangMenu && (
              <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                <button
                  onClick={() => {
                    changeLanguage('en');
                    setShowLangMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2 ${
                    language === 'en' ? 'bg-blue-50 text-blue-600' : ''
                  }`}
                >
                  <span>🇬🇧</span>
                  <span>{t('settings.english')}</span>
                </button>
                <button
                  onClick={() => {
                    changeLanguage('uz');
                    setShowLangMenu(false);
                  }}
                  className={`w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-2 ${
                    language === 'uz' ? 'bg-blue-50 text-blue-600' : ''
                  }`}
                >
                  <span>🇺🇿</span>
                  <span>{t('settings.uzbek')}</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
