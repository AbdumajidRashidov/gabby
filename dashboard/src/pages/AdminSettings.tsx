import { Card } from '@/components/ui/Card';
import { Shield, Database, Bell, Users, Lock, Activity } from 'lucide-react';

export function AdminSettings() {
  return (
    <div className="p-8 space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Admin Settings</h1>
        <p className="text-gray-500 mt-1">System configuration and audit logs</p>
      </div>

      {/* Settings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* System Configuration */}
        <Card title="System Configuration" subtitle="Global system settings">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Database className="w-5 h-5 text-purple-600" />
                <div>
                  <p className="font-medium text-gray-900">Database</p>
                  <p className="text-sm text-gray-500">MongoDB connection</p>
                </div>
              </div>
              <span className="text-sm text-green-600 font-medium">Connected</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Bell className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="font-medium text-gray-900">Notifications</p>
                  <p className="text-sm text-gray-500">SMS & Email alerts</p>
                </div>
              </div>
              <span className="text-sm text-green-600 font-medium">Enabled</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-indigo-600" />
                <div>
                  <p className="font-medium text-gray-900">API Rate Limiting</p>
                  <p className="text-sm text-gray-500">Request throttling</p>
                </div>
              </div>
              <span className="text-sm text-green-600 font-medium">Active</span>
            </div>
          </div>
        </Card>

        {/* Security Settings */}
        <Card title="Security Settings" subtitle="Authentication and access control">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Lock className="w-5 h-5 text-red-600" />
                <div>
                  <p className="font-medium text-gray-900">API Key Encryption</p>
                  <p className="text-sm text-gray-500">AES-256</p>
                </div>
              </div>
              <span className="text-sm text-green-600 font-medium">Enabled</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Shield className="w-5 h-5 text-yellow-600" />
                <div>
                  <p className="font-medium text-gray-900">2FA Authentication</p>
                  <p className="text-sm text-gray-500">Two-factor auth</p>
                </div>
              </div>
              <span className="text-sm text-yellow-600 font-medium">Coming Soon</span>
            </div>

            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
              <div className="flex items-center gap-3">
                <Users className="w-5 h-5 text-green-600" />
                <div>
                  <p className="font-medium text-gray-900">Session Management</p>
                  <p className="text-sm text-gray-500">Auto-logout</p>
                </div>
              </div>
              <span className="text-sm text-green-600 font-medium">Active</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Audit Logs */}
      <Card title="Recent Audit Logs" subtitle="System activity tracking">
        <div className="space-y-3">
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-blue-900">System Started</p>
                <p className="text-sm text-blue-700 mt-1">Application server initialized</p>
              </div>
              <span className="text-xs text-blue-600">Just now</span>
            </div>
          </div>

          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-green-900">Super Admin Login</p>
                <p className="text-sm text-green-700 mt-1">Successful authentication</p>
              </div>
              <span className="text-xs text-green-600">5 minutes ago</span>
            </div>
          </div>

          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-start justify-between">
              <div>
                <p className="font-medium text-purple-900">Dashboard Access</p>
                <p className="text-sm text-purple-700 mt-1">Super admin panel accessed</p>
              </div>
              <span className="text-xs text-purple-600">10 minutes ago</span>
            </div>
          </div>
        </div>
      </Card>

      {/* System Information */}
      <Card title="System Information" subtitle="Platform details">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-gray-500">Environment</p>
            <p className="text-lg font-semibold text-gray-900">Production</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Version</p>
            <p className="text-lg font-semibold text-gray-900">1.0.0</p>
          </div>
          <div>
            <p className="text-sm text-gray-500">API Base URL</p>
            <p className="text-lg font-semibold text-gray-900 truncate">
              {import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000'}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500">Last Deployment</p>
            <p className="text-lg font-semibold text-gray-900">Today</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
