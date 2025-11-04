import { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useCallLogs } from '@/hooks/useCallLogs';
import { formatPhone, formatDuration, getRelativeTime } from '@/utils/formatters';
import { Phone, PhoneIncoming, PhoneMissed, Clock, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { useTranslation } from '@/hooks/useTranslation';

export function CallLogs() {
  const { t } = useTranslation();
  const { data: callLogs, isLoading } = useCallLogs();
  const [expandedCall, setExpandedCall] = useState<string | null>(null);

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

  const toggleExpand = (callId: string) => {
    setExpandedCall(expandedCall === callId ? null : callId);
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <PhoneIncoming className="w-5 h-5 text-green-600" />;
      case 'failed':
      case 'busy':
      case 'no-answer':
        return <PhoneMissed className="w-5 h-5 text-red-600" />;
      default:
        return <Phone className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
      case 'busy':
      case 'no-answer':
        return 'bg-red-100 text-red-800';
      case 'in-progress':
        return 'bg-blue-100 text-blue-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">{t('callLogs.title')}</h1>
        <p className="text-gray-600 mt-1">{t('callLogs.subtitle')}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-blue-100 rounded-lg">
              <Phone className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{t('callLogs.totalCalls')}</p>
              <p className="text-2xl font-bold">{callLogs?.length || 0}</p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-green-100 rounded-lg">
              <PhoneIncoming className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{t('callLogs.completed')}</p>
              <p className="text-2xl font-bold">
                {callLogs?.filter((c) => c.status === 'completed').length || 0}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-red-100 rounded-lg">
              <PhoneMissed className="w-6 h-6 text-red-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{t('callLogs.missed')}</p>
              <p className="text-2xl font-bold">
                {callLogs?.filter((c) => ['failed', 'busy', 'no-answer'].includes(c.status)).length || 0}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center space-x-3">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Clock className="w-6 h-6 text-purple-600" />
            </div>
            <div>
              <p className="text-sm text-gray-600">{t('callLogs.avgDuration')}</p>
              <p className="text-2xl font-bold">
                {callLogs && callLogs.length > 0
                  ? formatDuration(
                      Math.round(
                        callLogs
                          .filter((c) => c.duration)
                          .reduce((sum, c) => sum + (c.duration || 0), 0) /
                          callLogs.filter((c) => c.duration).length
                      )
                    )
                  : '0s'}
              </p>
            </div>
          </div>
        </Card>
      </div>

      {/* Call Logs List */}
      <Card>
        {(!callLogs || callLogs.length === 0) ? (
          <div className="text-center py-12 text-gray-500">
            <Phone className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">{t('callLogs.noLogs')}</p>
            <p className="text-sm mt-2">{t('callLogs.logsWillAppear')}</p>
          </div>
        ) : (
          <div className="space-y-2">
            {callLogs.map((call) => (
              <div
                key={call._id}
                className="border border-gray-200 rounded-lg hover:border-gray-300 transition-colors"
              >
                <div
                  className="p-4 cursor-pointer"
                  onClick={() => toggleExpand(call._id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-4 flex-1">
                      <div>{getStatusIcon(call.status)}</div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="font-semibold text-gray-900">
                            {formatPhone(call.customerPhone)}
                          </span>
                          <span
                            className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                              call.status
                            )}`}
                          >
                            {call.status}
                          </span>
                        </div>
                        <div className="flex items-center space-x-4 mt-1 text-sm text-gray-600">
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {getRelativeTime(call.createdAt)}
                          </span>
                          {call.duration && (
                            <span>{t('callLogs.duration')}: {formatDuration(call.duration)}</span>
                          )}
                          {call.orderId && (
                            <span className="text-primary-600">{t('callLogs.orderLinked')}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <Button variant="ghost" size="sm">
                      {expandedCall === call._id ? (
                        <ChevronUp className="w-5 h-5" />
                      ) : (
                        <ChevronDown className="w-5 h-5" />
                      )}
                    </Button>
                  </div>
                </div>

                {/* Expanded Details */}
                {expandedCall === call._id && (
                  <div className="border-t border-gray-200 p-4 bg-gray-50">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t('callLogs.callSid')}</p>
                        <p className="text-sm text-gray-600 font-mono">{call.callSid}</p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t('callLogs.customerPhone')}</p>
                        <p className="text-sm text-gray-600">{formatPhone(call.customerPhone)}</p>
                      </div>
                      {call.duration && (
                        <div>
                          <p className="text-sm font-medium text-gray-700">{t('callLogs.duration')}</p>
                          <p className="text-sm text-gray-600">{formatDuration(call.duration)}</p>
                        </div>
                      )}
                      <div>
                        <p className="text-sm font-medium text-gray-700">{t('callLogs.status')}</p>
                        <p className="text-sm text-gray-600 capitalize">{call.status}</p>
                      </div>
                    </div>

                    {call.orderId && (
                      <div className="mb-4">
                        <p className="text-sm font-medium text-gray-700 mb-1">{t('callLogs.linkedOrder')}</p>
                        <div className="bg-white rounded p-3 border border-gray-200">
                          <p className="text-sm text-primary-600">{t('callLogs.orderId')}: {call.orderId}</p>
                        </div>
                      </div>
                    )}

                    {call.transcript && (
                      <div>
                        <div className="flex items-center space-x-2 mb-2">
                          <FileText className="w-4 h-4 text-gray-600" />
                          <p className="text-sm font-medium text-gray-700">{t('callLogs.transcript')}</p>
                        </div>
                        <div className="bg-white rounded p-4 border border-gray-200">
                          <p className="text-sm text-gray-800 whitespace-pre-wrap">{call.transcript}</p>
                        </div>
                      </div>
                    )}

                    {!call.transcript && (
                      <div className="text-sm text-gray-500 italic">
                        {t('callLogs.noTranscript')}
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
