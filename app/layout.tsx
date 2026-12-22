import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/words";
import "./globals.css";

const description = "사려는 선물을 적으면 AI 몇 곳이 똑같이 권하는지 엄마 장롱에 쌓아 보여 줍니다. 다음에 겹칠 이름까지 보고 식구끼리 찜해 두세요.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "또 그거: 엄마 선물, 사기 전에 겹치는지 보기", template: "%s | 또 그거" },
  description,
  openGraph: { siteName: "또 그거", locale: "ko_KR", type: "website" },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#cdd8b8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
