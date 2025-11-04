import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Plus, Trash2, Edit2, Check, X, Tag, Percent, DollarSign, Gift } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { useTranslation } from '@/hooks/useTranslation';

interface Discount {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y';
  value: number;
  conditions?: {
    orderType?: 'delivery' | 'collection';
    minSubtotal?: number;
    daysOfWeek?: number[];
    category?: 'pizza' | 'sides' | 'drinks' | 'desserts';
    itemNameContains?: string;
  };
  buyXGetY?: {
    buyQuantity: number;
    getQuantity: number;
    itemNameContains?: string;
  };
}

interface DiscountManagerProps {
  discounts: Discount[];
  onChange: (discounts: Discount[]) => void;
  language: 'en' | 'uz';
}

export function DiscountManager({ discounts, onChange, language }: DiscountManagerProps) {
  const { t } = useTranslation();

  const DAYS_OF_WEEK = [
    { value: 0, label: t('discounts.sunday') },
    { value: 1, label: t('discounts.monday') },
    { value: 2, label: t('discounts.tuesday') },
    { value: 3, label: t('discounts.wednesday') },
    { value: 4, label: t('discounts.thursday') },
    { value: 5, label: t('discounts.friday') },
    { value: 6, label: t('discounts.saturday') },
  ];

  const CATEGORIES = [
    { value: 'pizza', label: t('menu.pizza') },
    { value: 'sides', label: t('menu.sides') },
    { value: 'drinks', label: t('menu.drinks') },
    { value: 'desserts', label: t('menu.desserts') },
  ];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState<Partial<Discount>>({
    type: 'percentage',
    enabled: true,
    conditions: {},
  });

  const currencySymbol = language === 'uz' ? 'so\'m' : '£';

  const handleAdd = () => {
    if (!formData.name || !formData.description || formData.value === undefined) {
      toast.error(t('discounts.fillRequired'));
      return;
    }

    const newDiscount: Discount = {
      id: Date.now().toString(),
      name: formData.name,
      description: formData.description,
      enabled: formData.enabled ?? true,
      type: formData.type!,
      value: formData.value,
      conditions: formData.conditions,
      buyXGetY: formData.buyXGetY,
    };

    onChange([...discounts, newDiscount]);
    setFormData({ type: 'percentage', enabled: true, conditions: {} });
    setShowAddForm(false);
    toast.success(t('discounts.addedSuccess'));
  };

  const handleEdit = (discount: Discount) => {
    setEditingId(discount.id);
    setFormData(discount);
  };

  const handleUpdate = () => {
    if (!formData.name || !formData.description || formData.value === undefined) {
      toast.error(t('discounts.fillRequired'));
      return;
    }

    onChange(
      discounts.map((d) =>
        d.id === editingId
          ? {
              ...d,
              ...formData,
            } as Discount
          : d
      )
    );
    setEditingId(null);
    setFormData({ type: 'percentage', enabled: true, conditions: {} });
    toast.success(t('discounts.updatedSuccess'));
  };

  const handleDelete = (id: string) => {
    if (confirm(t('discounts.deleteConfirm'))) {
      onChange(discounts.filter((d) => d.id !== id));
      toast.success(t('discounts.deletedSuccess'));
    }
  };

  const handleToggle = (id: string) => {
    onChange(
      discounts.map((d) =>
        d.id === id ? { ...d, enabled: !d.enabled } : d
      )
    );
  };

  const handleCancel = () => {
    setEditingId(null);
    setShowAddForm(false);
    setFormData({ type: 'percentage', enabled: true, conditions: {} });
  };

  const getDiscountTypeIcon = (type: Discount['type']) => {
    switch (type) {
      case 'percentage':
        return <Percent className="w-4 h-4" />;
      case 'fixed_amount':
        return <DollarSign className="w-4 h-4" />;
      case 'buy_x_get_y':
        return <Gift className="w-4 h-4" />;
    }
  };

  const getDiscountSummary = (discount: Discount) => {
    let summary = '';

    if (discount.type === 'percentage') {
      summary = `${discount.value}% ${t('discounts.off')}`;
    } else if (discount.type === 'fixed_amount') {
      summary = `${currencySymbol}${discount.value} ${t('discounts.off')}`;
    } else if (discount.type === 'buy_x_get_y' && discount.buyXGetY) {
      summary = `${t('discounts.buyXGetY').replace('X', discount.buyXGetY.buyQuantity.toString()).replace('Y', discount.buyXGetY.getQuantity.toString())}`;
    }

    const conditions = [];
    if (discount.conditions?.orderType) {
      const orderTypeLabel = discount.conditions.orderType === 'delivery' ? t('orders.delivery') : t('orders.collection');
      conditions.push(orderTypeLabel);
    }
    if (discount.conditions?.minSubtotal) {
      conditions.push(`${t('discounts.min')} ${currencySymbol}${discount.conditions.minSubtotal}`);
    }
    if (discount.conditions?.daysOfWeek?.length) {
      const days = discount.conditions.daysOfWeek.map(d => DAYS_OF_WEEK.find(day => day.value === d)?.label.slice(0, 3)).join(', ');
      conditions.push(days);
    }
    if (discount.conditions?.category) {
      conditions.push(discount.conditions.category);
    }

    return conditions.length ? `${summary} (${conditions.join(', ')})` : summary;
  };

  const renderForm = () => (
    <div className="space-y-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
      {/* Basic Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('discounts.name')} *
          </label>
          <input
            type="text"
            value={formData.name || ''}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="e.g., Tuesday 2-for-1"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {t('discounts.type')} *
          </label>
          <select
            value={formData.type}
            onChange={(e) => setFormData({ ...formData, type: e.target.value as Discount['type'] })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          >
            <option value="percentage">{t('discounts.percentageOff')}</option>
            <option value="fixed_amount">{t('discounts.fixedAmountOff')}</option>
            <option value="buy_x_get_y">{t('discounts.buyXGetY')}</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          {t('discounts.description')} *
        </label>
        <input
          type="text"
          value={formData.description || ''}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="e.g., Get 2 pizzas for the price of 1 every Tuesday"
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
      </div>

      {/* Value or Buy X Get Y */}
      {formData.type === 'buy_x_get_y' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.buyQuantity')} *
            </label>
            <input
              type="number"
              min="1"
              value={formData.buyXGetY?.buyQuantity || 2}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  buyXGetY: {
                    ...formData.buyXGetY,
                    buyQuantity: parseInt(e.target.value),
                    getQuantity: formData.buyXGetY?.getQuantity || 1,
                  },
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.getQuantity')} *
            </label>
            <input
              type="number"
              min="1"
              value={formData.buyXGetY?.getQuantity || 1}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  buyXGetY: {
                    ...formData.buyXGetY,
                    buyQuantity: formData.buyXGetY?.buyQuantity || 2,
                    getQuantity: parseInt(e.target.value),
                  },
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.itemContains')} ({t('discounts.optional')})
            </label>
            <input
              type="text"
              value={formData.buyXGetY?.itemNameContains || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  buyXGetY: {
                    ...formData.buyXGetY,
                    buyQuantity: formData.buyXGetY?.buyQuantity || 2,
                    getQuantity: formData.buyXGetY?.getQuantity || 1,
                    itemNameContains: e.target.value,
                  },
                })
              }
              placeholder="e.g., pizza"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>
      ) : (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            {formData.type === 'percentage' ? t('discounts.value') + ' (%)' : t('discounts.value') + ` (${currencySymbol})`} *
          </label>
          <input
            type="number"
            min="0"
            step={formData.type === 'percentage' ? '1' : '0.01'}
            max={formData.type === 'percentage' ? '100' : undefined}
            value={formData.value || ''}
            onChange={(e) => setFormData({ ...formData, value: parseFloat(e.target.value) })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      )}

      {/* Conditions */}
      <div className="border-t border-gray-300 pt-4">
        <h4 className="text-sm font-semibold text-gray-700 mb-3">{t('discounts.conditions')} ({t('discounts.optional')})</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.orderType')}
            </label>
            <select
              value={formData.conditions?.orderType || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  conditions: {
                    ...formData.conditions,
                    orderType: e.target.value as 'delivery' | 'collection' | undefined,
                  },
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">{t('discounts.any')}</option>
              <option value="delivery">{t('discounts.deliveryOnly')}</option>
              <option value="collection">{t('discounts.collectionOnly')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.minSubtotal')} ({currencySymbol})
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={formData.conditions?.minSubtotal || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  conditions: {
                    ...formData.conditions,
                    minSubtotal: e.target.value ? parseFloat(e.target.value) : undefined,
                  },
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.category')}
            </label>
            <select
              value={formData.conditions?.category || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  conditions: {
                    ...formData.conditions,
                    category: e.target.value as any,
                  },
                })
              }
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              <option value="">{t('discounts.anyCategory')}</option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              {t('discounts.itemNameContains')}
            </label>
            <input
              type="text"
              value={formData.conditions?.itemNameContains || ''}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  conditions: {
                    ...formData.conditions,
                    itemNameContains: e.target.value || undefined,
                  },
                })
              }
              placeholder="e.g., Margherita"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
            />
          </div>
        </div>

        <div className="mt-4">
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {t('discounts.daysOfWeek')}
          </label>
          <div className="flex flex-wrap gap-2">
            {DAYS_OF_WEEK.map((day) => (
              <label
                key={day.value}
                className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-300 cursor-pointer hover:bg-gray-50"
              >
                <input
                  type="checkbox"
                  checked={formData.conditions?.daysOfWeek?.includes(day.value) || false}
                  onChange={(e) => {
                    const current = formData.conditions?.daysOfWeek || [];
                    const updated = e.target.checked
                      ? [...current, day.value]
                      : current.filter((d) => d !== day.value);
                    setFormData({
                      ...formData,
                      conditions: {
                        ...formData.conditions,
                        daysOfWeek: updated.length > 0 ? updated : undefined,
                      },
                    });
                  }}
                  className="mr-2"
                />
                <span className="text-sm">{day.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-end space-x-2 pt-4 border-t border-gray-300">
        <Button variant="secondary" className='flex items-center' onClick={handleCancel}>
          <X className="w-4 h-4 mr-1" />
          {t('discounts.cancel')}
        </Button>
        <Button variant="primary" className='flex items-center' onClick={editingId ? handleUpdate : handleAdd}>
          <Check className="w-4 h-4 mr-1" />
          {editingId ? t('discounts.updateDiscount') : t('discounts.addDiscount')}
        </Button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Tag className="w-5 h-5 text-gray-600" />
          <h3 className="text-lg font-semibold text-gray-900">{t('discounts.title')}</h3>
        </div>
        {!showAddForm && !editingId && (
          <Button variant="primary" className='flex items-center' size="sm" onClick={() => setShowAddForm(true)}>
            <Plus className="w-4 h-4 mr-1" />
            {t('discounts.addDiscount')}
          </Button>
        )}
      </div>

      {/* Add/Edit Form */}
      {(showAddForm || editingId) && renderForm()}

      {/* Discount List */}
      <div className="space-y-2">
        {discounts.length === 0 ? (
          <div className="text-center py-8 bg-gray-50 rounded-lg border border-gray-200">
            <Tag className="w-12 h-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">{t('discounts.noDiscounts')}</p>
            <p className="text-sm text-gray-500 mt-1">
              {t('discounts.addFirstDiscount')}
            </p>
          </div>
        ) : (
          discounts.map((discount) => (
            <div
              key={discount.id}
              className={`p-4 rounded-lg border ${
                discount.enabled
                  ? 'bg-white border-gray-200'
                  : 'bg-gray-50 border-gray-300 opacity-60'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-2 mb-1">
                    <div className={`p-1.5 rounded ${discount.enabled ? 'bg-green-100 text-green-600' : 'bg-gray-200 text-gray-500'}`}>
                      {getDiscountTypeIcon(discount.type)}
                    </div>
                    <h4 className="font-semibold text-gray-900">{discount.name}</h4>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${discount.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-200 text-gray-600'}`}>
                      {discount.enabled ? t('discounts.active') : t('discounts.inactive')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mb-2">{discount.description}</p>
                  <p className="text-sm font-medium text-primary-600">
                    {getDiscountSummary(discount)}
                  </p>
                </div>

                {/* Actions */}
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handleToggle(discount.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-lg ${
                      discount.enabled
                        ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {discount.enabled ? t('discounts.disable') : t('discounts.enable')}
                  </button>
                  <button
                    onClick={() => handleEdit(discount)}
                    className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                    title={t('discounts.editDiscount')}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(discount.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                    title={t('discounts.deleteDiscount')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Info Box */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="text-sm font-semibold text-blue-900 mb-2">{t('discounts.howDiscountsWork')}</h4>
        <ul className="text-xs text-blue-800 space-y-1">
          <li>• {t('discounts.discountInfo1')}</li>
          <li>• {t('discounts.discountInfo2')}</li>
          <li>• {t('discounts.discountInfo3')}</li>
          <li>• {t('discounts.discountInfo4')}</li>
          <li>• {t('discounts.discountInfo5')}</li>
          <li>• {t('discounts.discountInfo6')}</li>
        </ul>
      </div>
    </div>
  );
}
