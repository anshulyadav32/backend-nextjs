import type { NextConfig } from "next";


const nextConfig: NextConfig = {
  output: 'standalone',
  // Since we're running as API-only backend
  reactStrictMode: true,
  poweredByHeader: false,
  outputFileTracingRoot: __dirname,
};

export default nextConfig;
