import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin();

const nextConfig: NextConfig = {
  agentRules: false,
  ...(process.env.NEXT_PUBLIC_PRODUCTION_PREVIEW === "true" ? { distDir: ".next/preview" } : {}),
  transpilePackages: ["@ndrs92/contracts"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
};

export default function config(phase: string) {
  return withNextIntl(
    phase === PHASE_DEVELOPMENT_SERVER
      ? { ...nextConfig, pageExtensions: ["tsx", "ts", "jsx", "js", "dev.tsx"] }
      : nextConfig,
  );
}
