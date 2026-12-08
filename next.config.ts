import type { NextConfig } from "next";

const subpath = process.env.STATIC_SUBPATH;

const nextConfig: NextConfig = {
  ...(subpath ? { output: "export", basePath: subpath } : {}),
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
