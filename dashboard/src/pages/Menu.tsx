import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useMenu, useUpdateMenu } from '@/hooks/useMenu';
import { useAuth } from '@/contexts/AuthContext';
import { UtensilsCrossed, Plus, Edit2, Trash2, X } from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';
import { MenuItem } from '@/types';
import toast from 'react-hot-toast';
import { useTranslation } from '@/hooks/useTranslation';

const CATEGORIES = ['pizza', 'sides', 'drinks', 'desserts'] as const;

export function Menu() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { data: menu, isLoading } = useMenu();
  const updateMenuMutation = useUpdateMenu();

  const [showAddForm, setShowAddForm] = useState(false);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    category: 'pizza' as MenuItem['category'],
    hasSizes: true,
    smallPrice: '',
    mediumPrice: '',
    largePrice: '',
    singlePrice: '',
    available: true,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const newMenuItem: MenuItem = {
      id: editingItem?.id || `item_${Date.now()}`,
      name: formData.name,
      description: formData.description || undefined,
      category: formData.category,
      available: formData.available,
      sizes: formData.hasSizes
        ? {
            Small: parseFloat(formData.smallPrice),
            Medium: parseFloat(formData.mediumPrice),
            Large: parseFloat(formData.largePrice),
          }
        : undefined,
      price: !formData.hasSizes ? parseFloat(formData.singlePrice) : undefined,
    };

    let updatedMenu: MenuItem[];
    if (editingItem) {
      // Update existing item
      updatedMenu = (menu || []).map((item) => (item.id === editingItem.id ? newMenuItem : item));
    } else {
      // Add new item
      updatedMenu = [...(menu || []), newMenuItem];
    }

    await updateMenuMutation.mutateAsync({ menu: updatedMenu });
    resetForm();
  };

  const handleEdit = (item: MenuItem) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      description: item.description || '',
      category: item.category,
      hasSizes: !!item.sizes,
      smallPrice: item.sizes?.Small?.toString() || '',
      mediumPrice: item.sizes?.Medium?.toString() || '',
      largePrice: item.sizes?.Large?.toString() || '',
      singlePrice: item.price?.toString() || '',
      available: item.available,
    });
    setShowAddForm(true);
  };

  const handleDelete = async (itemId: string) => {
    if (!confirm(t('menu.deleteMessage'))) return;

    const updatedMenu = (menu || []).filter((item) => item.id !== itemId);
    await updateMenuMutation.mutateAsync({ menu: updatedMenu });
    toast.success(t('menu.itemDeleted'));
  };

  const toggleAvailability = async (item: MenuItem) => {
    const updatedMenu = (menu || []).map((menuItem) =>
      menuItem.id === item.id ? { ...menuItem, available: !menuItem.available } : menuItem
    );
    await updateMenuMutation.mutateAsync({ menu: updatedMenu });
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      category: 'pizza',
      hasSizes: true,
      smallPrice: '',
      mediumPrice: '',
      largePrice: '',
      singlePrice: '',
      available: true,
    });
    setEditingItem(null);
    setShowAddForm(false);
  };

  const menuByCategory = (menu || []).reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {} as Record<string, MenuItem[]>);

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

  if (!user?.shopId && !user?.isSuperAdmin) {
    return (
      <div className="p-8">
        <Card>
          <div className="text-center py-12 text-gray-500">
            <p>{t('menu.selectShop')}</p>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{t('menu.title')}</h1>
          <p className="text-gray-600 mt-1">{t('menu.title')}</p>
        </div>
        <Button onClick={() => setShowAddForm(true)} className='flex items-center'>
          <Plus className="w-4 h-4 mr-2" />
          {t('menu.addItem')}
        </Button>
      </div>

      {/* Add/Edit Form */}
      {showAddForm && (
        <Card>
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-semibold">
                {editingItem ? t('menu.editItem') : t('menu.addNewItem')}
              </h2>
              <button onClick={resetForm} className="text-gray-500 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('menu.itemName')} *
                  </label>
                  <input
                    type="text"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder={t('menu.itemNamePlaceholder')}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('menu.category')} *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) =>
                      setFormData({ ...formData, category: e.target.value as MenuItem['category'] })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    required
                  >
                    {CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {t(`menu.${cat}`)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    {t('menu.description')}
                  </label>
                  <textarea
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                    placeholder={t('menu.descriptionPlaceholder')}
                    rows={2}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.hasSizes}
                      onChange={(e) =>
                        setFormData({ ...formData, hasSizes: e.target.checked })
                      }
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">
                      {t('menu.hasSizes')}
                    </span>
                  </label>
                </div>

                {formData.hasSizes ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('menu.smallPrice')} *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.smallPrice}
                        onChange={(e) => setFormData({ ...formData, smallPrice: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="8.99"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('menu.mediumPrice')} *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.mediumPrice}
                        onChange={(e) => setFormData({ ...formData, mediumPrice: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="11.99"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {t('menu.largePrice')} *
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={formData.largePrice}
                        onChange={(e) => setFormData({ ...formData, largePrice: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                        placeholder="14.99"
                        required
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {t('menu.price')} *
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData.singlePrice}
                      onChange={(e) => setFormData({ ...formData, singlePrice: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                      placeholder="3.99"
                      required
                    />
                  </div>
                )}

                <div className="md:col-span-2">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={formData.available}
                      onChange={(e) => setFormData({ ...formData, available: e.target.checked })}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                    <span className="text-sm font-medium text-gray-700">{t('menu.availableForOrdering')}</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end space-x-3 pt-4">
                <Button type="button" variant="secondary" onClick={resetForm}>
                  {t('actions.cancel')}
                </Button>
                <Button type="submit" loading={updateMenuMutation.isPending}>
                  {editingItem ? t('actions.update') : t('actions.add')}
                </Button>
              </div>
            </form>
          </div>
        </Card>
      )}

      {/* Menu Items by Category */}
      {CATEGORIES.map((category) => {
        const items = menuByCategory[category] || [];
        if (items.length === 0) return null;

        return (
          <div key={category}>
            <h2 className="text-xl font-semibold text-gray-900 mb-4 capitalize">{t(`menu.${category}`)}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {items.map((item) => (
                <Card key={item.id} className="hover:shadow-lg transition-shadow">
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <h3 className="font-semibold text-lg text-gray-900">{item.name}</h3>
                        {item.description && (
                          <p className="text-sm text-gray-600 mt-1">{item.description}</p>
                        )}
                      </div>
                      <div
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          item.available
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {item.available ? t('menu.available') : t('menu.unavailable')}
                      </div>
                    </div>

                    {item.sizes ? (
                      <div className="space-y-1 mt-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{t('menu.small')}:</span>
                          <span className="font-medium">{formatCurrency(item.sizes.Small)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{t('menu.medium')}:</span>
                          <span className="font-medium">{formatCurrency(item.sizes.Medium)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">{t('menu.large')}:</span>
                          <span className="font-medium">{formatCurrency(item.sizes.Large)}</span>
                        </div>
                      </div>
                    ) : (
                      <div className="mt-3">
                        <span className="text-lg font-semibold text-primary-600">
                          {formatCurrency(item.price!)}
                        </span>
                      </div>
                    )}

                    <div className="flex items-center space-x-2 mt-4 pt-4 border-t border-gray-200">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => toggleAvailability(item)}
                      >
                        {item.available ? t('menu.markUnavailable') : t('menu.markAvailable')}
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => handleEdit(item)}>
                        <Edit2 className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => handleDelete(item.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}

      {/* Empty State */}
      {(!menu || menu.length === 0) && (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <UtensilsCrossed className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">{t('menu.noItems')}</p>
            <p className="text-sm mt-2">{t('menu.addFirstItem')}</p>
          </div>
        </Card>
      )}
    </div>
  );
}
