import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // App simples: as telas buscam dados no navegador, sem cache de servidor.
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
