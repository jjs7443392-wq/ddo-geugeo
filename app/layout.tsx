import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/words";
import "./globals.css";

const description = "형제가 저마다 AI에게 엄마 선물을 물으면 같은 걸 살 수 있습니다. 누가 뭘 사는지 먼저 찜하고 단톡방에 알리세요. 음력 생신도 5년치를 휴대폰 달력에 넣어 둡니다.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "또 그거: 엄마 선물, 형제끼리 안 겹치게 찜하기", template: "%s | 또 그거" },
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
