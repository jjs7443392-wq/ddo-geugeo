import type { Metadata, Viewport } from "next";
import { SITE } from "@/lib/words";
import "./base.css";

const description = "지난번에 드린 홍삼이 오늘 몇 포 남았는지 휴대폰을 흔들어 소리로 듣습니다. 다음 명절에 형제가 또 사 오면 며칠 치가 되는지 보고, 누가 살지 먼저 찜해 단톡방에 알리세요.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: { default: "또 그거: 엄마 댁 홍삼, 사기 전에 흔들어 보세요", template: "%s | 또 그거" },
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
