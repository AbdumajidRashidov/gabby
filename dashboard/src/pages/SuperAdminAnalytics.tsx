import { useOrders } from '@/hooks/useOrders';
import { useShops } from '@/hooks/useShops';
import { Card } from '@/components/ui/Card';
import { formatCurrency } from '@/utils/formatters';
import { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, DollarSign, ShoppingBag, Target } from 'lucide-react';

export function SuperAdminAnalytics() {
  const { data: ordersData, isLoading: ordersLoading } = useOrders({ limit: 1000 });
  const orders = ordersData?.orders || [];
  const { data: shops, isLoading: shopsLoading } = useShops();
  const [selectedPeriod, setSelectedPeriod] = useState<'7' | '30' | '90'>('30');

  const analytics = useMemo(() => {
    if (!orders || !shops) return null;

    const daysAgo = parseInt(selectedPeriod);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);
    startDate.setHours(0, 0, 0, 0);

    const filteredOrders = orders.filter((order: any) => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= startDate;
    });

    // Calculate metrics per shop
    const shopMetrics = shops.map((shop: any) => {
      const shopOrders = filteredOrders.filter((order: any) => order.shopId === shop._id);
      const totalRevenue = shopOrders.reduce((sum: number, order: any) => sum + (order.total || 0), 0);
      const completedOrders = shopOrders.filter((order: any) => order.status === 'delivered');
      const cancelledOrders = shopOrders.filter((order: any) => order.status === 'cancelled');
      const avgOrderValue = shopOrders.length > 0 ? totalRevenue / shopOrders.length : 0;
      const deliveryOrders = shopOrders.filter((order: any) => order.orderType === 'delivery');

      // Calculate week-over-week growth
      const lastWeekDate = new Date();
      lastWeekDate.setDate(lastWeekDate.getDate() - 7);
      const thisWeekOrders = shopOrders.filter((o: any) => new Date(o.createdAt) >= lastWeekDate);
      const lastWeekOrders = shopOrders.filter((o: any) => {
        const d = new Date(o.createdAt);
        const twoWeeksAgo = new Date();
        twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);
        return d >= twoWeeksAgo && d < lastWeekDate;
      });

      const thisWeekRevenue = thisWeekOrders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);
      const lastWeekRevenue = lastWeekOrders.reduce((sum: number, o: any) => sum + (o.total || 0), 0);
      const growth = lastWeekRevenue > 0 ? ((thisWeekRevenue - lastWeekRevenue) / lastWeekRevenue) * 100 : 0;

      return {
        shopId: shop._id,
        shopName: shop.name,
        totalOrders: shopOrders.length,
        totalRevenue,
        completedOrders: completedOrders.length,
        cancelledOrders: cancelledOrders.length,
        avgOrderValue,
        deliveryRate: shopOrders.length > 0 ? (deliveryOrders.length / shopOrders.length) * 100 : 0,
        successRate: shopOrders.length > 0 ? (completedOrders.length / shopOrders.length) * 100 : 0,
        cancellationRate: shopOrders.length > 0 ? (cancelledOrders.length / shopOrders.length) * 100 : 0,
        weekOverWeekGrowth: growth,
        isActive: shop.settings?.acceptingOrders || false,
      };
    });

    // Sort by revenue
    const sortedByRevenue = [...shopMetrics].sort((a, b) => b.totalRevenue - a.totalRevenue);
    const sortedByOrders = [...shopMetrics].sort((a, b) => b.totalOrders - a.totalOrders);
    const sortedByGrowth = [...shopMetrics].sort((a, b) => b.weekOverWeekGrowth - a.weekOverWeekGrowth);

    // Calculate totals
    const totalRevenue = shopMetrics.reduce((sum, s) => sum + s.totalRevenue, 0);
    const totalOrders = shopMetrics.reduce((sum, s) => sum + s.totalOrders, 0);
    const avgSuccessRate = shopMetrics.reduce((sum, s) => sum + s.successRate, 0) / shopMetrics.length;

    return {
      shopMetrics,
      sortedByRevenue,
      sortedByOrders,
      sortedByGrowth,
      totalRevenue,
      totalOrders,
      avgSuccessRate,
      period: daysAgo,
    };
  }, [orders, shops, selectedPeriod]);

  const isLoading = ordersLoading || shopsLoading;

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return <div className="p-8">No data available</div>;
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Multi-Shop Analytics</h1>
          <p className="text-gray-500 mt-1">Compare performance across all shops</p>
        </div>
        <div className="flex gap-2">
          {(['7', '30', '90'] as const).map((period) => (
            <button
              key={period}
              onClick={() => setSelectedPeriod(period)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedPeriod === period
                  ? 'bg-purple-600 text-white'
                  : 'bg-white text-gray-700 hover:bg-purple-50 border border-gray-300'
              }`}
            >
              {period} Days
            </button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {formatCurrency(analytics.totalRevenue)}
              </p>
              <p className="text-sm text-gray-600 mt-1">Last {analytics.period} days</p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Orders</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{analytics.totalOrders}</p>
              <p className="text-sm text-gray-600 mt-1">Across all shops</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Avg Success Rate</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {analytics.avgSuccessRate.toFixed(1)}%
              </p>
              <p className="text-sm text-gray-600 mt-1">Order completion</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <Target className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Revenue Leaderboard */}
      <Card title="Revenue Leaderboard" subtitle="Top performing shops by revenue">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Rank</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Shop</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Revenue</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Orders</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Avg Order</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Success</th>
              </tr>
            </thead>
            <tbody>
              {analytics.sortedByRevenue.map((shop: any, index: number) => (
                <tr
                  key={shop.shopId}
                  className="border-b border-gray-100 hover:bg-purple-50 transition-colors"
                >
                  <td className="py-3 px-4">
                    <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                      {index + 1}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div>
                      <p className="font-semibold text-gray-900">{shop.shopName}</p>
                      <p className="text-sm text-gray-500">
                        {shop.isActive ? (
                          <span className="text-green-600">Active</span>
                        ) : (
                          <span className="text-red-600">Inactive</span>
                        )}
                      </p>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-semibold text-gray-900">
                    {formatCurrency(shop.totalRevenue)}
                  </td>
                  <td className="py-3 px-4 text-right text-gray-700">{shop.totalOrders}</td>
                  <td className="py-3 px-4 text-right text-gray-700">
                    {formatCurrency(shop.avgOrderValue)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <span
                      className={`inline-block px-2 py-1 rounded text-sm font-medium ${
                        shop.successRate >= 80
                          ? 'bg-green-100 text-green-700'
                          : shop.successRate >= 60
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {shop.successRate.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Growth Analysis */}
      <Card title="Week-over-Week Growth" subtitle="Revenue growth in the last 7 days">
        <div className="space-y-4">
          {analytics.sortedByGrowth.map((shop: any) => (
            <div
              key={shop.shopId}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg"
            >
              <div className="flex-1">
                <p className="font-semibold text-gray-900">{shop.shopName}</p>
                <p className="text-sm text-gray-500">
                  {shop.totalOrders} orders • {formatCurrency(shop.totalRevenue)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {shop.weekOverWeekGrowth >= 0 ? (
                  <TrendingUp className="w-5 h-5 text-green-600" />
                ) : (
                  <TrendingDown className="w-5 h-5 text-red-600" />
                )}
                <span
                  className={`text-lg font-bold ${
                    shop.weekOverWeekGrowth >= 0 ? 'text-green-600' : 'text-red-600'
                  }`}
                >
                  {shop.weekOverWeekGrowth >= 0 ? '+' : ''}
                  {shop.weekOverWeekGrowth.toFixed(1)}%
                </span>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Performance Metrics Comparison */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Delivery vs Collection" subtitle="Order type distribution by shop">
          <div className="space-y-3">
            {analytics.shopMetrics.map((shop: any) => (
              <div key={shop.shopId}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">{shop.shopName}</span>
                  <span className="text-gray-500">{shop.deliveryRate.toFixed(0)}% delivery</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-purple-600 h-2 rounded-full transition-all"
                    style={{ width: `${shop.deliveryRate}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card title="Cancellation Rates" subtitle="Order cancellation by shop">
          <div className="space-y-3">
            {analytics.shopMetrics.map((shop: any) => (
              <div key={shop.shopId}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-700">{shop.shopName}</span>
                  <span className="text-gray-500">
                    {shop.cancelledOrders} cancelled ({shop.cancellationRate.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      shop.cancellationRate > 15
                        ? 'bg-red-600'
                        : shop.cancellationRate > 10
                        ? 'bg-yellow-600'
                        : 'bg-green-600'
                    }`}
                    style={{ width: `${Math.min(shop.cancellationRate * 5, 100)}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
