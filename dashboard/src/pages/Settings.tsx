import { useState, useEffect } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useAuth } from '@/contexts/AuthContext';
import { useShops, useUpdateShop } from '@/hooks/useShops';
import { Store, Clock, Printer, DollarSign, MapPin, Phone, Mail, User, Shield, Globe } from 'lucide-react';
import { toast } from 'react-hot-toast';
import { getCurrencySymbol, getPhoneExample, formatCurrency } from '@/utils/locale';
import { PageError, EmptyState } from '@/components/ui/ErrorState';
import { DiscountManager } from '@/components/settings/DiscountManager';
import { useTranslation } from '@/hooks/useTranslation';
import { setCurrentLanguage } from '@/utils/i18n';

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

interface SettingsForm {
  name: string;
  phone: string;
  email: string;
  ownerMobile: string;
  deliveryAreas: string;
  minimumDeliveryOrder: string;
  deliveryFee: string;
  estimatedDeliveryTime: string;
  estimatedCollectionTime: string;
  acceptingOrders: boolean;
  language: 'en' | 'uz';
  printerType: 'network' | 'none' | 'usb';
  printerHost: string;
  printerPort: string;
  discounts: Discount[];
}

export function Settings() {
  const { user, isSuperAdmin } = useAuth();
  const { data: shops, isLoading, error, refetch } = useShops();
  const updateShopMutation = useUpdateShop();

  const [formData, setFormData] = useState<SettingsForm>({
    name: '',
    phone: '',
    email: '',
    ownerMobile: '',
    deliveryAreas: '',
    minimumDeliveryOrder: '15.00',
    deliveryFee: '2.50',
    estimatedDeliveryTime: '45',
    estimatedCollectionTime: '20',
    acceptingOrders: true,
    language: 'en',
    printerType: 'none',
    printerHost: '',
    printerPort: '9100',
    discounts: [],
  });

  const currentShop = isSuperAdmin
    ? shops?.[0]
    : shops?.find((shop) => shop._id === user?.shopId);

  useEffect(() => {
    if (currentShop) {
      setFormData({
        name: currentShop.name,
        phone: currentShop.phone,
        email: currentShop.email,
        ownerMobile: currentShop.ownerMobile || '',
        deliveryAreas: currentShop.deliveryAreas.join(', '),
        minimumDeliveryOrder: currentShop.settings.minimumDeliveryOrder.toString(),
        deliveryFee: currentShop.settings.deliveryFee.toString(),
        estimatedDeliveryTime: currentShop.settings.estimatedDeliveryTime.toString(),
        estimatedCollectionTime: currentShop.settings.estimatedCollectionTime.toString(),
        acceptingOrders: currentShop.settings.acceptingOrders,
        language: currentShop.settings.language || 'en',
        printerType: currentShop.printerConfig?.type || 'none',
        printerHost: currentShop.printerConfig?.host || '',
        printerPort: currentShop.printerConfig?.port?.toString() || '9100',
        discounts: currentShop.discounts || [],
      });
    }
  }, [currentShop]);

  if (isLoading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="h-64 bg-gray-200 rounded"></div>
            <div className="h-64 bg-gray-200 rounded"></div>
          </div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  const { t } = useTranslation();

  if (error) {
    return <PageError error={error as Error} onRetry={() => refetch()} />;
  }

  if (!currentShop) {
    return (
      <EmptyState
        icon={<Store className="w-16 h-16 text-gray-400" />}
        title={t('settings.noShopFound')}
        message={t('settings.noShopMessage')}
        action={{
          label: t('settings.refresh'),
          onClick: () => refetch(),
        }}
      />
    );
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;

    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      // If language is being changed, update dashboard language and reload
      if (name === 'language' && (value === 'en' || value === 'uz')) {
        setFormData((prev) => ({ ...prev, [name]: value }));
        // Update dashboard language to match voice agent language
        setCurrentLanguage(value as 'en' | 'uz');
        // Show toast notification before reload
        toast.success(value === 'uz' ? 'Til o\'zgartirildi. Sahifa yangilanmoqda...' : 'Language changed. Reloading page...');
        // Reload page after a short delay to show the toast
        setTimeout(() => {
          window.location.reload();
        }, 1000);
      } else {
        setFormData((prev) => ({ ...prev, [name]: value }));
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const deliveryAreas = formData.deliveryAreas
        .split(',')
        .map((area) => area.trim())
        .filter(Boolean);

      const updateData = {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        ownerMobile: formData.ownerMobile,
        deliveryAreas,
        discounts: formData.discounts,
        settings: {
          minimumDeliveryOrder: parseFloat(formData.minimumDeliveryOrder),
          deliveryFee: parseFloat(formData.deliveryFee),
          estimatedDeliveryTime: parseInt(formData.estimatedDeliveryTime),
          estimatedCollectionTime: parseInt(formData.estimatedCollectionTime),
          acceptingOrders: formData.acceptingOrders,
          language: formData.language,
        },
        printerConfig: formData.printerType === 'network' ? {
          type: 'network' as const,
          host: formData.printerHost,
          port: parseInt(formData.printerPort),
        } : undefined,
      };

      await updateShopMutation.mutateAsync({
        id: currentShop._id,
        updates: updateData,
      });

      toast.success(t('settings.changesSaved'));
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      toast.error(err.response?.data?.message || t('settings.saveFailed'));
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('settings.title')}</h1>
        <p className="text-gray-600 mt-1">{t('settings.subtitle')}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Shop Information */}
        <Card title={t('settings.shopInfo')} subtitle={t('settings.shopInfoSubtitle')}>
          <div className="space-y-4">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                <Store className="w-4 h-4" />
                <span>{t('settings.shopName')}</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <Phone className="w-4 h-4" />
                  <span>{t('settings.shopPhone')}</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <Mail className="w-4 h-4" />
                  <span>{t('settings.email')}</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                <User className="w-4 h-4" />
                <span>{t('settings.ownerMobile')}</span>
              </label>
              <input
                type="tel"
                name="ownerMobile"
                value={formData.ownerMobile}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>
          </div>
        </Card>

        {/* Delivery Settings */}
        <Card title={t('settings.deliverySettings')} subtitle={t('settings.deliverySettingsSubtitle')}>
          <div className="space-y-4">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                <MapPin className="w-4 h-4" />
                <span>{t('settings.deliveryAreas')}</span>
              </label>
              <textarea
                name="deliveryAreas"
                value={formData.deliveryAreas}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                placeholder={t('settings.deliveryAreasPlaceholder')}
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                {t('settings.deliveryAreasHelper')}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <DollarSign className="w-4 h-4" />
                  <span>{t('settings.minDeliveryOrder')}</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-500">£</span>
                  <input
                    type="number"
                    name="minimumDeliveryOrder"
                    value={formData.minimumDeliveryOrder}
                    onChange={handleChange}
                    step="0.01"
                    min="0"
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <DollarSign className="w-4 h-4" />
                  <span>{t('settings.deliveryFee')}</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-2.5 text-gray-500">£</span>
                  <input
                    type="number"
                    name="deliveryFee"
                    value={formData.deliveryFee}
                    onChange={handleChange}
                    step="0.01"
                    min="0"
                    className="w-full pl-8 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <Clock className="w-4 h-4" />
                  <span>{t('settings.estimatedDeliveryTime')}</span>
                </label>
                <input
                  type="number"
                  name="estimatedDeliveryTime"
                  value={formData.estimatedDeliveryTime}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>

              <div>
                <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                  <Clock className="w-4 h-4" />
                  <span>{t('settings.estimatedCollectionTime')}</span>
                </label>
                <input
                  type="number"
                  name="estimatedCollectionTime"
                  value={formData.estimatedCollectionTime}
                  onChange={handleChange}
                  min="1"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                  required
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Printer Settings */}
        <Card title={t('settings.printerSettings')} subtitle={t('settings.printerSettingsSubtitle')}>
          <div className="space-y-4">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                <Printer className="w-4 h-4" />
                <span>{t('settings.printerType')}</span>
              </label>
              <select
                name="printerType"
                value={formData.printerType}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="none">{t('settings.noPrinter')}</option>
                <option value="network">{t('settings.networkPrinter')}</option>
              </select>
            </div>

            {formData.printerType === 'network' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    {t('settings.printerHost')}
                  </label>
                  <input
                    type="text"
                    name="printerHost"
                    value={formData.printerHost}
                    onChange={handleChange}
                    placeholder="192.168.1.100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">
                    {t('settings.printerPort')}
                  </label>
                  <input
                    type="number"
                    name="printerPort"
                    value={formData.printerPort}
                    onChange={handleChange}
                    placeholder="9100"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    required
                  />
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Order Management */}
        <Card title={t('settings.orderManagement')} subtitle={t('settings.orderManagementSubtitle')}>
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center space-x-2">
                <Shield className="w-5 h-5 text-gray-600" />
                <span className="font-medium text-gray-900">{t('settings.acceptOrders')}</span>
              </div>
              <p className="text-sm text-gray-600 mt-1">
                {t('settings.acceptOrdersHelper')}
              </p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                name="acceptingOrders"
                checked={formData.acceptingOrders}
                onChange={handleChange}
                className="sr-only peer"
              />
              <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
            </label>
          </div>
        </Card>

        {/* Voice Agent Language */}
        <Card title={t('settings.voiceAgentLanguage')} subtitle={t('settings.voiceAgentLanguageSubtitle')}>
          <div className="space-y-4">
            <div>
              <label className="flex items-center space-x-2 text-sm font-medium text-gray-700 mb-1">
                <Globe className="w-4 h-4" />
                <span>{t('settings.agentLanguage')}</span>
              </label>
              <select
                name="language"
                value={formData.language}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
              >
                <option value="en">English (UK)</option>
                <option value="uz">O'zbek tili (Uzbek)</option>
              </select>

              {/* Language Info Box */}
              <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-xs text-gray-700 mb-2">
                  <strong>Voice Provider:</strong>
                  {formData.language === 'en' ? (
                    <span className="ml-1">🇬🇧 Deepgram (STT) + Cartesia (TTS)</span>
                  ) : (
                    <span className="ml-1">🇺🇿 Yandex SpeechKit (STT + TTS)</span>
                  )}
                </p>

                <div className="text-xs text-gray-600 space-y-1">
                  <div>
                    <strong>Currency:</strong> {getCurrencySymbol(formData.language)}
                    <span className="ml-2 text-gray-500">
                      (e.g., {formatCurrency(12.50, formData.language)})
                    </span>
                  </div>
                  <div>
                    <strong>Phone Format:</strong> {getPhoneExample(formData.language)}
                  </div>
                  <div className="mt-2 pt-2 border-t border-gray-300">
                    <strong>Note:</strong> All prices, phone numbers, and formats will be displayed in the selected language.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Discounts */}
        <Card title={t('settings.discountSettings')} subtitle={t('settings.discountSettingsSubtitle')}>
          <DiscountManager
            discounts={formData.discounts}
            onChange={(discounts) => setFormData({ ...formData, discounts })}
            language={formData.language}
          />
        </Card>

        {/* API Key Display */}
        <Card title={t('settings.apiCredentials')} subtitle={t('settings.apiCredentialsSubtitle')}>
          <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">{t('settings.apiKey')}</p>
                <p className="text-xs text-gray-500">{t('settings.apiKeyHelper')}</p>
              </div>
              <code className="text-sm bg-white px-3 py-2 rounded border border-gray-300 font-mono">
                {currentShop.apiKey}
              </code>
            </div>
          </div>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end">
          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={updateShopMutation.isPending}
          >
            {updateShopMutation.isPending ? t('settings.saving') : t('settings.saveChanges')}
          </Button>
        </div>
      </form>
    </div>
  );
}
