/** @type {import('next').NextConfig} */
const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Camera is used only to scan the class code and, in school mode, for an on-device headcount photo.
  // Location is deliberately off: GPS is spoofable, and the design never trusts it.
  { key: 'Permissions-Policy', value: 'camera=(self), microphone=(), geolocation=(), payment=(), usb=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
];

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    // PGlite ships WebAssembly + data files that must be loaded from node_modules, not bundled.
    serverComponentsExternalPackages: ['@electric-sql/pglite', 'postgres'],
    outputFileTracingIncludes: { '/**': ['./drizzle/**'] },
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      // Guardian links carry a secret token in the path: never leak it in a Referer.
      { source: '/g/:token*', headers: [{ key: 'Referrer-Policy', value: 'no-referrer' }] },
      // The offline fallback is static HTML served by the service worker; it gets its own strict CSP.
      {
        source: '/offline-checkin.html',
        headers: [{ key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'; style-src 'unsafe-inline'; img-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; object-src 'none'" }],
      },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }, { key: 'Service-Worker-Allowed', value: '/' }] },
    ];
  },
};

export default nextConfig;
