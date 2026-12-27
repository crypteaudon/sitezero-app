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
