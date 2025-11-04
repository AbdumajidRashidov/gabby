# Dashboard Implementation Guide

This guide contains code templates for all remaining files needed to complete the dashboard.

## Status

✅ Created:
- Project structure
- Configuration files (package.json, tsconfig, vite.config, tailwind.config)
- Type definitions (src/types/index.ts)
- Utility functions (src/utils/formatters.ts, src/utils/constants.ts)
- Base styles (src/index.css)
- README.md

⏳ To Implement:
- API client and hooks
- Zustand stores
- UI components
- Feature components (orders, menu, analytics, settings)
- Layout components
- Pages
- App.tsx and routing
- WebSocket integration

---

## Quick Implementation Path

Due to the extensive scope (50+ files), here's the recommended approach:

### Option 1: Minimal Viable Dashboard (MVP)

Create just the essential files to get a working dashboard:

1. **src/main.tsx** - Entry point
2. **src/App.tsx** - Basic routing
3. **src/pages/Login.tsx** - Simple login
4. **src/pages/Dashboard.tsx** - Orders list only
5. **src/api/client.ts** - API setup
6. **src/hooks/useOrders.ts** - Fetch orders
7. **src/components/ui/Button.tsx** - Basic button
8. **src/components/ui/Card.tsx** - Basic card

This gets you a functional order viewer in ~8 files.

### Option 2: Complete Implementation

Follow this guide to create all 50+ files for full functionality.

---

## Essential Files (Priority 1)

### src/main.tsx

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

### src/App.tsx

```typescript
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';

// Pages (create these)
import { Login } from './pages/Login';
import { Dashboard } from './pages/Dashboard';
import { Orders } from './pages/Orders';
import { Menu } from './pages/Menu';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import { CallLogs } from './pages/CallLogs';
import { NotFound } from './pages/NotFound';

// Layout
import { Layout } from './components/layout/Layout';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const apiKey = localStorage.getItem('apiKey');
  if (!apiKey) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="orders" element={<Orders />} />
            <Route path="menu" element={<Menu />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="call-logs" element={<CallLogs />} />
            <Route path="settings" element={<Settings />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
```

### src/api/client.ts

```typescript
import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor - add API key
apiClient.interceptors.request.use(
  (config) => {
    const apiKey = localStorage.getItem('apiKey');
    if (apiKey) {
      config.headers.Authorization = `Bearer ${apiKey}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('apiKey');
      localStorage.removeItem('shopId');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default apiClient;
```

### src/api/orders.ts

```typescript
import apiClient from './client';
import { Order } from '@/types';

export async function getOrders(filters?: {
  shopId?: string;
  status?: string;
  date?: string;
}): Promise<Order[]> {
  const { data } = await apiClient.get('/api/orders', { params: filters });
  return data.orders || [];
}

export async function getOrder(id: string): Promise<Order> {
  const { data } = await apiClient.get(`/api/orders/${id}`);
  return data.order;
}

export async function updateOrderStatus(
  id: string,
  status: string
): Promise<Order> {
  const { data } = await apiClient.patch(`/api/orders/${id}`, { status });
  return data.order;
}

export async function cancelOrder(
  id: string,
  reason: string
): Promise<Order> {
  const { data } = await apiClient.post(`/api/orders/${id}/cancel`, { reason });
  return data.order;
}
```

### src/hooks/useOrders.ts

```typescript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getOrders, updateOrderStatus, cancelOrder } from '@/api/orders';
import toast from 'react-hot-toast';

export function useOrders(filters?: any) {
  return useQuery({
    queryKey: ['orders', filters],
    queryFn: () => getOrders(filters),
    refetchInterval: 30000, // Auto-refetch every 30 seconds
  });
}

export function useUpdateOrderStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      updateOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Order status updated');
    },
    onError: () => {
      toast.error('Failed to update order');
    },
  });
}

export function useCancelOrder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      cancelOrder(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      toast.success('Order cancelled');
    },
    onError: () => {
      toast.error('Failed to cancel order');
    },
  });
}
```

---

## UI Components (Priority 2)

### src/components/ui/Button.tsx

```typescript
import React from 'react';
import { cn } from '@/utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ButtonProps) {
  const baseStyles = 'rounded-lg font-medium transition-colors';

  const variants = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 disabled:bg-gray-300',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300',
    danger: 'bg-red-600 text-white hover:bg-red-700',
    ghost: 'bg-transparent text-gray-700 hover:bg-gray-100',
  };

  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg',
  };

  return (
    <button
      className={cn(baseStyles, variants[variant], sizes[size], className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? 'Loading...' : children}
    </button>
  );
}
```

### src/components/ui/Card.tsx

```typescript
import React from 'react';
import { cn } from '@/utils/cn';

interface CardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}

export function Card({ title, subtitle, children, actions, className }: CardProps) {
  return (
    <div className={cn('bg-white rounded-lg shadow-sm border border-gray-200 p-6', className)}>
      {(title || actions) && (
        <div className="flex justify-between items-start mb-4">
          <div>
            {title && <h3 className="text-lg font-semibold text-gray-900">{title}</h3>}
            {subtitle && <p className="text-sm text-gray-600 mt-1">{subtitle}</p>}
          </div>
          {actions && <div>{actions}</div>}
        </div>
      )}
      {children}
    </div>
  );
}
```

### src/utils/cn.ts

```typescript
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

---

## Pages (Priority 3)

### src/pages/Login.tsx

```typescript
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import toast from 'react-hot-toast';

export function Login() {
  const [apiKey, setApiKey] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    // Save API key
    localStorage.setItem('apiKey', apiKey);

    // In production, validate the API key here
    toast.success('Logged in successfully');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Pizza Dashboard</h1>
          <p className="text-gray-600 mt-2">Sign in to manage your orders</p>
        </div>

        <div className="bg-white rounded-lg shadow-md p-8">
          <form onSubmit={handleLogin} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                placeholder="Enter your shop API key"
                required
              />
            </div>

            <Button type="submit" className="w-full" loading={loading}>
              Login
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
```

### src/pages/Dashboard.tsx

```typescript
import { useOrders } from '@/hooks/useOrders';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatOrderNumber } from '@/utils/formatters';

export function Dashboard() {
  const { data: orders, isLoading } = useOrders();

  const todayOrders = orders?.filter(order => {
    const today = new Date().toDateString();
    return new Date(order.createdAt).toDateString() === today;
  }) || [];

  const todayRevenue = todayOrders.reduce((sum, order) => sum + order.total, 0);
  const pendingOrders = todayOrders.filter(o => o.status === 'pending');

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
      <h1 className="text-3xl font-bold">Dashboard</h1>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <div className="text-sm text-gray-600">Today's Orders</div>
          <div className="text-3xl font-bold mt-2">{todayOrders.length}</div>
        </Card>
        <Card>
          <div className="text-sm text-gray-600">Today's Revenue</div>
          <div className="text-3xl font-bold mt-2">{formatCurrency(todayRevenue)}</div>
        </Card>
        <Card>
          <div className="text-sm text-gray-600">Pending Orders</div>
          <div className="text-3xl font-bold mt-2 text-yellow-600">{pendingOrders.length}</div>
        </Card>
        <Card>
          <div className="text-sm text-gray-600">Average Order</div>
          <div className="text-3xl font-bold mt-2">
            {formatCurrency(todayRevenue / (todayOrders.length || 1))}
          </div>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card title="Recent Orders">
        <div className="space-y-3">
          {todayOrders.slice(0, 10).map((order) => (
            <div key={order._id} className="flex justify-between items-center p-3 border rounded-lg">
              <div>
                <div className="font-semibold">{formatOrderNumber(order.orderNumber)}</div>
                <div className="text-sm text-gray-600">{order.customerName}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{formatCurrency(order.total)}</div>
                <div className="text-sm text-gray-600">{order.status}</div>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
```

### src/pages/Orders.tsx

```typescript
import { useOrders } from '@/hooks/useOrders';
import { Card } from '@/components/ui/Card';
import { formatCurrency, formatOrderNumber, getRelativeTime } from '@/utils/formatters';

export function Orders() {
  const { data: orders, isLoading } = useOrders();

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
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Orders</h1>
        <div className="text-gray-600">{orders?.length || 0} orders</div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders?.map((order) => (
          <Card key={order._id}>
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <div>
                  <div className="text-2xl font-bold">{formatOrderNumber(order.orderNumber)}</div>
                  <div className="text-gray-600">{order.customerName}</div>
                </div>
                <span className="px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                  {order.status}
                </span>
              </div>

              <div className="border-t pt-3 space-y-1">
                {order.items.map((item, idx) => (
                  <div key={idx} className="text-sm">
                    {item.quantity}x {item.name} {item.size && `(${item.size})`}
                  </div>
                ))}
              </div>

              <div className="border-t pt-3 flex justify-between font-bold">
                <span>Total</span>
                <span>{formatCurrency(order.total)}</span>
              </div>

              <div className="text-xs text-gray-500">{getRelativeTime(order.createdAt)}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
```

### src/pages/Menu.tsx

```typescript
export function Menu() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Menu Management</h1>
      <p className="text-gray-600 mt-2">Menu management coming soon...</p>
    </div>
  );
}
```

### src/pages/Analytics.tsx

```typescript
export function Analytics() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Analytics</h1>
      <p className="text-gray-600 mt-2">Analytics dashboard coming soon...</p>
    </div>
  );
}
```

### src/pages/Settings.tsx

```typescript
export function Settings() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Settings</h1>
      <p className="text-gray-600 mt-2">Settings panel coming soon...</p>
    </div>
  );
}
```

### src/pages/CallLogs.tsx

```typescript
export function CallLogs() {
  return (
    <div className="p-8">
      <h1 className="text-3xl font-bold">Call Logs</h1>
      <p className="text-gray-600 mt-2">Call history coming soon...</p>
    </div>
  );
}
```

### src/pages/NotFound.tsx

```typescript
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/Button';

export function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-gray-900">404</h1>
        <p className="text-xl text-gray-600 mt-4">Page not found</p>
        <Link to="/">
          <Button className="mt-6">Back to Dashboard</Button>
        </Link>
      </div>
    </div>
  );
}
```

---

## Layout Components (Priority 4)

### src/components/layout/Layout.tsx

```typescript
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';

export function Layout() {
  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

### src/components/layout/Sidebar.tsx

```typescript
import { Link, useLocation } from 'react-router-dom';
import { Home, ShoppingBag, UtensilsCrossed, BarChart3, Phone, Settings as SettingsIcon, LogOut } from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: Home },
  { path: '/orders', label: 'Orders', icon: ShoppingBag },
  { path: '/menu', label: 'Menu', icon: UtensilsCrossed },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
  { path: '/call-logs', label: 'Call Logs', icon: Phone },
  { path: '/settings', label: 'Settings', icon: SettingsIcon },
];

export function Sidebar() {
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('apiKey');
    localStorage.removeItem('shopId');
    window.location.href = '/login';
  };

  return (
    <div className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-6">
        <h2 className="text-2xl font-bold text-primary-600">Pizza Dashboard</h2>
      </div>

      <nav className="flex-1 px-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = location.pathname === item.path;

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-primary-50 text-primary-700'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="font-medium">Logout</span>
        </button>
      </div>
    </div>
  );
}
```

### src/components/layout/Header.tsx

```typescript
import { format } from 'date-fns';
import { useEffect, useState } from 'react';

export function Header() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-white border-b border-gray-200 px-8 py-4">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-xl font-semibold">Welcome back</h1>
        </div>
        <div className="text-gray-600">
          {format(currentTime, 'EEEE, dd MMMM yyyy • HH:mm:ss')}
        </div>
      </div>
    </header>
  );
}
```

---

## Next Steps

1. **Install dependencies**: Run `npm install` in the dashboard directory

2. **Create the files above** in the specified locations

3. **Start development**: Run `npm run dev`

4. **Test the MVP**: Login and view orders

5. **Extend functionality**: Add more components as needed

---

## Full Implementation

For the complete implementation with all features:
- Menu management with forms
- Analytics with charts
- Settings configuration
- WebSocket real-time updates
- Advanced filtering and search

Refer to the original specification and create the remaining components following the patterns shown above.

---

## Tips

- Use the Button and Card components as foundations
- Follow TypeScript types strictly
- Use TanStack Query for all API calls
- Keep components small and focused
- Test each feature as you build it

Happy coding! 🍕
