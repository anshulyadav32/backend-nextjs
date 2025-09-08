import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  // Since we're running as API-only backend
  reactStrictMode: true,
  poweredByHeader: false
};

export default nextConfig;
