import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, Store, UtensilsCrossed, BarChart3, Phone, Settings as SettingsIcon, LogOut, ChevronLeft, ChevronRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useSidebar } from '@/contexts/SidebarContext';
import { useShop } from '@/hooks/useShops';
import { useTranslation } from '@/hooks/useTranslation';

const getNavItems = (t: (key: string) => string) => [
  { path: '/', label: t('nav.dashboard'), icon: Home },
  { path: '/orders', label: t('nav.orders'), icon: ShoppingBag },
  { path: '/shops', label: 'Shops', icon: Store, adminOnly: true },
  { path: '/menu', label: t('nav.menu'), icon: UtensilsCrossed },
  { path: '/analytics', label: t('nav.analytics'), icon: BarChart3 },
  { path: '/call-logs', label: t('nav.callLogs'), icon: Phone },
  { path: '/settings', label: t('nav.settings'), icon: SettingsIcon },
];

export function Sidebar() {
  const location = useLocation();
  const { isSuperAdmin, isShopOwner, user, logout } = useAuth();
  const { isCollapsed, toggleSidebar } = useSidebar();
  const { t } = useTranslation();

  // Fetch shop data if user is a shop owner
  const { data: shop } = useShop(user?.shopId || '');

  // Get nav items with translations
  const navItems = getNavItems(t);

  // Determine the title to display
  const getTitle = () => {
    if (isSuperAdmin) {
      return 'Pizza Dashboard';
    }
    if (isShopOwner && shop?.name) {
      return shop.name;
    }
    return 'Pizza Dashboard';
  };

  // Get initials for collapsed state
  const getInitials = () => {
    const title = getTitle();
    const words = title.split(' ');
    if (words.length >= 2) {
      return words[0][0] + words[1][0];
    }
    return title.substring(0, 2);
  };

  const handleLogout = () => {
    logout();
    window.location.href = '/login';
  };

  return (
    <div
      className={`bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ease-in-out z-50 ${
        isCollapsed ? 'w-20' : 'w-64'
      } ${!isCollapsed ? 'md:relative fixed inset-y-0 left-0' : ''}`}
    >
      {/* Header with toggle button */}
      <div className="p-6 relative">
        {!isCollapsed && (
          <h2 className="text-2xl font-bold text-primary-600 transition-opacity duration-300">
            {getTitle()}
          </h2>
        )}
        {isCollapsed && (
          <h2 className="text-2xl font-bold text-primary-600 text-center uppercase">
            {getInitials()}
          </h2>
        )}

        {/* Toggle button */}
        <button
          onClick={toggleSidebar}
          className="absolute -right-3 top-8 bg-white border border-gray-200 rounded-full p-1 shadow-md hover:shadow-lg transition-all duration-200 hover:bg-gray-50 z-10"
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isCollapsed ? (
            <ChevronRight className="w-4 h-4 text-gray-600" />
          ) : (
            <ChevronLeft className="w-4 h-4 text-gray-600" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 space-y-1 overflow-y-auto">
        {navItems
          .filter((item) => !item.adminOnly || isSuperAdmin)
          .map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-700 hover:bg-gray-100'
                } ${isCollapsed ? 'justify-center' : ''}`}
                title={isCollapsed ? item.label : undefined}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && (
                  <span className="font-medium whitespace-nowrap">{item.label}</span>
                )}
              </Link>
            );
          })}
      </nav>

      {/* Logout button */}
      <div className="p-4 border-t">
        <button
          onClick={handleLogout}
          className={`flex items-center gap-3 px-4 py-3 w-full rounded-lg text-gray-700 hover:bg-gray-100 transition-all duration-200 ${
            isCollapsed ? 'justify-center' : ''
          }`}
          title={isCollapsed ? 'Logout' : undefined}
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          {!isCollapsed && <span className="font-medium whitespace-nowrap">{t('nav.logout')}</span>}
        </button>
      </div>
    </div>
  );
}
