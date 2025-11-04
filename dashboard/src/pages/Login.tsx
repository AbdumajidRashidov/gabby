import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getShops } from '@/api/shops';
import toast from 'react-hot-toast';
import { Store } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export function Login() {
  const { t } = useTranslation();
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

  const handleShopLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Temporarily set API key in localStorage so the API client can use it
      localStorage.setItem('apiKey', apiKey);

      // Validate API key by trying to fetch shops
      // This will fail if the API key is invalid
      const response = await getShops();

      if (response.success && response.shops.length > 0) {
        // Find the shop that matches this API key
        const shop = response.shops[0]; // In production, match by API key

        login(apiKey, 'shop_owner', shop._id);
        toast.success(t('login.loginSuccess'));
        navigate('/');
      } else {
        // Invalid - remove the temporary API key
        localStorage.removeItem('apiKey');
        toast.error(t('login.invalidApiKey'));
      }
    } catch (error: unknown) {
      // Remove the temporary API key on error
      localStorage.removeItem('apiKey');

      const err = error as { response?: { status?: number } };
      if (err?.response?.status === 401) {
        toast.error(t('login.invalidApiKey'));
      } else {
        toast.error(t('login.loginFailed'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary-100 rounded-full mb-4">
            <Store className="w-8 h-8 text-primary-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">🍕 {t('login.title')}</h1>
          <p className="text-gray-600 mt-2">{t('login.signInMessage')}</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <form onSubmit={handleShopLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                {t('login.shopApiKey')}
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder={t('login.enterApiKey')}
                required
              />
              <p className="mt-1 text-xs text-gray-500">
                {t('login.apiKeyHelper')}
              </p>
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              {t('login.loginAsShopOwner')}
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              {t('login.shopOwnerInfo')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
