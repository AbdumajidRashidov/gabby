import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { getShops } from '@/api/shops';
import toast from 'react-hot-toast';
import { Shield, Store } from 'lucide-react';

type LoginMode = 'shop' | 'admin';

export function Login() {
  const [mode, setMode] = useState<LoginMode>('shop');
  const [apiKey, setApiKey] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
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
        toast.success('Logged in successfully');
        navigate('/');
      } else {
        // Invalid - remove the temporary API key
        localStorage.removeItem('apiKey');
        toast.error('Invalid API key');
      }
    } catch (error: any) {
      // Remove the temporary API key on error
      localStorage.removeItem('apiKey');

      if (error?.response?.status === 401) {
        toast.error('Invalid API key');
      } else {
        toast.error('Login failed. Please check your API key.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const adminUsername = import.meta.env.VITE_SUPER_ADMIN_USERNAME || 'admin';
      const adminPassword = import.meta.env.VITE_SUPER_ADMIN_PASSWORD || 'admin123';

      if (username === adminUsername && password === adminPassword) {
        // Use the backend super admin API key
        const superAdminApiKey = 'SUPER_ADMIN_SECRET_KEY_2024';
        login(superAdminApiKey, 'super_admin');
        toast.success('Logged in as Super Admin');
        navigate('/super-admin');
      } else {
        toast.error('Invalid admin credentials');
      }
    } catch (error) {
      toast.error('Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">🍕 Pizza Dashboard</h1>
          <p className="text-gray-600 mt-2">Sign in to manage your orders</p>
        </div>

        {/* Login Mode Selector */}
        <div className="bg-white rounded-lg shadow-md mb-4">
          <div className="grid grid-cols-2">
            <button
              onClick={() => setMode('shop')}
              className={`flex items-center justify-center gap-2 py-4 rounded-tl-lg transition-colors ${
                mode === 'shop'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Store className="w-5 h-5" />
              <span className="font-medium">Shop Owner</span>
            </button>
            <button
              onClick={() => setMode('admin')}
              className={`flex items-center justify-center gap-2 py-4 rounded-tr-lg transition-colors ${
                mode === 'admin'
                  ? 'bg-primary-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <Shield className="w-5 h-5" />
              <span className="font-medium">Super Admin</span>
            </button>
          </div>
        </div>

        {/* Login Forms */}
        <div className="bg-white rounded-lg shadow-md p-8">
          {mode === 'shop' ? (
            <form onSubmit={handleShopLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shop API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Enter your shop API key"
                  required
                />
                <p className="mt-1 text-xs text-gray-500">
                  Enter the API key from your shop settings
                </p>
              </div>

              <Button type="submit" className="w-full" loading={loading}>
                Login as Shop Owner
              </Button>
            </form>
          ) : (
            <form onSubmit={handleAdminLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Username
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Admin username"
                  required
                  autoComplete="username"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                  placeholder="Admin password"
                  required
                  autoComplete="current-password"
                />
              </div>

              <Button type="submit" className="w-full" loading={loading}>
                Login as Super Admin
              </Button>
            </form>
          )}

          <div className="mt-4 text-center">
            <p className="text-xs text-gray-500">
              {mode === 'shop'
                ? 'Shop owners: Use your API key to login'
                : 'Super admin: Manage all shops and system settings'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
