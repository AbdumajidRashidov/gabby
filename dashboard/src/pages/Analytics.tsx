import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useOrders } from '@/hooks/useOrders';
import { formatCurrency } from '@/utils/formatters';
import { BarChart3, TrendingUp, Pizza, Clock, Calendar } from 'lucide-react';
import { format, subDays, startOfDay } from 'date-fns';
import { useTranslation } from '@/hooks/useTranslation';

type TimeRange = '7days' | '30days' | '90days';

export function Analytics() {
  const { t } = useTranslation();
  const { data: ordersData, isLoading } = useOrders({ limit: 1000 }); // Get more for analytics
  const [timeRange, setTimeRange] = useState<TimeRange>('30days');

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const allOrders = ordersData?.orders || [];

  // Filter orders by time range
  const daysMap = { '7days': 7, '30days': 30, '90days': 90 };
  const days = daysMap[timeRange];
  const startDate = startOfDay(subDays(new Date(), days));

  const orders = allOrders.filter((order) => {
    const orderDate = new Date(order.createdAt);
    return orderDate >= startDate;
  });

  // Calculate metrics
  const totalRevenue = orders.reduce((sum, order) => sum + order.total, 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalRevenue / (totalOrders || 1);

  const deliveryOrders = orders.filter((o) => o.orderType === 'delivery').length;
  const collectionOrders = orders.filter((o) => o.orderType === 'collection').length;

  // Popular items
  const itemCounts: Record<string, number> = {};
  orders.forEach((order) => {
    order.items.forEach((item) => {
      const key = `${item.name}${item.size ? ` (${item.size})` : ''}`;
      itemCounts[key] = (itemCounts[key] || 0) + item.quantity;
    });
  });

  const popularItems = Object.entries(itemCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  // Revenue by day
  const revenueByDay: Record<string, number> = {};
  orders.forEach((order) => {
    const day = format(new Date(order.createdAt), 'MMM dd');
    revenueByDay[day] = (revenueByDay[day] || 0) + order.total;
  });

  const revenueChart = Object.entries(revenueByDay).slice(-14); // Last 14 days

  // Peak hours
  const hourCounts: Record<number, number> = {};
  orders.forEach((order) => {
    const hour = new Date(order.createdAt).getHours();
    hourCounts[hour] = (hourCounts[hour] || 0) + 1;
  });

  const peakHours = Object.entries(hourCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)
    .map(([hour, count]) => ({
      hour: `${hour}:00`,
      count,
    }));

  const maxRevenue = Math.max(...revenueChart.map(([, v]) => v), 1);

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('analytics.title')}</h1>
          <p className="text-gray-600 mt-1">{t('analytics.subtitle')}</p>
        </div>

        <div className="flex space-x-2">
          <Button
            variant={timeRange === '7days' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('7days')}
          >
            {t('analytics.7days')}
          </Button>
          <Button
            variant={timeRange === '30days' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('30days')}
          >
            {t('analytics.30days')}
          </Button>
          <Button
            variant={timeRange === '90days' ? 'primary' : 'secondary'}
            size="sm"
            onClick={() => setTimeRange('90days')}
          >
            {t('analytics.90days')}
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('analytics.totalRevenue')}</p>
              <p className="text-3xl font-bold mt-2 text-green-600">
                {formatCurrency(totalRevenue)}
              </p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <TrendingUp className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('analytics.totalOrders')}</p>
              <p className="text-3xl font-bold mt-2">{totalOrders}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <BarChart3 className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('analytics.avgOrderValue')}</p>
              <p className="text-3xl font-bold mt-2">{formatCurrency(avgOrderValue)}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <Pizza className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm text-gray-600">{t('analytics.deliveryRate')}</p>
              <p className="text-3xl font-bold mt-2">
                {totalOrders > 0 ? Math.round((deliveryOrders / totalOrders) * 100) : 0}%
              </p>
            </div>
            <div className="p-3 bg-orange-100 rounded-lg">
              <Calendar className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue Chart */}
      <Card title={t('analytics.revenueTrend')} subtitle={t('analytics.lastDays', { count: revenueChart.length })}>
        <div className="h-64 flex items-end space-x-2 px-4">
          {revenueChart.map(([day, revenue]) => (
            <div key={day} className="flex-1 flex flex-col items-center justify-end space-y-2 h-full">
              <div
                className="w-full bg-primary-500 rounded-t hover:bg-primary-600 transition-colors cursor-pointer relative group min-h-[4px]"
                style={{ height: `${(revenue / maxRevenue) * 85}%` }}
                title={formatCurrency(revenue)}
              >
                <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                  {formatCurrency(revenue)}
                </div>
              </div>
              <span className="text-xs text-gray-600 text-center">{day}</span>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Popular Items */}
        <Card title={t('analytics.popularItems')} subtitle={t('analytics.topSelling')}>
          {popularItems.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Pizza className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{t('analytics.noData')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {popularItems.map((item, index) => (
                <div key={item.name} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3 flex-1 min-w-0">
                    <span className="flex-shrink-0 flex items-center justify-center w-6 h-6 rounded-full bg-primary-100 text-primary-700 text-sm font-semibold">
                      {index + 1}
                    </span>
                    <span className="text-gray-900 truncate">{item.name}</span>
                  </div>
                  <div className="flex items-center space-x-2 flex-shrink-0">
                    <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-primary-500"
                        style={{
                          width: `${(item.count / popularItems[0].count) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-gray-700 w-12 text-right">
                      {item.count}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Peak Hours */}
        <Card title={t('analytics.peakHours')} subtitle={t('analytics.busiestTimes')}>
          {peakHours.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Clock className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>{t('analytics.noData')}</p>
            </div>
          ) : (
            <div className="space-y-3">
              {peakHours.map((item) => (
                <div key={item.hour} className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <Clock className="w-5 h-5 text-gray-400" />
                    <span className="text-gray-900 font-medium">{item.hour}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className="w-32 h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500"
                        style={{
                          width: `${(item.count / peakHours[0].count) * 100}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-semibold text-gray-700 w-20 text-right">
                      {item.count} {t('analytics.orders')}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Order Type Distribution */}
        <Card title={t('analytics.orderTypes')} subtitle={t('analytics.deliveryVsCollection')}>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-700">{t('orders.delivery')}</span>
                <span className="font-semibold">
                  {deliveryOrders} ({totalOrders > 0 ? Math.round((deliveryOrders / totalOrders) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-500"
                  style={{
                    width: `${totalOrders > 0 ? (deliveryOrders / totalOrders) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-2">
                <span className="text-gray-700">{t('orders.collection')}</span>
                <span className="font-semibold">
                  {collectionOrders} ({totalOrders > 0 ? Math.round((collectionOrders / totalOrders) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-green-500"
                  style={{
                    width: `${totalOrders > 0 ? (collectionOrders / totalOrders) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Summary Stats */}
        <Card title={t('analytics.summary')} subtitle={t('analytics.lastDays', { count: days })}>
          <div className="space-y-3">
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">{t('analytics.totalOrders')}:</span>
              <span className="font-semibold">{totalOrders}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">{t('analytics.totalRevenue')}:</span>
              <span className="font-semibold">{formatCurrency(totalRevenue)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">{t('analytics.avgOrderValue')}:</span>
              <span className="font-semibold">{formatCurrency(avgOrderValue)}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200">
              <span className="text-gray-600">{t('analytics.deliveryOrders')}:</span>
              <span className="font-semibold">{deliveryOrders}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-gray-600">{t('analytics.collectionOrders')}:</span>
              <span className="font-semibold">{collectionOrders}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Empty State */}
      {totalOrders === 0 && (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <BarChart3 className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">{t('analytics.noDataPeriod')}</p>
            <p className="text-sm mt-2">{t('analytics.ordersWillAppear')}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
