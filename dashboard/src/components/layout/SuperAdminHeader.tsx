import { Shield } from 'lucide-react';
import { useEffect, useState } from 'react';

export function SuperAdminHeader() {
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-white border-b border-purple-200 px-8 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-purple-600" />
          <div>
            <h1 className="text-xl font-bold text-gray-900">Super Admin Panel</h1>
            <p className="text-sm text-gray-500">System-wide control and monitoring</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">
            {currentTime.toLocaleDateString('en-GB', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
          <p className="text-lg font-semibold text-purple-600">
            {currentTime.toLocaleTimeString('en-GB')}
          </p>
        </div>
      </div>
    </header>
  );
}
