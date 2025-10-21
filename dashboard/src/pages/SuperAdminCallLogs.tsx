import { useQuery } from '@tanstack/react-query';
import { useShops } from '@/hooks/useShops';
import { Card } from '@/components/ui/Card';
import { Phone, Clock, CheckCircle, XCircle, PhoneOff, Search, Filter } from 'lucide-react';
import { formatDuration, getRelativeTime } from '@/utils/formatters';
import { useMemo, useState } from 'react';
import apiClient from '@/api/client';

// Fetch all call logs (super admin version)
function useAllCallLogs() {
  return useQuery({
    queryKey: ['allCallLogs'],
    queryFn: async () => {
      const response = await apiClient.get('/api/admin/call-logs');
      return response.data.callLogs || [];
    },
    refetchInterval: 30000,
  });
}

export function SuperAdminCallLogs() {
  const { data: shops, isLoading: shopsLoading } = useShops();
  const { data: callLogs, isLoading: logsLoading } = useAllCallLogs();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [shopFilter, setShopFilter] = useState<string>('all');

  // Create a map of shop IDs to shop names
  const shopMap = useMemo(() => {
    if (!shops) return new Map();
    return new Map(shops.map((shop: any) => [shop._id, shop.name]));
  }, [shops]);

  // Filter call logs
  const filteredLogs = useMemo(() => {
    if (!callLogs) return [];

    return callLogs.filter((log: any) => {
      // Search filter
      const matchesSearch =
        searchQuery === '' ||
        log.customerPhone.includes(searchQuery) ||
        log.callSid?.toLowerCase().includes(searchQuery.toLowerCase());

      // Status filter
      const matchesStatus = statusFilter === 'all' || log.status === statusFilter;

      // Shop filter
      const matchesShop = shopFilter === 'all' || log.shopId === shopFilter;

      return matchesSearch && matchesStatus && matchesShop;
    });
  }, [callLogs, searchQuery, statusFilter, shopFilter]);

  // Calculate stats
  const stats = useMemo(() => {
    if (!callLogs) return { total: 0, completed: 0, failed: 0, avgDuration: 0 };

    const completed = callLogs.filter((log: any) => log.status === 'completed');
    const failed = callLogs.filter((log: any) =>
      ['failed', 'busy', 'no-answer'].includes(log.status)
    );
    const totalDuration = completed.reduce((sum: number, log: any) => sum + (log.duration || 0), 0);
    const avgDuration = completed.length > 0 ? totalDuration / completed.length : 0;

    return {
      total: callLogs.length,
      completed: completed.length,
      failed: failed.length,
      avgDuration,
    };
  }, [callLogs]);

  const isLoading = shopsLoading || logsLoading;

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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'failed':
        return <XCircle className="w-5 h-5 text-red-600" />;
      case 'busy':
      case 'no-answer':
        return <PhoneOff className="w-5 h-5 text-yellow-600" />;
      default:
        return <Phone className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      case 'busy':
      case 'no-answer':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="p-8 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">All Call Logs</h1>
        <p className="text-gray-600 mt-1">
          {filteredLogs.length} of {stats.total} calls
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Calls</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.total}</p>
            </div>
            <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
              <Phone className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Completed</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.completed}</p>
              <p className="text-sm text-green-600 mt-1">
                {stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0}% success
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Failed/Missed</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">{stats.failed}</p>
              <p className="text-sm text-red-600 mt-1">
                {stats.total > 0 ? Math.round((stats.failed / stats.total) * 100) : 0}% fail rate
              </p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <XCircle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Avg Duration</p>
              <p className="text-3xl font-bold text-gray-900 mt-1">
                {formatDuration(stats.avgDuration)}
              </p>
              <p className="text-sm text-gray-600 mt-1">Per call</p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <Clock className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </Card>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by phone number or call ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        <div className="flex gap-4">
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-9 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Statuses</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="busy">Busy</option>
              <option value="no-answer">No Answer</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={shopFilter}
              onChange={(e) => setShopFilter(e.target.value)}
              className="pl-9 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Shops</option>
              {shops?.map((shop: any) => (
                <option key={shop._id} value={shop._id}>
                  {shop.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Call Logs List */}
      <Card>
        <div className="divide-y divide-gray-200">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Phone className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">
                {searchQuery || statusFilter !== 'all' || shopFilter !== 'all'
                  ? 'No call logs match your filters'
                  : 'No call logs yet'}
              </p>
              <p className="text-sm mt-2">
                {searchQuery || statusFilter !== 'all' || shopFilter !== 'all'
                  ? 'Try adjusting your search or filters'
                  : 'Call logs will appear here when customers call'}
              </p>
            </div>
          ) : (
            filteredLogs.map((log: any) => (
              <div key={log._id} className="p-6 hover:bg-gray-50 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4 flex-1">
                    <div className="mt-1">{getStatusIcon(log.status)}</div>
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <p className="font-semibold text-gray-900">{log.customerPhone}</p>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            log.status
                          )}`}
                        >
                          {log.status}
                        </span>
                        <span className="text-sm text-purple-600 font-medium">
                          {shopMap.get(log.shopId) || 'Unknown Shop'}
                        </span>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{log.duration ? formatDuration(log.duration) : 'N/A'}</span>
                        </div>
                        <span>{getRelativeTime(log.createdAt)}</span>
                        {log.orderId && (
                          <span className="text-green-600 font-medium">Order Created</span>
                        )}
                      </div>

                      {log.transcript && (
                        <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                          <p className="text-xs font-medium text-gray-700 mb-1">Transcript:</p>
                          <p className="text-sm text-gray-600 italic">{log.transcript}</p>
                        </div>
                      )}

                      {log.callSid && (
                        <p className="text-xs text-gray-500 mt-2">Call ID: {log.callSid}</p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
