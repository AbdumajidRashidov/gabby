import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, Store, UtensilsCrossed, BarChart3, Phone, Settings as SettingsIcon, LogOut } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { path: '/', label: 'Dashboard', icon: Home },
  { path: '/orders', label: 'Orders', icon: ShoppingBag },
  { path: '/shops', label: 'Shops', icon: Store, adminOnly: true },
  { path: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/call-logs', label: 'Call Logs', icon: Phone },
  { path: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function Sidebar() {
  const location = useLocation();
  const { isSuperAdmin, logout } = useAuth();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6">
        <h2 className="text-2xl font-bold text-primary-600">Pizza Dashboard</h2>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems
          .filter((item) => !item.adminOnly || isSuperAdmin)
          .map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-100'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.label}</span>
              </Link>
            );
          })}
      </nav>

      <div className="p-4 border-t">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
