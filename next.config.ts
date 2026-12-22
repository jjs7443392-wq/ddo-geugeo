import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  // 빌드할 때 화면을 한 줄로 만든다. 여럿이 한꺼번에 만들면 GenRank.com에 같은 답을 여러 번 묻는다.
  experimental: { staticGenerationMaxConcurrency: 1, staticGenerationMinPagesPerWorker: 100 },
};

export default config;
