import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'react-hot-toast';
import ErrorBoundary from './components/ErrorBoundary';

// Pages
import { Login } from './pages/Login';
import { SuperAdminLogin } from './pages/SuperAdminLogin';
import { Dashboard } from './pages/Dashboard';
import { Orders } from './pages/Orders';
import { Shops } from './pages/Shops';
import { Menu } from './pages/Menu';
import { Analytics } from './pages/Analytics';
import { Settings } from './pages/Settings';
import { CallLogs } from './pages/CallLogs';
import { NotFound } from './pages/NotFound';

// Super Admin Pages
import { SuperAdminDashboard } from './pages/SuperAdminDashboard';
import { SuperAdminAnalytics } from './pages/SuperAdminAnalytics';
import { SuperAdminShops } from './pages/SuperAdminShops';
import { SuperAdminOrders } from './pages/SuperAdminOrders';
import { SuperAdminCallLogs } from './pages/SuperAdminCallLogs';
import { SystemMonitoring } from './pages/SystemMonitoring';
import { AdminSettings } from './pages/AdminSettings';

// Layout
import { Layout } from './components/layout/Layout';
import { SuperAdminLayout } from './components/layout/SuperAdminLayout';

// Context
import { AuthProvider, useAuth } from './contexts/AuthContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000,
    },
  },
});

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();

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

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function SuperAdminLoginRoute({ children }: { children: React.ReactNode }) {
  const { isSuperAdmin, isAuthenticated, isLoading } = useAuth();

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

  if (isAuthenticated && isSuperAdmin) {
    return <Navigate to="/super-admin" replace />;
  }

  return <>{children}</>;
}

function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const { isSuperAdmin, isAuthenticated, isLoading } = useAuth();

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

  if (!isAuthenticated) {
    return <Navigate to="/super/login" replace />;
  }

  if (!isSuperAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/super/login"
              element={
                <SuperAdminLoginRoute>
                  <SuperAdminLogin />
                </SuperAdminLoginRoute>
              }
            />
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
              <Route
                path="shops"
                element={
                  <SuperAdminRoute>
                    <Shops />
                  </SuperAdminRoute>
                }
              />
              <Route path="menu" element={<Menu />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="call-logs" element={<CallLogs />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* Super Admin Routes */}
            <Route
              path="/super-admin"
              element={
                <SuperAdminRoute>
                  <SuperAdminLayout />
                </SuperAdminRoute>
              }
            >
              <Route index element={<SuperAdminDashboard />} />
              <Route path="shops" element={<SuperAdminShops />} />
              <Route path="analytics" element={<SuperAdminAnalytics />} />
              <Route path="orders" element={<SuperAdminOrders />} />
              <Route path="call-logs" element={<SuperAdminCallLogs />} />
              <Route path="monitoring" element={<SystemMonitoring />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            <Route path="*" element={<NotFound />} />
          </Routes>
          </BrowserRouter>
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3000,
              style: {
                background: '#363636',
                color: '#fff',
              },
            }}
          />
        </AuthProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
