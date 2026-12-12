import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Legacy static pages keep their public URLs (Play Console, app-ads, store listings).
  async rewrites() {
    return [
      { source: "/family-policy", destination: "/nexora_family_policy.html" },
      { source: "/delete-account", destination: "/delete_account_guide.html" },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          // Firebase popup sign-in needs the opener relationship preserved.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
        ],
      },
    ];
  },
};

export default nextConfig;
