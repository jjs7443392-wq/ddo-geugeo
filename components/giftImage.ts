import { giftHits } from "@/lib/gift";
import { roomImage } from "@/lib/og";
import { askedOf, giftVerdict } from "@/lib/verdict";
import { boxesOf } from "./Stage";

/** 선물 주소를 단톡방에 붙였을 때의 그림 */
export async function giftImage(slug: string, from?: string) {
  const { book, hits } = await giftHits(slug, from);
  const hit = hits[0];
  if (!hit) return new Response(null, { status: 404 });
  const { gift, q } = hit;
  const v = giftVerdict(gift, q);
  return roomImage({
    title: v.title,
    lead: gift.said.length === q.ais.length ? `${askedOf(q)}이 모두 권하는 선물` : `${askedOf(q)} 가운데 ${gift.said.length}곳이 권하는 선물`,
    boxes: boxesOf(gift, q),
    scene: q.occasion === "개업" ? "pots" : "cabinet",
    face: v.mood === "wow" ? "side" : v.mood,
    week: book.week,
  });
}
