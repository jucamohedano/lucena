import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Allow phones/tablets on the local network to use the dev server
  allowedDevOrigins: ["192.168.50.252", "127.0.0.1"],
  // The root layout (nav, footer, basket catalog) reads content/ from disk
  // on every dynamically-rendered route, so the files must be traced into
  // every function bundle, not just the checkout route.
  outputFileTracingIncludes: {
    "/**": ["./content/**/*"],
  },
  images: {
    // Content images (product photos) are currently SVG placeholders from
    // Keystatic content; allow the optimizer to process them with the
    // standard security hardening until photos replace them.
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
};

export default nextConfig;
