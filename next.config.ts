import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow phones/tablets on the local network to use the dev server
  allowedDevOrigins: ["192.168.50.252"],
};

export default nextConfig;
