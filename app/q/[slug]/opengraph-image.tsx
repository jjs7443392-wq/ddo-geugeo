import { giftBook } from "@/lib/genrank";
import { OG_SIZE, roomImage } from "@/lib/og";
import { boxesOf } from "@/components/Stage";
import { head } from "@/lib/shape";
import { questionVerdict, topic } from "@/lib/verdict";
import { josa } from "@/lib/words";

export const alt = "이 질문에 AI가 가장 많이 권한 선물이 쌓인 장롱";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const slug = decodeURIComponent((await params).slug);
  const { week, questions } = await giftBook();
  const q = questions.find((x) => x.slug === slug);
  if (!q) return new Response(null, { status: 404 });
  const v = questionVerdict(q);
  return roomImage({
    title: v.title,
    lead: `“${topic(q.text)}”${josa(topic(q.text), "을", "를").slice(topic(q.text).length)} 물었을 때`,
    boxes: boxesOf(head(q), q),
    scene: q.occasion === "개업" ? "pots" : "cabinet",
    face: v.mood === "wow" ? "side" : v.mood,
    week,
  });
}
