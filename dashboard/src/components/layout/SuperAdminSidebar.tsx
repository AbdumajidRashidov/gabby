import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Store,
  BarChart3,
  ShoppingBag,
  Phone,
  Activity,
  Settings as SettingsIcon,
  LogOut,
  Shield,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

const navItems = [
  { path: '/super-admin', label: 'Overview', icon: LayoutDashboard },
  { path: '/super-admin/shops', label: 'Shop Management', icon: Store },
  { path: '/super-admin/analytics', label: 'Multi-Shop Analytics', icon: BarChart3 },
  { path: '/super-admin/orders', label: 'All Orders', icon: ShoppingBag },
  { path: '/super-admin/call-logs', label: 'All Call Logs', icon: Phone },
  { path: '/super-admin/monitoring', label: 'System Monitoring', icon: Activity },
  { path: '/super-admin/settings', label: 'Admin Settings', icon: SettingsIcon },
];

export function SuperAdminSidebar() {
  const location = useLocation();
  const { logout } = useAuth();

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <div className="w-64 bg-white border-r border-purple-200 flex flex-col">
      <div className="p-6 bg-gradient-to-r from-purple-600 to-purple-700">
        <div className="flex items-center gap-2 text-white">
          <Shield className="w-6 h-6" />
          <h2 className="text-xl font-bold">Super Admin</h2>
        </div>
        <p className="text-purple-100 text-sm mt-1">Control Panel</p>
      </div>

      <nav className="flex-1 px-4 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-purple-100 text-purple-700 font-medium'
                  : 'text-gray-700 hover:bg-purple-50'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-purple-200">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-gray-700 hover:bg-purple-50 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
