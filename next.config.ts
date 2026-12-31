import type { NextConfig } from "next";

// The dashboard opens inside the SiteZero app (GoHighLevel, on its own domains and our
// white-label one). Only those may frame it; everything else keeps browsers' defaults.
const FRAME_ANCESTORS = [
  "'self'",
  "https://app.gohighlevel.com",
  "https://*.gohighlevel.com",
  "https://*.leadconnectorhq.com",
  "https://*.msgsndr.com",
  ...(process.env.GHL_APP_ORIGIN ? [process.env.GHL_APP_ORIGIN] : []),
].join(" ");

const nextConfig: NextConfig = {
  async headers() {
    const frame = [{ key: "Content-Security-Policy", value: `frame-ancestors ${FRAME_ANCESTORS}` }];
    return [
      { source: "/dashboard", headers: frame },
      { source: "/dashboard/:path*", headers: frame },
      { source: "/ghl", headers: frame },
      { source: "/portal", headers: frame },
      // Admin is never framed.
      { source: "/admin", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
      { source: "/admin/:path*", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'" }] },
    ];
  },
  cacheComponents: true,
  // Logo drawing: native PNG renderer stays external; bundled fonts ship with the logo routes and pages.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: {
    "/api/logo/**": ["./assets/fonts/**"],
    "/dashboard/**": ["./assets/fonts/**", "./public/brand-examples/**"],
    "/admin/**": ["./assets/fonts/**"],
    "/brand-kit-sample": ["./assets/fonts/**"],
    "/api/site-icon/**": ["./assets/fonts/**"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
