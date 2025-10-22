import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  // Clone the request headers
  const requestHeaders = new Headers(request.headers);

  // Create response
  const response = NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });

  // Get the site URL for CSP directives
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://trygabby.ai';
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Content Security Policy
  const cspDirectives = [
    "default-src 'self'",
    // Allow scripts from self, Google Analytics, and inline scripts (required for Next.js)
    isDevelopment
      ? "script-src 'self' 'unsafe-eval' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com"
      : "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com",
    // Allow styles from self and inline styles (required for Tailwind/Next.js)
    "style-src 'self' 'unsafe-inline'",
    // Allow images from self, data URIs, and common CDNs
    "img-src 'self' data: https: blob:",
    // Allow fonts from self and data URIs
    "font-src 'self' data:",
    // Allow connections to self, Google Analytics, and Google Sheets
    "connect-src 'self' https://www.google-analytics.com https://script.google.com https://www.googletagmanager.com",
    // Allow frames from self (for future embeds)
    "frame-src 'self'",
    // Object, media, and other restrictions
    "object-src 'none'",
    "media-src 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    // Upgrade insecure requests in production
    isDevelopment ? "" : "upgrade-insecure-requests",
  ].filter(Boolean).join('; ');

  // Security Headers
  const securityHeaders = {
    // Content Security Policy
    'Content-Security-Policy': cspDirectives,

    // Prevent clickjacking
    'X-Frame-Options': 'SAMEORIGIN',

    // Prevent MIME type sniffing
    'X-Content-Type-Options': 'nosniff',

    // Enable XSS protection (legacy browsers)
    'X-XSS-Protection': '1; mode=block',

    // Referrer Policy
    'Referrer-Policy': 'strict-origin-when-cross-origin',

    // Permissions Policy (formerly Feature Policy)
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',

    // Strict Transport Security (HSTS) - only in production
    ...(isDevelopment ? {} : {
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload',
    }),
  };

  // CORS headers for API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    // Allow requests from your domain and localhost (for development)
    const allowedOrigins = [
      siteUrl,
      'http://localhost:3000',
      'http://localhost:3001',
    ];

    const origin = request.headers.get('origin');

    if (origin && (allowedOrigins.includes(origin) || isDevelopment)) {
      response.headers.set('Access-Control-Allow-Origin', origin);
    }

    response.headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    response.headers.set('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight requests
    if (request.method === 'OPTIONS') {
      return new NextResponse(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': origin || '*',
          'Access-Control-Allow-Methods': 'POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }
  }

  // Apply all security headers
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });

  return response;
}

// Configure which routes use this middleware
export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public files (public folder)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.svg$|.*\\.png$|.*\\.jpg$|.*\\.jpeg$|.*\\.gif$|.*\\.webp$).*)',
  ],
};
