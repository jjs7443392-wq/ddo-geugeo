import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  experimental: {
    // 화면마다 제 꾸밈만 첫 HTML에 담는다. 단톡방에서 처음 여는 사람이 꾸밈 파일을 기다리지 않는다.
    inlineCss: true,
    // 빌드할 때 화면을 한 줄로 만든다. 여럿이 한꺼번에 만들면 GenRank.com에 같은 답을 여러 번 묻는다.
    staticGenerationMaxConcurrency: 1,
    staticGenerationMinPagesPerWorker: 100,
  },
};

export default config;
