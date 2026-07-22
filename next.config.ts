import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow phones/tablets on the local network to use the dev server
  allowedDevOrigins: ["192.168.50.252"],
  images: {
    // Content images (product photos) are currently SVG placeholders from
    // Keystatic content; allow the optimizer to process them with the
    // standard security hardening until photos replace them.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
