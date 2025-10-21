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
