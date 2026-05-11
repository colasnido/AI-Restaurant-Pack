import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow Next.js dev server resources (HMR, _next/* assets) to be reached
  // when the app is accessed via an ngrok tunnel during development.
  // ngrok free tier issues *.ngrok-free.dev / *.ngrok-free.app subdomains.
  allowedDevOrigins: ["*.ngrok-free.dev", "*.ngrok-free.app"],

  // Default Server Action body size is 1MB, which rejects most photos before
  // our publishToInstagramAction even runs. Bump to 10MB to match our app-level
  // 8MB image cap (with a little headroom for FormData overhead).
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
