import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    turbo: {
      // 명시적으로 프로젝트 루트를 지정해 lockfile 혼선 방지
      root: __dirname,
    },
  },
};

export default nextConfig;
