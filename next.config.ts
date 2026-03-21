import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {},
  serverExternalPackages: ["typeorm", "reflect-metadata", "pg"],
};

export default nextConfig;