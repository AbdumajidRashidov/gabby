import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import toast from 'react-hot-toast';
import { Shield } from 'lucide-react';

export function SuperAdminLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();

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
          <div className="inline-flex items-center justify-center w-16 h-16 bg-purple-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-purple-600" />
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Super Admin</h1>
          <p className="text-gray-600 mt-2">Sign in to manage the system</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <form onSubmit={handleAdminLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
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
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                placeholder="Admin password"
                required
                autoComplete="current-password"
              />
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              Login as Super Admin
            </Button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-xs text-gray-500">
              Super admin access only - Manage all shops and system settings
            </p>
            <a
              href="/login"
              className="text-sm text-primary-600 hover:text-primary-700 mt-2 inline-block"
            >
              Shop owner? Login here
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
