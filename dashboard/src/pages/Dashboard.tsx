import { useOrders } from '@/hooks/useOrders';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatOrderNumber } from '@/utils/formatters';
import { ShoppingBag, DollarSign, TrendingUp, Clock } from 'lucide-react';
import { PageError, EmptyState } from '@/components/ui/ErrorState';
import { useTranslation } from '@/hooks/useTranslation';

export function Dashboard() {
  const { t } = useTranslation();
  const { data: ordersData, isLoading, error, refetch } = useOrders({ limit: 100 });

  const orders = ordersData?.orders || [];

  const todayOrders = orders.filter(order => {
    const today = new Date().toDateString();
    return new Date(order.createdAt).toDateString() === today;
  });

  const todayRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = todayOrders.filter(o => o.status === 'pending');
  const avgOrderValue = todayRevenue / (todayOrders.length || 1);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (error) {
    return <PageError error={error as Error} onRetry={() => refetch()} />;
  }

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('dashboard.title')}</h1>
        <p className="text-gray-600 mt-1">{t('dashboard.welcome')}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('dashboard.todayOrders')}</p>
              <p className="text-3xl font-bold mt-2">{todayOrders.length}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <ShoppingBag className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('dashboard.revenue')}</p>
              <p className="text-3xl font-bold mt-2">{formatCurrency(todayRevenue)}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('dashboard.avgOrderValue')}</p>
              <p className="text-3xl font-bold mt-2">{formatCurrency(avgOrderValue)}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('orderStatus.pending')}</p>
              <p className="text-3xl font-bold mt-2 text-yellow-600">{pendingOrders.length}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card title={t('dashboard.recentOrders')} subtitle={`${todayOrders.length} ${t('orders.title').toLowerCase()}`}>
        {todayOrders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="w-16 h-16 text-gray-400" />}
            title={t('dashboard.noOrders')}
            message={t('orders.noOrders')}
          />
        ) : (
          <div className="space-y-3">
            {todayOrders.slice(0, 10).map((order) => (
              <div
                key={order._id}
                className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-lg">{formatOrderNumber(order.orderNumber)}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${
                      order.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                      order.status === 'delivered' ? 'bg-green-100 text-green-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {t(`orderStatus.${order.status}`)}
                    </span>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">{order.customerName}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold text-lg">{formatCurrency(order.total)}</div>
                  <div className="text-xs text-gray-500">{t(`orders.${order.orderType}`)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
