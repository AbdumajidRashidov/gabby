// Simple in-memory rate limiter
// For production, consider using Redis or Upstash

interface RateLimitStore {
  [key: string]: {
    count: number;
    resetTime: number;
  };
}

const store: RateLimitStore = {};

// Clean up old entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  Object.keys(store).forEach((key) => {
    if (store[key].resetTime < now) {
      delete store[key];
    }
  });
}, 5 * 60 * 1000);

export interface RateLimitConfig {
  interval: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
}

export function rateLimit(config: RateLimitConfig) {
  const { interval, maxRequests } = config;

  return {
    check: (identifier: string): { success: boolean; limit: number; remaining: number; reset: number } => {
      const now = Date.now();
      const key = identifier;

      if (!store[key] || store[key].resetTime < now) {
        // New window or expired window
        store[key] = {
          count: 1,
          resetTime: now + interval,
        };

        return {
          success: true,
          limit: maxRequests,
          remaining: maxRequests - 1,
          reset: store[key].resetTime,
        };
      }

      // Within existing window
      store[key].count++;

      const success = store[key].count <= maxRequests;
      const remaining = Math.max(0, maxRequests - store[key].count);

      return {
        success,
        limit: maxRequests,
        remaining,
        reset: store[key].resetTime,
      };
    },
  };
}

// Helper function to get client identifier
export function getClientIdentifier(request: Request): string {
  // Try to get real IP from headers (works with most proxies/CDNs)
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');
  const cfConnectingIp = request.headers.get('cf-connecting-ip'); // Cloudflare

  const ip = cfConnectingIp || realIp || forwardedFor?.split(',')[0] || 'unknown';

  return ip;
}
