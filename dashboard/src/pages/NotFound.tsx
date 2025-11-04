import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useTranslation } from '@/hooks/useTranslation';

export function NotFound() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-900">{t('notFound.title')}</h1>
        <p className="text-xl text-gray-600 mt-4">{t('notFound.pageNotFound')}</p>
        <p className="text-gray-500 mt-2">{t('notFound.message')}</p>
        <Link to="/">
          <Button className="mt-6">{t('notFound.backToDashboard')}</Button>
        </Link>
      </div>
    </div>
  );
}
