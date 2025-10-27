import { useOrders } from '@/hooks/useOrders';
import { useShops } from '@/hooks/useShops';
import { Card } from '@/components/ui/Card';
import { Store, ShoppingBag, TrendingUp, Phone, DollarSign, Users, Activity } from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';
import { useMemo } from 'react';
import { Order, Shop } from '@/types';

export function SuperAdminDashboard() {
  const { data: ordersData, isLoading: ordersLoading } = useOrders({ limit: 1000 });
  const orders = ordersData?.orders || [];
  const { data: shops, isLoading: shopsLoading } = useShops();

  const metrics = useMemo(() => {
    if (!orders || !shops) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const todayOrders = orders.filter((order: Order) => {
      const orderDate = new Date(order.createdAt);
      return orderDate >= today;
    });

    const totalRevenue = orders.reduce((sum: number, order: Order) => sum + (order.total || 0), 0);
    const todayRevenue = todayOrders.reduce((sum: number, order: Order) => sum + (order.total || 0), 0);

    const activeOrders = orders.filter(
      (order: Order) => !['delivered', 'cancelled'].includes(order.status)
    ).length;

    const completedOrders = orders.filter((order: Order) => order.status === 'delivered').length;

    const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;

    const activeShops = shops.filter((shop: Shop) => shop.settings?.acceptingOrders).length;

    // Calculate revenue per shop
    const revenueByShop = shops.map((shop: Shop) => {
      const shopOrders = orders.filter((order: Order) => order.shopId === shop._id);
      const revenue = shopOrders.reduce((sum: number, order: Order) => sum + (order.total || 0), 0);
      return {
        shopId: shop._id,
        shopName: shop.name,
        revenue,
        orderCount: shopOrders.length,
      };
    }).sort((a, b) => b.revenue - a.revenue);

    // Get top performing shop
    const topShop = revenueByShop[0];

    return {
      totalShops: shops.length,
      activeShops,
      totalOrders: orders.length,
      todayOrders: todayOrders.length,
      totalRevenue,
      todayRevenue,
      activeOrders,
      completedOrders,
      avgOrderValue,
      topShop,
      revenueByShop: revenueByShop.slice(0, 5), // Top 5
    };
  }, [orders, shops]);

  const isLoading = ordersLoading || shopsLoading;

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-32 bg-gray-200 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!metrics) {
    return <div className="p-8">No data available</div>;
  }

  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">System Overview</h1>
        <p className="text-gray-500 mt-1">Monitor all shops and system-wide performance</p>
      </div>

      {/* Key Metrics - Top Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Shops</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{metrics.totalShops}</p>
              <p className="text-sm text-green-600 mt-1">
                {metrics.activeShops} active
              </p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <Store className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Revenue</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {formatCurrency(metrics.totalRevenue)}
              </p>
              <p className="text-sm text-gray-600 mt-1">
                Today: {formatCurrency(metrics.todayRevenue)}
              </p>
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
              <p className="text-3xl font-bold text-gray-900 mt-1">{metrics.totalOrders}</p>
              <p className="text-sm text-gray-600 mt-1">
                Today: {metrics.todayOrders}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <ShoppingBag className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Active Orders</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{metrics.activeOrders}</p>
              <p className="text-sm text-gray-600 mt-1">
                {metrics.completedOrders} completed
              </p>
            </div>
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <Activity className="w-6 h-6 text-orange-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Secondary Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Average Order Value</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">
                {formatCurrency(metrics.avgOrderValue)}
              </p>
            </div>
            <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
          <div className="text-sm text-gray-500">
            Across all {metrics.totalOrders} orders
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm font-medium text-gray-500">Top Performing Shop</p>
              <p className="text-xl font-bold text-gray-900 mt-1">
                {metrics.topShop?.shopName || 'N/A'}
              </p>
            </div>
            <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
              <Store className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
          <div className="text-sm text-gray-500">
            {formatCurrency(metrics.topShop?.revenue || 0)} • {metrics.topShop?.orderCount || 0} orders
          </div>
        </Card>
      </div>

      {/* Top Shops Leaderboard */}
      <Card title="Top Performing Shops" subtitle="By total revenue">
        <div className="space-y-4">
          {metrics.revenueByShop.map((shop: { shopId: string; shopName: string; revenue: number; orderCount: number }, index: number) => (
            <div
              key={shop.shopId}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-8 h-8 bg-purple-600 text-white rounded-full flex items-center justify-center font-bold">
                  {index + 1}
                </div>
                <div>
                  <p className="font-semibold text-gray-900">{shop.shopName}</p>
                  <p className="text-sm text-gray-500">{shop.orderCount} orders</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-lg font-bold text-gray-900">
                  {formatCurrency(shop.revenue)}
                </p>
              </div>
            </div>
          ))}
          {metrics.revenueByShop.length === 0 && (
            <div className="text-center py-8 text-gray-500">
              No shops data available
            </div>
          )}
        </div>
      </Card>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <div className="text-center">
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Users className="w-6 h-6 text-purple-600" />
            </div>
            <p className="text-sm font-medium text-gray-500">Total Customers</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {new Set(orders?.map((o: Order) => o.customerPhone)).size}
            </p>
          </div>
        </Card>

        <Card>
          <div className="text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Activity className="w-6 h-6 text-green-600" />
            </div>
            <p className="text-sm font-medium text-gray-500">Success Rate</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {metrics.totalOrders > 0
                ? Math.round((metrics.completedOrders / metrics.totalOrders) * 100)
                : 0}
              %
            </p>
          </div>
        </Card>

        <Card>
          <div className="text-center">
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Phone className="w-6 h-6 text-blue-600" />
            </div>
            <p className="text-sm font-medium text-gray-500">Avg Orders/Shop</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">
              {metrics.totalShops > 0
                ? Math.round(metrics.totalOrders / metrics.totalShops)
                : 0}
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
