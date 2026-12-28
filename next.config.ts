import type { NextConfig } from 'next';

const seguranca = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
];
const umAno = [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }];

const config: NextConfig = {
  output: 'standalone',
  agentRules: false,
  poweredByHeader: false,
  images: { unoptimized: true }, // as fotos já são reduzidas no envio
  serverExternalPackages: ['sharp', 'nodemailer'],
  experimental: { globalNotFound: true, serverActions: { bodySizeLimit: '1mb' }, proxyClientMaxBodySize: '20mb' },
  async headers() {
    return [
      { source: '/:path*', headers: seguranca },
      { source: '/fontes/:path*', headers: umAno },
      { source: '/fotos/:path*', headers: umAno },
      { source: '/pecas/:path*', headers: umAno },
    ];
  },
};
export default config;
