import { useOrders } from '@/hooks/useOrders';
import { useShops } from '@/hooks/useShops';
import { useDebounce } from '@/hooks/useDebounce';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatOrderNumber, getRelativeTime } from '@/utils/formatters';
import { Truck, Store, ShoppingBag, Search, Filter } from 'lucide-react';
import { useMemo, useState, useEffect } from 'react';
import { Order, Shop } from '@/types';

export function SuperAdminOrders() {
  const [page, setPage] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [shopFilter, setShopFilter] = useState<string>('all');

  // Debounce search query to avoid excessive API calls
  const debouncedSearch = useDebounce(searchQuery, 500);

  // Reset to page 1 when filters change
  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, statusFilter, shopFilter]);

  const { data: ordersData, isLoading: ordersLoading } = useOrders({
    page,
    limit: 50,
    status: statusFilter !== 'all' ? statusFilter as any : undefined,
    shopId: shopFilter !== 'all' ? shopFilter : undefined,
    search: debouncedSearch || undefined,
  });
  const { data: shops, isLoading: shopsLoading } = useShops();

  const orders = ordersData?.orders || [];
  const pagination = ordersData?.pagination;

  // Create a map of shop IDs to shop names
  const shopMap = useMemo(() => {
    if (!shops) return new Map();
    return new Map(shops.map((shop: Shop) => [shop._id, shop.name]));
  }, [shops]);

  // No client-side filtering needed anymore - all done server-side
  const filteredOrders = orders;

  const isLoading = ordersLoading || shopsLoading;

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
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">All Orders</h1>
          <p className="text-gray-600 mt-1">
            Showing {filteredOrders.length} orders on page {pagination?.currentPage || 1} of {pagination?.totalPages || 1}
            {' '}({pagination?.totalCount || 0} total)
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by customer, phone, or order number..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
          {searchQuery && searchQuery !== debouncedSearch && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-purple-600"></div>
            </div>
          )}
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
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="preparing">Preparing</option>
              <option value="ready">Ready</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="relative">
            <Store className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <select
              value={shopFilter}
              onChange={(e) => setShopFilter(e.target.value)}
              className="pl-9 pr-8 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent appearance-none bg-white"
            >
              <option value="all">All Shops</option>
              {shops?.map((shop: Shop) => (
                <option key={shop._id} value={shop._id}>
                  {shop.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      {filteredOrders && filteredOrders.length === 0 ? (
        <Card>
          <div className="text-center py-12 text-gray-500">
            <ShoppingBag className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg">
              {searchQuery || statusFilter !== 'all' || shopFilter !== 'all'
                ? 'No orders match your filters'
                : 'No orders yet'}
            </p>
            <p className="text-sm mt-2">
              {searchQuery || statusFilter !== 'all' || shopFilter !== 'all'
                ? 'Try adjusting your search or filters'
                : 'Orders will appear here when customers place them'}
            </p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredOrders?.map((order: Order) => (
            <Card key={order._id} className="hover:shadow-lg transition-shadow">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-2xl font-bold text-gray-900">
                      {formatOrderNumber(order.orderNumber)}
                    </div>
                    <div className="text-gray-600 text-sm mt-1">{order.customerName}</div>
                    <div className="text-gray-500 text-xs">{order.customerPhone}</div>
                    <div className="text-purple-600 text-xs font-medium mt-1">
                      {shopMap.get(order.shopId) || 'Unknown Shop'}
                    </div>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-medium ${
                      order.status === 'pending'
                        ? 'bg-yellow-100 text-yellow-800'
                        : order.status === 'confirmed'
                        ? 'bg-blue-100 text-blue-800'
                        : order.status === 'preparing'
                        ? 'bg-purple-100 text-purple-800'
                        : order.status === 'ready'
                        ? 'bg-green-100 text-green-800'
                        : order.status === 'delivered'
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-100 text-gray-800'
                    }`}
                  >
                    {order.status.replace('_', ' ')}
                  </span>
                </div>

                {/* Order Type */}
                <div className="flex items-center gap-2 text-sm text-gray-700">
                  {order.orderType === 'delivery' ? (
                    <>
                      <Truck className="w-4 h-4" />
                      <span>Delivery</span>
                    </>
                  ) : (
                    <>
                      <Store className="w-4 h-4" />
                      <span>Collection</span>
                    </>
                  )}
                </div>

                {/* Items */}
                <div className="border-t pt-3 space-y-1">
                  {order.items.map((item, idx: number) => (
                    <div key={idx} className="text-sm text-gray-700 flex justify-between">
                      <span>
                        {item.quantity}x {item.name} {item.size && `(${item.size})`}
                      </span>
                      <span className="text-gray-500">{formatCurrency(item.price)}</span>
                    </div>
                  ))}
                </div>

                {/* Delivery Address */}
                {order.orderType === 'delivery' && order.address && (
                  <div className="text-xs text-gray-600 border-t pt-2">
                    <p className="font-medium mb-1">Delivery Address:</p>
                    <p>{order.address.line1}</p>
                    {order.address.line2 && <p>{order.address.line2}</p>}
                    <p>
                      {order.address.city}, {order.address.postcode}
                    </p>
                  </div>
                )}

                {/* Special Instructions */}
                {order.specialInstructions && (
                  <div className="text-xs text-gray-600 border-t pt-2">
                    <p className="font-medium mb-1">Special Instructions:</p>
                    <p className="italic">{order.specialInstructions}</p>
                  </div>
                )}

                {/* Total */}
                <div className="border-t pt-3 flex justify-between items-center">
                  <span className="font-semibold text-gray-900">Total</span>
                  <span className="text-xl font-bold text-gray-900">
                    {formatCurrency(order.total)}
                  </span>
                </div>

                {/* Time */}
                <div className="text-xs text-gray-500">{getRelativeTime(order.createdAt)}</div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 bg-white border-t border-gray-200 sm:px-6 rounded-b-lg">
            <div className="flex justify-between flex-1 sm:hidden">
              <button
                onClick={() => setPage(page - 1)}
                disabled={!pagination.hasPrevPage}
                className="relative inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={!pagination.hasNextPage}
                className="relative ml-3 inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
              <div>
                <p className="text-sm text-gray-700">
                  Showing page <span className="font-medium">{pagination.currentPage}</span> of{' '}
                  <span className="font-medium">{pagination.totalPages}</span>
                  {' '}({pagination.totalCount} total orders)
                </p>
              </div>
              <div>
                <nav className="isolate inline-flex -space-x-px rounded-md shadow-sm" aria-label="Pagination">
                  <button
                    onClick={() => setPage(page - 1)}
                    disabled={!pagination.hasPrevPage}
                    className="relative inline-flex items-center rounded-l-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Previous</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M12.79 5.23a.75.75 0 01-.02 1.06L8.832 10l3.938 3.71a.75.75 0 11-1.04 1.08l-4.5-4.25a.75.75 0 010-1.08l4.5-4.25a.75.75 0 011.06.02z" clipRule="evenodd" />
                    </svg>
                  </button>

                  {/* Page numbers */}
                  {Array.from({ length: Math.min(pagination.totalPages, 5) }, (_, i) => {
                    const pageNum = i + 1;
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setPage(pageNum)}
                        className={`relative inline-flex items-center px-4 py-2 text-sm font-semibold ${
                          pageNum === pagination.currentPage
                            ? 'z-10 bg-purple-600 text-white focus:z-20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-purple-600'
                            : 'text-gray-900 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => setPage(page + 1)}
                    disabled={!pagination.hasNextPage}
                    className="relative inline-flex items-center rounded-r-md px-2 py-2 text-gray-400 ring-1 ring-inset ring-gray-300 hover:bg-gray-50 focus:z-20 focus:outline-offset-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <span className="sr-only">Next</span>
                    <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                      <path fillRule="evenodd" d="M7.21 14.77a.75.75 0 01.02-1.06L11.168 10 7.23 6.29a.75.75 0 111.04-1.08l4.5 4.25a.75.75 0 010 1.08l-4.5 4.25a.75.75 0 01-1.06-.02z" clipRule="evenodd" />
                    </svg>
                  </button>
                </nav>
              </div>
            </div>
          </div>
      )}
    </div>
  );
}
