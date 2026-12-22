import { giftBook } from "@/lib/genrank";
import { OG_SIZE, roomImage } from "@/lib/og";
import { boxesOf } from "@/components/Stage";
import { head } from "@/lib/shape";
import { homeTitle, leadOf } from "@/lib/verdict";

export const alt = "선물 상자가 가득 쌓인 엄마 장롱과 무표정한 엄마 점토 인형";
export const size = OG_SIZE;
export const contentType = "image/png";
export const revalidate = 3600;

export default async function Image() {
  const { week, questions } = await giftBook();
  const q = leadOf(questions);
  const top = q && head(q);
  if (!top || q.occasion !== "부모님") return roomImage({ title: "엄마 선물, 또 그거?", lead: "사기 전에 겹치는지 보고 식구끼리 찜해 두세요.", boxes: [] });
  return roomImage({
    title: homeTitle(q),
    lead: "사기 전에 겹치는지 보고 식구끼리 찜해 두세요.",
    boxes: boxesOf(top, q),
    week,
  });
}
