import { giftImage } from "@/components/giftImage";
import { OG_SIZE } from "@/lib/og";

export const alt = "이 선물을 권한 AI 수만큼 상자가 쌓인 엄마 장롱";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string; gift: string }> }) {
  const { slug, gift } = await params;
  return giftImage(decodeURIComponent(gift), decodeURIComponent(slug));
}
