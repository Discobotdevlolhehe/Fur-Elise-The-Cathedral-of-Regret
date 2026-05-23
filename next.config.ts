import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // OPTIMISATION: enable gzip compression (reduces JS payload ~60%)
  compress: true,
  experimental: {
    optimizeCss: true,
  },
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // ── R3F / Three removed from transpilePackages ──────────────────────────
  // transpilePackages causes webpack to eagerly bundle @react-three/fiber
  // into the same chunk as any file that imports it — even through
  // next/dynamic. R3F's module-level createRenderer() then runs before
  // React.__SECRET_INTERNALS exists, crashing with ReactCurrentOwner.
  // three.js and R3F ship modern ESM and don't need transpilation.
  transpilePackages: [],
  webpack: (config, { isServer }) => {
    config.module.rules.push({
      test: /\.(glsl|vert|frag)$/,
      type: "asset/source",
    });

    // Force @react-three/fiber and three into their own isolated async chunk.
    // This prevents webpack from hoisting them into the main bundle during
    // static analysis of dynamic import() calls.
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          ...(config.optimization?.splitChunks as object || {}),
          cacheGroups: {
            ...((config.optimization?.splitChunks as { cacheGroups?: object })?.cacheGroups || {}),
            r3f: {
              test: /[\\/]node_modules[\\/](@react-three|three)[\\/]/,
              name: "r3f-vendor",
              chunks: "async",   // async = only loaded when dynamically imported
              priority: 30,
              enforce: true,
            },
          },
        },
      };
    }

    return config;
  },
};

export default nextConfig;
