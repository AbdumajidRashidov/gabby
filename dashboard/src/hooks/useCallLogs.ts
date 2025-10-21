import { useQuery } from '@tanstack/react-query';
import { getCallLogs } from '../api/callLogs';
import { useAuth } from '../contexts/AuthContext';

// Fetch call logs
export function useCallLogs() {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['callLogs', user?.shopId],
    queryFn: async () => {
      const response = await getCallLogs(user?.shopId);
      return response.callLogs;
    },
    refetchInterval: 30000, // Refresh every 30 seconds
  });
}
