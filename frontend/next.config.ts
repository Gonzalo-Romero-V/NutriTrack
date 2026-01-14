import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Optimizaciones para desarrollo y hot reload mejorado
  ...(process.env.NODE_ENV === 'development' && {
    webpack: (config, { dev, isServer }) => {
      if (dev && !isServer) {
        // Mejorar detección de cambios, especialmente útil en Windows
        config.watchOptions = {
          poll: 1000, // Verificar cambios cada segundo
          aggregateTimeout: 300, // Esperar 300ms antes de recompilar
          ignored: /node_modules/,
        };
      }
      return config;
    },
  }),
  async headers() {
    return [
      {
        // Apply to all routes
        source: "/:path*",
        headers: [
          {
            key: "Cross-Origin-Opener-Policy",
            value: "unsafe-none", // Disable COOP for development (allows window.closed)
          },
          {
            key: "Cross-Origin-Embedder-Policy",
            value: "unsafe-none", // Disable COEP to allow OAuth popups
          },
        ],
      },
    ];
  },
};

export default nextConfig;
