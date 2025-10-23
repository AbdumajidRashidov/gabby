import { useState, useMemo } from 'react';
import {
  Store,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Eye,
  EyeOff,
  AlertCircle,
  CheckCircle,
  Search,
} from 'lucide-react';
import { useShops, useCreateShop, useUpdateShop, useDeleteShop } from '../hooks/useShops';
import { useOrders } from '../hooks/useOrders';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { formatPhone } from '../utils/formatters';
import { Shop, Order, ShopWithMetrics } from '../types';
import { createShopSchema, validateForm } from '../utils/validation';
import toast from 'react-hot-toast';

export function SuperAdminShops() {
  const { data: shops, isLoading: shopsLoading } = useShops();
  const { data: ordersData, isLoading: ordersLoading } = useOrders({ limit: 1000 });
  const orders = ordersData?.orders || [];
  const createShopMutation = useCreateShop();
  const updateShopMutation = useUpdateShop();
  const deleteShopMutation = useDeleteShop();

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingShop, setEditingShop] = useState<Shop | null>(null);
  const [visibleApiKeys, setVisibleApiKeys] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    ownerMobile: '',
    deliveryAreas: '',
    minimumDeliveryOrder: '10.00',
    deliveryFee: '2.50',
    estimatedDeliveryTime: '45',
    estimatedCollectionTime: '20',
  });

  const [createdShop, setCreatedShop] = useState<{
    id: string;
    name: string;
    apiKey: string;
  } | null>(null);

  // Calculate shop health metrics
  const shopsWithMetrics = useMemo<ShopWithMetrics[]>(() => {
    if (!shops || !orders) return [];

    const last7Days = new Date();
    last7Days.setDate(last7Days.getDate() - 7);

    return shops.map((shop: Shop): ShopWithMetrics => {
      const shopOrders = orders.filter((order: Order) => order.shopId === shop._id);
      const recentOrders = shopOrders.filter(
        (order: Order) => new Date(order.createdAt) >= last7Days
      );

      const totalRevenue = shopOrders.reduce((sum: number, order: Order) => sum + (order.total || 0), 0);
      const recentRevenue = recentOrders.reduce(
        (sum: number, order: Order) => sum + (order.total || 0),
        0
      );

      const completedOrders = shopOrders.filter((o: Order) => o.status === 'delivered').length;
      const successRate = shopOrders.length > 0 ? (completedOrders / shopOrders.length) * 100 : 0;

      const activeOrders = shopOrders.filter(
        (o: Order) => !['delivered', 'cancelled'].includes(o.status)
      ).length;

      // Health score calculation
      let healthScore = 0;
      if (shop.settings?.acceptingOrders) healthScore += 40;
      if (recentOrders.length > 0) healthScore += 30;
      if (successRate >= 80) healthScore += 30;
      else if (successRate >= 60) healthScore += 15;

      let healthStatus: 'healthy' | 'warning' | 'critical';
      if (healthScore >= 70) healthStatus = 'healthy';
      else if (healthScore >= 40) healthStatus = 'warning';
      else healthStatus = 'critical';

      return {
        ...shop,
        metrics: {
          totalOrders: shopOrders.length,
          recentOrders: recentOrders.length,
          totalRevenue,
          recentRevenue,
          successRate,
          activeOrders,
          healthScore,
          healthStatus,
        },
      };
    });
  }, [shops, orders]);

  // Filter and search
  const filteredShops = useMemo<ShopWithMetrics[]>(() => {
    return shopsWithMetrics.filter((shop: ShopWithMetrics) =>
      shop.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shop.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      shop.phone.includes(searchQuery)
    );
  }, [shopsWithMetrics, searchQuery]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormErrors({});

    // Validate form data
    const validation = validateForm(createShopSchema, formData);

    if (!validation.success) {
      setFormErrors(validation.errors);
      toast.error('Please fix the validation errors');
      return;
    }

    try {
      const deliveryAreas = formData.deliveryAreas
        .split(',')
        .map((area) => area.trim())
        .filter(Boolean);

      const result = await createShopMutation.mutateAsync({
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        ownerMobile: formData.ownerMobile,
        deliveryAreas,
        settings: {
          minimumDeliveryOrder: parseFloat(formData.minimumDeliveryOrder),
          deliveryFee: parseFloat(formData.deliveryFee),
          estimatedDeliveryTime: parseInt(formData.estimatedDeliveryTime),
          estimatedCollectionTime: parseInt(formData.estimatedCollectionTime),
        },
      });

      setCreatedShop(result.shop);
      setShowCreateForm(false);
      setFormErrors({});

      setFormData({
        name: '',
        phone: '',
        email: '',
        ownerMobile: '',
        deliveryAreas: '',
        minimumDeliveryOrder: '10.00',
        deliveryFee: '2.50',
        estimatedDeliveryTime: '45',
        estimatedCollectionTime: '20',
      });
    } catch (error: any) {
      // Backend validation errors
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  };

  const handleEdit = (shop: Shop) => {
    setEditingShop(shop);
    setFormData({
      name: shop.name,
      phone: shop.phone,
      email: shop.email,
      ownerMobile: shop.ownerMobile || '',
      deliveryAreas: shop.deliveryAreas?.join(', ') || '',
      minimumDeliveryOrder: shop.settings?.minimumDeliveryOrder?.toString() || '10.00',
      deliveryFee: shop.settings?.deliveryFee?.toString() || '2.50',
      estimatedDeliveryTime: shop.settings?.estimatedDeliveryTime?.toString() || '45',
      estimatedCollectionTime: shop.settings?.estimatedCollectionTime?.toString() || '20',
    });
    setFormErrors({});
    setShowCreateForm(false);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingShop) return;

    setFormErrors({});

    // Validate form data - use the same create schema for field validation
    const validation = validateForm(createShopSchema, formData);

    if (!validation.success) {
      setFormErrors(validation.errors);
      toast.error('Please fix the validation errors');
      return;
    }

    try {
      const deliveryAreas = formData.deliveryAreas
        .split(',')
        .map((area) => area.trim())
        .filter(Boolean);

      await updateShopMutation.mutateAsync({
        id: editingShop._id,
        updates: {
          name: formData.name,
          phone: formData.phone,
          email: formData.email,
          ownerMobile: formData.ownerMobile,
          deliveryAreas,
          settings: {
            ...editingShop.settings,
            minimumDeliveryOrder: parseFloat(formData.minimumDeliveryOrder),
            deliveryFee: parseFloat(formData.deliveryFee),
            estimatedDeliveryTime: parseInt(formData.estimatedDeliveryTime),
            estimatedCollectionTime: parseInt(formData.estimatedCollectionTime),
          },
        },
      });

      setEditingShop(null);
      setFormErrors({});

      // Reset form
      setFormData({
        name: '',
        phone: '',
        email: '',
        ownerMobile: '',
        deliveryAreas: '',
        minimumDeliveryOrder: '10.00',
        deliveryFee: '2.50',
        estimatedDeliveryTime: '45',
        estimatedCollectionTime: '20',
      });
    } catch (error: any) {
      // Backend validation errors
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      }
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to delete ${name}? This cannot be undone.`)) {
      await deleteShopMutation.mutateAsync(id);
    }
  };

  const copyApiKey = (apiKey: string) => {
    navigator.clipboard.writeText(apiKey);
    toast.success('API Key copied to clipboard!');
  };

  const toggleApiKeyVisibility = (shopId: string) => {
    setVisibleApiKeys((prev) => ({
      ...prev,
      [shopId]: !prev[shopId],
    }));
  };

  const isLoading = shopsLoading || ordersLoading;

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Shop Management</h1>
          <p className="text-gray-600 mt-1">Monitor and manage all pizza shops</p>
        </div>
        <Button onClick={() => setShowCreateForm(true)} className="flex items-center">
          <Plus className="w-4 h-4 mr-2" />
          Add Shop
        </Button>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search shops by name, email, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* API Key Display Modal */}
      {createdShop && (
        <Card className="bg-green-50 border-green-200">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-green-900 mb-2">Shop Created Successfully!</h3>
            <p className="text-green-800 mb-4">
              <strong>{createdShop.name}</strong> has been created. Save this API key - it won't be
              shown again!
            </p>
            <div className="bg-white rounded-lg p-4 border border-green-300">
              <div className="flex items-center justify-between">
                <code className="text-sm text-gray-800 break-all">{createdShop.apiKey}</code>
                <Button
                  variant="secondary"
                  className="flex items-center ml-4"
                  size="sm"
                  onClick={() => copyApiKey(createdShop.apiKey)}
                >
                  <Copy className="w-4 h-4 mr-1" />
                  Copy
                </Button>
              </div>
            </div>
            <Button variant="secondary" size="sm" className="mt-4" onClick={() => setCreatedShop(null)}>
              Close
            </Button>
          </div>
        </Card>
      )}

      {/* Edit Form */}
      {editingShop && (
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Edit Shop: {editingShop.name}</h2>
              <Button variant="ghost" size="sm" onClick={() => setEditingShop(null)}>
                Cancel
              </Button>
            </div>

            <form onSubmit={handleUpdate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Tony's Pizza"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.phone ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="+447700900123"
                  />
                  {formErrors.phone ? (
                    <p className="text-xs text-red-600 mt-1">{formErrors.phone}</p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-1">UK format: +44XXXXXXXXXX</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.email ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="owner@pizza.co.uk"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Owner Mobile *
                  </label>
                  <input
                    type="text"
                    value={formData.ownerMobile}
                    onChange={(e) => setFormData({ ...formData, ownerMobile: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.ownerMobile ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="+447700900456"
                  />
                  {formErrors.ownerMobile && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.ownerMobile}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Areas (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.deliveryAreas}
                    onChange={(e) => setFormData({ ...formData, deliveryAreas: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="SW1, SW2, SW3, W1"
                  />
                  <p className="text-xs text-gray-500 mt-1">UK postcodes areas (e.g., SW1, W2)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Delivery Order (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.minimumDeliveryOrder}
                    onChange={(e) => setFormData({ ...formData, minimumDeliveryOrder: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Fee (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.deliveryFee}
                    onChange={(e) => setFormData({ ...formData, deliveryFee: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Time (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedDeliveryTime}
                    onChange={(e) => setFormData({ ...formData, estimatedDeliveryTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Collection Time (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedCollectionTime}
                    onChange={(e) => setFormData({ ...formData, estimatedCollectionTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button type="button" variant="secondary" onClick={() => setEditingShop(null)}>
                  Cancel
                </Button>
                <Button type="submit" loading={updateShopMutation.isPending}>
                  Update Shop
                </Button>
              </div>
            </form>
          </div>
        </Card>
      )}

      {/* Create Form */}
      {showCreateForm && (
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">Create New Shop</h2>
              <Button variant="ghost" size="sm" onClick={() => setShowCreateForm(false)}>
                Cancel
              </Button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Shop Name *</label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.name ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="Tony's Pizza"
                  />
                  {formErrors.name && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.name}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.phone ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="+447700900123"
                  />
                  {formErrors.phone ? (
                    <p className="text-xs text-red-600 mt-1">{formErrors.phone}</p>
                  ) : (
                    <p className="text-xs text-gray-500 mt-1">UK format: +44XXXXXXXXXX</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.email ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="owner@pizza.co.uk"
                  />
                  {formErrors.email && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.email}</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Owner Mobile *
                  </label>
                  <input
                    type="text"
                    value={formData.ownerMobile}
                    onChange={(e) => setFormData({ ...formData, ownerMobile: e.target.value })}
                    className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                      formErrors.ownerMobile ? 'border-red-500' : 'border-gray-300'
                    }`}
                    placeholder="+447700900456"
                  />
                  {formErrors.ownerMobile && (
                    <p className="text-xs text-red-600 mt-1">{formErrors.ownerMobile}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Areas (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={formData.deliveryAreas}
                    onChange={(e) => setFormData({ ...formData, deliveryAreas: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    placeholder="SW1, SW2, SW3, W1"
                  />
                  <p className="text-xs text-gray-500 mt-1">UK postcodes areas (e.g., SW1, W2)</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Minimum Delivery Order (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.minimumDeliveryOrder}
                    onChange={(e) => setFormData({ ...formData, minimumDeliveryOrder: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Fee (£)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.deliveryFee}
                    onChange={(e) => setFormData({ ...formData, deliveryFee: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Delivery Time (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedDeliveryTime}
                    onChange={(e) => setFormData({ ...formData, estimatedDeliveryTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Collection Time (minutes)
                  </label>
                  <input
                    type="number"
                    value={formData.estimatedCollectionTime}
                    onChange={(e) => setFormData({ ...formData, estimatedCollectionTime: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button type="button" variant="secondary" onClick={() => setShowCreateForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" loading={createShopMutation.isPending}>
                  Create Shop
                </Button>
              </div>
            </form>
          </div>
        </Card>
      )}

      {/* Shops List with Health Indicators */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {filteredShops?.map((shop: any) => {
          const { metrics } = shop;
          const healthColors: Record<string, string> = {
            healthy: 'text-green-600 bg-green-100',
            warning: 'text-yellow-600 bg-yellow-100',
            critical: 'text-red-600 bg-red-100',
          };

          return (
            <Card key={shop._id} className="hover:shadow-lg transition-shadow">
              <div className="p-6">
                {/* Header with Health Status */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center space-x-3 flex-1">
                    <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                      <Store className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-gray-900">{shop.name}</h3>
                      <p className="text-sm text-gray-500">{shop.email}</p>
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${
                      healthColors[metrics.healthStatus]
                    }`}
                  >
                    {metrics.healthStatus === 'healthy' ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : metrics.healthStatus === 'warning' ? (
                      <AlertCircle className="w-4 h-4" />
                    ) : (
                      <AlertCircle className="w-4 h-4" />
                    )}
                    {metrics.healthScore}%
                  </div>
                </div>

                {/* Shop Details */}
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Phone:</span>
                    <span className="font-medium">{formatPhone(shop.phone)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Status:</span>
                    <span
                      className={`font-medium ${
                        shop.settings?.acceptingOrders ? 'text-green-600' : 'text-red-600'
                      }`}
                    >
                      {shop.settings?.acceptingOrders ? 'Accepting Orders' : 'Paused'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Delivery Areas:</span>
                    <span className="font-medium">
                      {shop.deliveryAreas.length > 0 ? shop.deliveryAreas.join(', ') : 'None'}
                    </span>
                  </div>
                </div>

                {/* API Key */}
                {shop.apiKey && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-gray-600">API Key:</span>
                      <div className="flex items-center space-x-2">
                        <code className="text-xs text-gray-800 bg-gray-100 px-2 py-1 rounded">
                          {visibleApiKeys[shop._id]
                            ? shop.apiKey
                            : `${shop.apiKey.substring(0, 8)}...${shop.apiKey.substring(
                                shop.apiKey.length - 8
                              )}`}
                        </code>
                        <button
                          onClick={() => toggleApiKeyVisibility(shop._id)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          {visibleApiKeys[shop._id] ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                        <button
                          onClick={() => copyApiKey(shop.apiKey)}
                          className="text-gray-500 hover:text-gray-700"
                        >
                          <Copy className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="mt-4 flex justify-end space-x-2">
                  <Button
                    variant="secondary"
                    className="flex items-center"
                    size="sm"
                    onClick={() => handleEdit(shop)}
                  >
                    <Edit2 className="w-4 h-4 mr-1" />
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    className="flex items-center"
                    onClick={() => handleDelete(shop._id, shop.name)}
                    loading={deleteShopMutation.isPending}
                  >
                    <Trash2 className="w-4 h-4 mr-1" />
                    Delete
                  </Button>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Empty State */}
      {filteredShops?.length === 0 && !showCreateForm && (
        <Card>
          <div className="p-12 text-center">
            <Store className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-900 mb-2">
              {searchQuery ? 'No shops found' : 'No shops yet'}
            </h3>
            <p className="text-gray-600 mb-4">
              {searchQuery
                ? 'Try adjusting your search query'
                : 'Create your first shop to start receiving orders'}
            </p>
            {!searchQuery && (
              <Button className="flex items-center" onClick={() => setShowCreateForm(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Create Your First Shop
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
