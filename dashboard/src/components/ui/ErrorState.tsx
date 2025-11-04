import React from 'react';
import { AlertTriangle, RefreshCw, XCircle } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  variant?: 'error' | 'warning' | 'empty';
  className?: string;
}

export function ErrorState({
  title,
  message,
  onRetry,
  variant = 'error',
  className = '',
}: ErrorStateProps) {
  const { t } = useTranslation();

  const displayTitle = title || t('error.somethingWrong');
  const displayMessage = message || t('error.errorOccurred');
  const Icon = variant === 'error' ? XCircle : AlertTriangle;
  const iconColor = variant === 'error' ? 'text-red-600' : 'text-yellow-600';
  const bgColor = variant === 'error' ? 'bg-red-100' : 'bg-yellow-100';

  return (
    <div className={`flex flex-col items-center justify-center p-8 ${className}`}>
      <div className={`w-16 h-16 ${bgColor} rounded-full flex items-center justify-center mb-4`}>
        <Icon className={`w-8 h-8 ${iconColor}`} />
      </div>
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{displayTitle}</h3>
      <p className="text-gray-600 text-center mb-4 max-w-md">{displayMessage}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors flex items-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          {t('error.tryAgain')}
        </button>
      )}
    </div>
  );
}

interface PageErrorProps {
  error?: Error | string;
  onRetry?: () => void;
}

export function PageError({ error, onRetry }: PageErrorProps) {
  const { t } = useTranslation();
  const message = error instanceof Error ? error.message : error || t('error.unexpectedError');

  return (
    <div className="min-h-[400px] flex items-center justify-center">
      <ErrorState
        title={t('error.failedToLoad')}
        message={message}
        onRetry={onRetry}
      />
    </div>
  );
}

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  message: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

export function EmptyState({ icon, title, message, action, className = '' }: EmptyStateProps) {
  return (
    <div className={`flex flex-col items-center justify-center p-8 text-center ${className}`}>
      {icon && <div className="mb-4">{icon}</div>}
      <h3 className="text-lg font-semibold text-gray-900 mb-2">{title}</h3>
      <p className="text-gray-600 mb-4 max-w-md">{message}</p>
      {action && (
        <button
          onClick={action.onClick}
          className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors"
        >
          {action.label}
        </button>
      )}
    </div>
  );
}
