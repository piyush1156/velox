/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: false,
  compress: true,
  poweredByHeader: false,
  async headers() {
    return [
      {
        // Frame sequences and posters are content-addressed by version folder
        // (/v2/), so they can be cached forever; a new cut ships as /v3/.
        source: '/:folder(frames|moto-frames|legend-frames)/v2/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      {
        source: '/posters/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
