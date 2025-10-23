import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Security headers are handled in middleware.ts for better flexibility
  // Additional Next.js specific configurations
  poweredByHeader: false, // Remove X-Powered-By header for security

  // Enable standalone output for Docker optimization
  output: 'standalone',

  // Image optimization configuration
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },

  // Redirects for common security patterns
  async redirects() {
    return [
      // Redirect .env files to 404 (extra security)
      {
        source: '/.env',
        destination: '/404',
        permanent: false,
      },
      {
        source: '/.env.local',
        destination: '/404',
        permanent: false,
      },
    ];
  },

  // Custom headers for specific routes
  async headers() {
    return [
      {
        // Apply headers to all routes
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
