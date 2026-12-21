import type { Metadata, Viewport } from "next";
import "./globals.css";

const title = "또 그거: 형제끼리 부모님 선물 안 겹치기";
const description = "식구마다 쓰는 AI를 고르면, 이번 주 그 AI들이 똑같이 말한 선물과 안 겹치게 나누는 법을 보여 줍니다.";

export const metadata: Metadata = { title, description, openGraph: { title, description, locale: "ko_KR", type: "website" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#cdd8b8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
